import React, { useMemo } from 'react';
import type { FunctionGraphVisual, VisualColor } from '../../types/question';
import { compile, evaluate, integrate, type Scope } from '../../lib/expr';
import { MathText } from '../common/MathText';

interface Props {
  visual: FunctionGraphVisual;
  scope: Scope;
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

function niceStep(range: number, maxTicks = 6): number {
  const rough = range / maxTicks;
  const pow10 = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1e-6))));
  const norm = rough / pow10;
  let step = 1;
  if (norm >= 5) step = 5;
  else if (norm >= 2) step = 2;
  return step * pow10;
}

function formatTick(v: number): string {
  if (Math.abs(v) < 1e-9) return '0';
  return Number(v.toFixed(2)).toString();
}

export const FunctionGraphView: React.FC<Props> = ({ visual, scope }) => {
  const W = 560;
  const H = 330;
  const pad = { l: 46, r: 22, t: 18, b: 36 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;

  const [xMin, xMax] = visual.xRange;
  const [yMin, yMax] = visual.yRange;

  const toPxX = (x: number) => pad.l + ((x - xMin) / (xMax - xMin)) * plotW;
  const toPxY = (y: number) => pad.t + ((yMax - y) / (yMax - yMin)) * plotH;

  const xTicks = useMemo(() => {
    const step = niceStep(xMax - xMin, 7);
    const start = Math.ceil(xMin / step) * step;
    const arr: number[] = [];
    for (let v = start; v <= xMax + step * 1e-6; v += step) arr.push(v);
    return arr;
  }, [xMin, xMax]);

  const yTicks = useMemo(() => {
    const step = niceStep(yMax - yMin, 6);
    const start = Math.ceil(yMin / step) * step;
    const arr: number[] = [];
    for (let v = start; v <= yMax + step * 1e-6; v += step) arr.push(v);
    return arr;
  }, [yMin, yMax]);

  const curvePaths = useMemo(() => {
    const SAMPLES = 240;
    const ySpan = yMax - yMin;
    const clipLo = yMin - ySpan * 2;
    const clipHi = yMax + ySpan * 2;

    return visual.curves.map((curve, idx) => {
      let fn: (s: Scope) => number;
      try {
        fn = compile(curve.expr);
      } catch {
        return { curve, d: '', idx };
      }

      let dMin = xMin;
      let dMax = xMax;
      if (curve.domain) {
        const a = evaluate(curve.domain[0], scope);
        const b = evaluate(curve.domain[1], scope);
        if (Number.isFinite(a) && Number.isFinite(b)) {
          dMin = Math.max(xMin, Math.min(a, b));
          dMax = Math.min(xMax, Math.max(a, b));
        }
      }
      if (dMax <= dMin) return { curve, d: '', idx };

      const segments: string[] = [];
      let current: string[] = [];
      let prevY: number | null = null;
      const localScope: Scope = { ...scope };

      for (let i = 0; i <= SAMPLES; i++) {
        const x = dMin + ((dMax - dMin) * i) / SAMPLES;
        localScope.x = x;
        let y: number;
        try {
          y = fn(localScope);
        } catch {
          y = NaN;
        }
        const valid = Number.isFinite(y) && y >= clipLo && y <= clipHi;
        if (!valid) {
          if (current.length > 1) segments.push('M ' + current.join(' L '));
          current = [];
          prevY = null;
          continue;
        }
        if (prevY !== null && Math.abs(y - prevY) > ySpan * 1.4) {
          if (current.length > 1) segments.push('M ' + current.join(' L '));
          current = [];
        }
        current.push(`${toPxX(x).toFixed(1)} ${toPxY(y).toFixed(1)}`);
        prevY = y;
      }
      if (current.length > 1) segments.push('M ' + current.join(' L '));

      return { curve, d: segments.join(' '), idx };
    });
  }, [visual.curves, scope, xMin, xMax, yMin, yMax]);

  const shadeItems = useMemo(() => {
    const N = 120;
    return (visual.shades ?? []).map((sh, idx) => {
      const a = evaluate(sh.from, scope);
      const b = evaluate(sh.to, scope);
      if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b - a) < 1e-6) {
        return { sh, d: '', area: 0, idx };
      }
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      let fUp: (s: Scope) => number;
      let fLo: (s: Scope) => number;
      try {
        fUp = compile(sh.upper);
        fLo = compile(sh.lower);
      } catch {
        return { sh, d: '', area: 0, idx };
      }

      const localScope: Scope = { ...scope };
      const topPts: string[] = [];
      const botPts: string[] = [];

      for (let i = 0; i <= N; i++) {
        const x = lo + ((hi - lo) * i) / N;
        localScope.x = x;
        const y1 = fUp(localScope);
        const y2 = fLo(localScope);
        if (!Number.isFinite(y1) || !Number.isFinite(y2)) continue;
        const px = toPxX(x).toFixed(1);
        topPts.push(`${px} ${toPxY(y1).toFixed(1)}`);
        botPts.push(`${px} ${toPxY(y2).toFixed(1)}`);
      }
      const d =
        topPts.length > 1
          ? `M ${topPts.join(' L ')} L ${botPts.reverse().join(' L ')} Z`
          : '';

      const area = integrate(
        (x) => {
          localScope.x = x;
          const v = fUp(localScope) - fLo(localScope);
          return Number.isFinite(v) ? Math.abs(v) : 0;
        },
        lo,
        hi,
        160,
      );
      return { sh, d, area, idx };
    });
  }, [visual.shades, scope, xMin, xMax, yMin, yMax]);

  const vLines = useMemo(() => {
    return (visual.verticalLines ?? [])
      .map((vl, idx) => {
        const x = evaluate(vl.x, scope);
        return { vl, x, idx };
      })
      .filter((item) => Number.isFinite(item.x) && item.x >= xMin && item.x <= xMax);
  }, [visual.verticalLines, scope, xMin, xMax]);

  const pts = useMemo(() => {
    return (visual.points ?? [])
      .map((pt, idx) => {
        const x = evaluate(pt.x, scope);
        const y = evaluate(pt.y, scope);
        return { pt, x, y, idx };
      })
      .filter((item) => Number.isFinite(item.x) && Number.isFinite(item.y));
  }, [visual.points, scope]);

  const axisXVisible = yMin <= 0 && yMax >= 0;
  const axisYVisible = xMin <= 0 && xMax >= 0;
  const clipId = useMemo(() => `fg-clip-${Math.random().toString(36).slice(2, 8)}`, []);

  return (
    <div className="visual-canvas-wrap">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="visual-svg"
        role="img"
        aria-label={visual.title}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={pad.l} y={pad.t} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* Plot background */}
        <rect
          x={pad.l}
          y={pad.t}
          width={plotW}
          height={plotH}
          rx={6}
          fill="var(--bg-surface)"
          stroke="var(--border-subtle)"
          strokeWidth={1}
        />

        {/* Grid lines */}
        {xTicks.map((v) => {
          const px = toPxX(v);
          return (
            <g key={`xg-${v}`}>
              <line
                x1={px}
                y1={pad.t}
                x2={px}
                y2={pad.t + plotH}
                stroke="var(--vis-grid)"
                strokeWidth={1}
              />
              <text
                x={px}
                y={pad.t + plotH + 16}
                textAnchor="middle"
                className="vis-tick-label"
              >
                {formatTick(v)}
              </text>
            </g>
          );
        })}
        {yTicks.map((v) => {
          const py = toPxY(v);
          return (
            <g key={`yg-${v}`}>
              <line
                x1={pad.l}
                y1={py}
                x2={pad.l + plotW}
                y2={py}
                stroke="var(--vis-grid)"
                strokeWidth={1}
              />
              <text
                x={pad.l - 8}
                y={py + 4}
                textAnchor="end"
                className="vis-tick-label"
              >
                {formatTick(v)}
              </text>
            </g>
          );
        })}

        {/* Coordinate axes */}
        {axisXVisible && (
          <g>
            <line
              x1={pad.l}
              y1={toPxY(0)}
              x2={pad.l + plotW}
              y2={toPxY(0)}
              stroke="var(--vis-axis)"
              strokeWidth={1.4}
            />
            <text
              x={pad.l + plotW - 4}
              y={toPxY(0) - 6}
              textAnchor="end"
              className="vis-axis-name"
            >
              x
            </text>
          </g>
        )}
        {axisYVisible && (
          <g>
            <line
              x1={toPxX(0)}
              y1={pad.t}
              x2={toPxX(0)}
              y2={pad.t + plotH}
              stroke="var(--vis-axis)"
              strokeWidth={1.4}
            />
            <text
              x={toPxX(0) + 7}
              y={pad.t + 14}
              textAnchor="start"
              className="vis-axis-name"
            >
              y
            </text>
          </g>
        )}

        {/* Clipped content */}
        <g clipPath={`url(#${clipId})`}>
          {/* Shaded area */}
          {shadeItems.map(({ sh, d, idx }) =>
            d ? (
              <path
                key={`sh-${idx}`}
                d={d}
                fill={getColor(sh.color, 'secondary')}
                fillOpacity={0.22}
                stroke={getColor(sh.color, 'secondary')}
                strokeOpacity={0.5}
                strokeWidth={1}
              />
            ) : null,
          )}

          {/* Vertical lines */}
          {vLines.map(({ vl, x, idx }) => {
            const px = toPxX(x);
            const col = getColor(vl.color, 'muted');
            return (
              <g key={`vl-${idx}`}>
                <line
                  x1={px}
                  y1={pad.t}
                  x2={px}
                  y2={pad.t + plotH}
                  stroke={col}
                  strokeWidth={1.4}
                  strokeDasharray="5 4"
                />
                {vl.label && (
                  <text
                    x={px + 4}
                    y={pad.t + 16 + idx * 14}
                    className="vis-point-label"
                    fill={col}
                  >
                    {vl.label.replace(/\$/g, '')}
                  </text>
                )}
              </g>
            );
          })}

          {/* Curves */}
          {curvePaths.map(({ curve, d, idx }) => {
            if (!d) return null;
            const fallback: VisualColor = idx === 0 ? 'primary' : idx === 1 ? 'accent' : 'secondary';
            return (
              <path
                key={`c-${idx}`}
                d={d}
                fill="none"
                stroke={getColor(curve.color, fallback)}
                strokeWidth={curve.dashed ? 2 : 2.5}
                strokeDasharray={curve.dashed ? '6 4' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {/* Points */}
          {pts.map(({ pt, x, y, idx }) => {
            const px = toPxX(x);
            const py = toPxY(y);
            const col = getColor(pt.color, 'danger');
            return (
              <g key={`pt-${idx}`}>
                <circle
                  cx={px}
                  cy={py}
                  r={5}
                  fill={col}
                  stroke="var(--bg-surface)"
                  strokeWidth={2}
                />
                {pt.label && (
                  <text
                    x={px + 8}
                    y={py - 8}
                    className="vis-point-label"
                    fill={col}
                  >
                    {pt.label.replace(/\$/g, '')}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Legend + Shade Area auto readouts */}
      <div className="visual-legend">
        {visual.curves.map((curve, idx) => {
          const fallback: VisualColor = idx === 0 ? 'primary' : idx === 1 ? 'accent' : 'secondary';
          return (
            <span key={`lg-${idx}`} className="visual-legend-item">
              <span
                className="visual-legend-swatch"
                style={{
                  background: curve.dashed ? 'transparent' : getColor(curve.color, fallback),
                  borderTop: curve.dashed
                    ? `2.5px dashed ${getColor(curve.color, fallback)}`
                    : undefined,
                }}
              />
              <MathText text={curve.label} as="span" />
            </span>
          );
        })}
        {shadeItems.map(({ sh, area, idx }) => (
          <span key={`shlg-${idx}`} className="visual-legend-item visual-legend-area">
            <span
              className="visual-legend-box"
              style={{ background: getColor(sh.color, 'secondary') }}
            />
            {sh.label ? <MathText text={sh.label} as="span" /> : '塗った面積'}
            <strong style={{ marginLeft: '0.25rem' }}>≈ {area.toFixed(3)}</strong>
          </span>
        ))}
      </div>
    </div>
  );
};
