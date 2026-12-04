import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Vector2DVisual, VisualColor } from '../../types/question';
import { evaluate, type Scope } from '../../lib/expr';
import { MathText } from '../common/MathText';

interface Props {
  visual: Vector2DVisual;
  scope: Scope;
  resetSignal?: number;
}

const COLOR_MAP: Record<VisualColor, string> = {
  primary: 'var(--vis-primary)',
  secondary: 'var(--vis-secondary)',
  accent: 'var(--vis-accent)',
  success: 'var(--vis-success)',
  danger: 'var(--vis-danger)',
  muted: 'var(--vis-muted)',
};

function getColor(c?: VisualColor, fallback: VisualColor = 'primary'): string {
  return COLOR_MAP[c ?? fallback];
}

export const Vector2DView: React.FC<Props> = ({ visual, scope, resetSignal }) => {
  const W = 560;
  const H = 340;
  const scale = 52;
  const originX = 115;
  const originY = H - 72;

  const [vecA, setVecA] = useState<[number, number]>(visual.a);
  const [vecB, setVecB] = useState<[number, number]>(visual.b);
  const [dragging, setDragging] = useState<'A' | 'B' | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    setVecA(visual.a);
    setVecB(visual.b);
  }, [visual, resetSignal]);

  const toPx = (x: number, y: number): [number, number] => [
    originX + x * scale,
    originY - y * scale,
  ];

  const fromClient = (clientX: number, clientY: number): [number, number] => {
    const svg = svgRef.current;
    if (!svg) return [0, 0];
    const rect = svg.getBoundingClientRect();
    const sx = ((clientX - rect.left) / rect.width) * W;
    const sy = ((clientY - rect.top) / rect.height) * H;
    const x = Math.max(-1.8, Math.min(7.8, (sx - originX) / scale));
    const y = Math.max(-1.1, Math.min(4.8, (originY - sy) / scale));
    return [Number(x.toFixed(2)), Number(y.toFixed(2))];
  };

  const combo = (alpha: number, beta: number): [number, number] => [
    alpha * vecA[0] + beta * vecB[0],
    alpha * vecA[1] + beta * vecB[1],
  ];

  const oLabel = visual.labels?.o ?? 'O';
  const aLabel = visual.labels?.a ?? 'A';
  const bLabel = visual.labels?.b ?? 'B';

  const pAlpha = visual.point ? evaluate(visual.point.alpha, scope) : NaN;
  const pBeta = visual.point ? evaluate(visual.point.beta, scope) : NaN;
  const hasP = Number.isFinite(pAlpha) && Number.isFinite(pBeta);
  const pWorld = hasP ? combo(pAlpha, pBeta) : ([0, 0] as [number, number]);
  const pPx = toPx(pWorld[0], pWorld[1]);

  const aPx = toPx(vecA[0], vecA[1]);
  const bPx = toPx(vecB[0], vecB[1]);
  const oPx = toPx(0, 0);

  const gridLines = useMemo(() => {
    if (!visual.showGrid) return [];
    const lines: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
    for (let i = -2; i <= 4; i++) {
      const p1 = toPx(...combo(i, -2));
      const p2 = toPx(...combo(i, 4));
      lines.push({ x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], key: `ga-${i}` });
      const q1 = toPx(...combo(-2, i));
      const q2 = toPx(...combo(4, i));
      lines.push({ x1: q1[0], y1: q1[1], x2: q2[0], y2: q2[1], key: `gb-${i}` });
    }
    return lines;
  }, [visual.showGrid, vecA, vecB]);

  const markerId = useMemo(() => `vec2d-arrow-${Math.random().toString(36).slice(2, 8)}`, []);
  const markerPId = useMemo(() => `vec2d-arrow-p-${Math.random().toString(36).slice(2, 8)}`, []);

  return (
    <div className="visual-canvas-wrap">
      <div className="visual-hint-bar">
        <span>👆 点 {aLabel}・点 {bLabel} をドラッグして三角形の形を変えられます</span>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="visual-svg visual-svg-interactive"
        role="img"
        aria-label={visual.title}
        onPointerMove={(e) => {
          if (!dragging) return;
          const pt = fromClient(e.clientX, e.clientY);
          if (dragging === 'A') setVecA(pt);
          else setVecB(pt);
        }}
        onPointerUp={() => setDragging(null)}
        onPointerCancel={() => setDragging(null)}
      >
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--vis-axis)" />
          </marker>
          <marker
            id={markerPId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--vis-danger)" />
          </marker>
          <clipPath id={`${markerId}-clip`}>
            <rect x={8} y={8} width={W - 16} height={H - 16} rx={6} />
          </clipPath>
        </defs>

        <rect
          x={8}
          y={8}
          width={W - 16}
          height={H - 16}
          rx={6}
          fill="var(--bg-surface)"
          stroke="var(--border-subtle)"
          strokeWidth={1}
        />

        <g clipPath={`url(#${markerId}-clip)`}>
          {/* Oblique coordinate grid */}
          {gridLines.map((l) => (
            <line
              key={l.key}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke="var(--vis-grid)"
              strokeWidth={1}
            />
          ))}

          {/* Regions */}
          {(visual.regions ?? []).map((reg, idx) => {
            const col = getColor(reg.color, 'primary');
            if (reg.kind === 'polygon') {
              const pts = reg.coords
                .map(([al, be]) => toPx(...combo(al, be)).map((n) => n.toFixed(1)).join(','))
                .join(' ');
              return (
                <polygon
                  key={`reg-${idx}`}
                  points={pts}
                  fill={col}
                  fillOpacity={0.22}
                  stroke={col}
                  strokeWidth={2}
                />
              );
            }
            if (reg.kind === 'segment') {
              const p1 = toPx(...combo(reg.coords[0][0], reg.coords[0][1]));
              const p2 = toPx(...combo(reg.coords[1][0], reg.coords[1][1]));
              return (
                <line
                  key={`reg-${idx}`}
                  x1={p1[0]}
                  y1={p1[1]}
                  x2={p2[0]}
                  y2={p2[1]}
                  stroke={col}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
              );
            }
            // line: extend both ends
            const [a1, b1] = reg.coords[0];
            const [a2, b2] = reg.coords[1];
            const da = a2 - a1;
            const db = b2 - b1;
            const p1 = toPx(...combo(a1 - da * 5, b1 - db * 5));
            const p2 = toPx(...combo(a1 + da * 6, b1 + db * 6));
            return (
              <line
                key={`reg-${idx}`}
                x1={p1[0]}
                y1={p1[1]}
                x2={p2[0]}
                y2={p2[1]}
                stroke={col}
                strokeWidth={2.5}
                strokeDasharray="7 4"
              />
            );
          })}

          {/* Base triangle OAB dashed edge AB */}
          <line
            x1={aPx[0]}
            y1={aPx[1]}
            x2={bPx[0]}
            y2={bPx[1]}
            stroke="var(--vis-muted)"
            strokeWidth={1.2}
            strokeDasharray="4 4"
          />

          {/* Vectors OA and OB */}
          <line
            x1={oPx[0]}
            y1={oPx[1]}
            x2={aPx[0]}
            y2={aPx[1]}
            stroke="var(--vis-axis)"
            strokeWidth={2.2}
            markerEnd={`url(#${markerId})`}
          />
          <line
            x1={oPx[0]}
            y1={oPx[1]}
            x2={bPx[0]}
            y2={bPx[1]}
            stroke="var(--vis-axis)"
            strokeWidth={2.2}
            markerEnd={`url(#${markerId})`}
          />

          {/* Extra points */}
          {(visual.extraPoints ?? []).map((ep, idx) => {
            const al = evaluate(ep.alpha, scope);
            const be = evaluate(ep.beta, scope);
            if (!Number.isFinite(al) || !Number.isFinite(be)) return null;
            const px = toPx(...combo(al, be));
            return (
              <g key={`ep-${idx}`}>
                <circle
                  cx={px[0]}
                  cy={px[1]}
                  r={4.5}
                  fill="var(--vis-secondary)"
                  stroke="var(--bg-surface)"
                  strokeWidth={1.8}
                />
                <text
                  x={px[0] + 7}
                  y={px[1] - 7}
                  className="vis-point-label"
                  fill="var(--vis-secondary)"
                >
                  {ep.label}
                </text>
              </g>
            );
          })}

          {/* Decomposition helper lines for P */}
          {hasP && (
            <>
              {(() => {
                const pa = toPx(...combo(pAlpha, 0));
                const pb = toPx(...combo(0, pBeta));
                return (
                  <g opacity={0.45}>
                    <line
                      x1={pa[0]}
                      y1={pa[1]}
                      x2={pPx[0]}
                      y2={pPx[1]}
                      stroke="var(--vis-danger)"
                      strokeWidth={1.2}
                      strokeDasharray="3 3"
                    />
                    <line
                      x1={pb[0]}
                      y1={pb[1]}
                      x2={pPx[0]}
                      y2={pPx[1]}
                      stroke="var(--vis-danger)"
                      strokeWidth={1.2}
                      strokeDasharray="3 3"
                    />
                  </g>
                );
              })()}
              <line
                x1={oPx[0]}
                y1={oPx[1]}
                x2={pPx[0]}
                y2={pPx[1]}
                stroke="var(--vis-danger)"
                strokeWidth={2.5}
                markerEnd={`url(#${markerPId})`}
              />
              <circle
                cx={pPx[0]}
                cy={pPx[1]}
                r={6.5}
                fill="var(--vis-danger)"
                stroke="var(--bg-surface)"
                strokeWidth={2}
              />
              <text
                x={pPx[0] + 10}
                y={pPx[1] - 8}
                className="vis-point-label"
                fill="var(--vis-danger)"
              >
                {visual.point?.label ?? 'P'}
              </text>
            </>
          )}

          {/* Origin O */}
          <circle cx={oPx[0]} cy={oPx[1]} r={4.5} fill="var(--vis-axis)" />
          <text
            x={oPx[0] - 14}
            y={oPx[1] + 16}
            className="vis-point-label"
            fill="var(--vis-axis)"
          >
            {oLabel}
          </text>

          {/* Draggable handle A */}
          <g
            style={{ cursor: 'grab' }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging('A');
            }}
          >
            <circle cx={aPx[0]} cy={aPx[1]} r={16} fill="transparent" />
            <circle
              cx={aPx[0]}
              cy={aPx[1]}
              r={7}
              fill="var(--vis-primary)"
              stroke="var(--bg-surface)"
              strokeWidth={2.2}
            />
            <text
              x={aPx[0] + 10}
              y={aPx[1] + 15}
              className="vis-point-label"
              fill="var(--vis-primary)"
            >
              {aLabel}
            </text>
          </g>

          {/* Draggable handle B */}
          <g
            style={{ cursor: 'grab' }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging('B');
            }}
          >
            <circle cx={bPx[0]} cy={bPx[1]} r={16} fill="transparent" />
            <circle
              cx={bPx[0]}
              cy={bPx[1]}
              r={7}
              fill="var(--vis-primary)"
              stroke="var(--bg-surface)"
              strokeWidth={2.2}
            />
            <text
              x={bPx[0] - 14}
              y={bPx[1] - 10}
              className="vis-point-label"
              fill="var(--vis-primary)"
            >
              {bLabel}
            </text>
          </g>
        </g>
      </svg>

      {/* Legend */}
      <div className="visual-legend">
        {hasP && (
          <span className="visual-legend-item visual-legend-area">
            <span className="visual-legend-box" style={{ background: 'var(--vis-danger)' }} />
            <span>
              {visual.point?.label ?? 'P'} = <strong>{pAlpha.toFixed(2)}</strong>
              {oLabel}
              {aLabel} + <strong>{pBeta.toFixed(2)}</strong>
              {oLabel}
              {bLabel}
            </span>
          </span>
        )}
        {(visual.regions ?? [])
          .filter((r) => r.label)
          .map((r, i) => (
            <span key={`rl-${i}`} className="visual-legend-item">
              <span
                className="visual-legend-box"
                style={{ background: getColor(r.color, 'primary') }}
              />
              <MathText text={r.label!} as="span" />
            </span>
          ))}
      </div>
    </div>
  );
};
