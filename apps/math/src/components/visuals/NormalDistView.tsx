import React, { useMemo } from 'react';
import type { NormalDistVisual } from '../../types/question';
import { evaluate, type Scope } from '../../lib/expr';

interface Props {
  visual: NormalDistVisual;
  scope: Scope;
}

const SQRT_2PI = Math.sqrt(2 * Math.PI);

/** 高精度な誤差関数 erf(x) (Abramowitz & Stegun 7.1.26) */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t);
  return sign * (1 - poly * Math.exp(-ax * ax));
}

function normalCdf(x: number, mu: number, sd: number): number {
  return 0.5 * (1 + erf((x - mu) / (sd * Math.SQRT2)));
}

function normalPdf(x: number, mu: number, sd: number): number {
  const z = (x - mu) / sd;
  return Math.exp(-0.5 * z * z) / (sd * SQRT_2PI);
}

/** 対数ガンマ (Lanczos) による二項確率 P(X=k) */
function logGamma(z: number): number {
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  z -= 1;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

function binomialPmf(k: number, n: number, p: number): number {
  if (k < 0 || k > n || p <= 0 || p >= 1) return 0;
  const logC = logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
  return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

function fmt(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '-';
  return Number(v.toFixed(digits)).toString();
}

export const NormalDistView: React.FC<Props> = ({ visual, scope }) => {
  const W = 560;
  const H = visual.showZAxis ? 310 : 285;
  const pad = { l: 34, r: 24, t: 24, b: visual.showZAxis ? 58 : 38 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;

  const mu = evaluate(visual.mean, scope);
  const sdRaw = evaluate(visual.sd, scope);
  const sd = Number.isFinite(sdRaw) && sdRaw > 1e-6 ? sdRaw : 1;
  const lo = evaluate(visual.lower, scope);
  const hi = evaluate(visual.upper, scope);

  const xMin = mu - 3.8 * sd;
  const xMax = mu + 3.8 * sd;
  const maxPdf = normalPdf(mu, mu, sd);
  const yMax = maxPdf * 1.18;

  const toPxX = (x: number) => pad.l + ((x - xMin) / (xMax - xMin)) * plotW;
  const toPxY = (y: number) => pad.t + plotH - (y / yMax) * plotH;

  const { curvePath, shadePaths, prob } = useMemo(() => {
    const N = 220;
    const pts: string[] = [];
    for (let i = 0; i <= N; i++) {
      const x = xMin + ((xMax - xMin) * i) / N;
      const y = normalPdf(x, mu, sd);
      pts.push(`${toPxX(x).toFixed(1)} ${toPxY(y).toFixed(1)}`);
    }
    const curve = `M ${pts.join(' L ')}`;

    const buildShade = (a: number, b: number) => {
      const ca = Math.max(xMin, Math.min(xMax, a));
      const cb = Math.max(xMin, Math.min(xMax, b));
      if (cb <= ca) return '';
      const M = 100;
      const seg: string[] = [`${toPxX(ca).toFixed(1)} ${toPxY(0).toFixed(1)}`];
      for (let i = 0; i <= M; i++) {
        const x = ca + ((cb - ca) * i) / M;
        seg.push(`${toPxX(x).toFixed(1)} ${toPxY(normalPdf(x, mu, sd)).toFixed(1)}`);
      }
      seg.push(`${toPxX(cb).toFixed(1)} ${toPxY(0).toFixed(1)}`);
      return `M ${seg.join(' L ')} Z`;
    };

    const shades: string[] = [];
    let p = 0;
    if (visual.region === 'between') {
      const a = Math.min(lo, hi);
      const b = Math.max(lo, hi);
      shades.push(buildShade(a, b));
      p = Math.max(0, normalCdf(b, mu, sd) - normalCdf(a, mu, sd));
    } else if (visual.region === 'tails') {
      const a = Math.min(lo, hi);
      const b = Math.max(lo, hi);
      shades.push(buildShade(xMin, a), buildShade(b, xMax));
      p = Math.max(0, normalCdf(a, mu, sd) + (1 - normalCdf(b, mu, sd)));
    } else if (visual.region === 'upper') {
      shades.push(buildShade(hi, xMax));
      p = Math.max(0, 1 - normalCdf(hi, mu, sd));
    } else {
      shades.push(buildShade(xMin, lo));
      p = Math.max(0, normalCdf(lo, mu, sd));
    }

    return { curvePath: curve, shadePaths: shades.filter(Boolean), prob: p };
  }, [mu, sd, lo, hi, visual.region, xMin, xMax, yMax]);

  const binomBars = useMemo(() => {
    if (!visual.binomial) return [];
    const n = Math.round(evaluate(visual.binomial.n, scope));
    const p = evaluate(visual.binomial.p, scope);
    if (!Number.isFinite(n) || n < 1 || !Number.isFinite(p) || p <= 0 || p >= 1) return [];
    const kStart = Math.max(0, Math.floor(xMin));
    const kEnd = Math.min(n, Math.ceil(xMax));
    const step = Math.max(1, Math.ceil((kEnd - kStart) / 90));
    const barW = Math.max(1.5, ((step * 0.8) / (xMax - xMin)) * plotW);
    const bars: { x: number; y: number; w: number; h: number; k: number }[] = [];
    for (let k = kStart; k <= kEnd; k += step) {
      const pmf = binomialPmf(k, n, p);
      if (pmf < 1e-6) continue;
      const py = toPxY(pmf);
      bars.push({
        k,
        x: toPxX(k) - barW / 2,
        y: py,
        w: barW,
        h: Math.max(0, toPxY(0) - py),
      });
    }
    return bars;
  }, [visual.binomial, scope, xMin, xMax, yMax]);

  const markerX = visual.marker ? evaluate(visual.marker.x, scope) : NaN;
  const markerVisible = Number.isFinite(markerX) && markerX >= xMin && markerX <= xMax;

  const zTicks = [-3, -2, -1, 0, 1, 2, 3];

  return (
    <div className="visual-canvas-wrap">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="visual-svg"
        role="img"
        aria-label={visual.title}
      >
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

        {/* Vertical guide lines at sigma multiples */}
        {zTicks.map((z) => {
          const x = mu + z * sd;
          const px = toPxX(x);
          return (
            <g key={`zt-${z}`}>
              <line
                x1={px}
                y1={pad.t}
                x2={px}
                y2={pad.t + plotH}
                stroke={z === 0 ? 'var(--vis-axis)' : 'var(--vis-grid)'}
                strokeWidth={z === 0 ? 1.2 : 1}
                strokeDasharray={z === 0 ? '4 4' : undefined}
              />
              <text
                x={px}
                y={pad.t + plotH + 16}
                textAnchor="middle"
                className="vis-tick-label"
              >
                {fmt(x, sd < 0.2 ? 3 : sd < 2 ? 2 : 1)}
              </text>
              {visual.showZAxis && (
                <text
                  x={px}
                  y={pad.t + plotH + 34}
                  textAnchor="middle"
                  className="vis-tick-label vis-tick-sub"
                >
                  {z === 0 ? 'Z=0' : `${z > 0 ? '+' : ''}${z}`}
                </text>
              )}
            </g>
          );
        })}

        {/* Binomial histogram overlay */}
        {binomBars.map((b) => (
          <rect
            key={`bm-${b.k}`}
            x={b.x}
            y={b.y}
            width={b.w}
            height={b.h}
            fill="var(--vis-secondary)"
            fillOpacity={0.32}
            stroke="var(--vis-secondary)"
            strokeOpacity={0.55}
            strokeWidth={0.7}
          />
        ))}

        {/* Shaded probability region */}
        {shadePaths.map((d, i) => (
          <path
            key={`sh-${i}`}
            d={d}
            fill={visual.region === 'tails' ? 'var(--vis-danger)' : 'var(--vis-primary)'}
            fillOpacity={0.28}
          />
        ))}

        {/* Normal density curve */}
        <path
          d={curvePath}
          fill="none"
          stroke="var(--vis-primary)"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />

        {/* Baseline */}
        <line
          x1={pad.l}
          y1={pad.t + plotH}
          x2={pad.l + plotW}
          y2={pad.t + plotH}
          stroke="var(--vis-axis)"
          strokeWidth={1.4}
        />

        {/* Axis name */}
        {visual.xLabel && (
          <text
            x={pad.l + plotW - 4}
            y={pad.t + plotH + 16}
            textAnchor="end"
            className="vis-axis-name"
          >
            {visual.xLabel}
          </text>
        )}

        {/* Boundary lines */}
        {(visual.region === 'between' || visual.region === 'tails' || visual.region === 'lower') &&
          Number.isFinite(lo) &&
          lo >= xMin &&
          lo <= xMax && (
            <line
              x1={toPxX(lo)}
              y1={toPxY(normalPdf(lo, mu, sd))}
              x2={toPxX(lo)}
              y2={toPxY(0)}
              stroke={visual.region === 'tails' ? 'var(--vis-danger)' : 'var(--vis-primary)'}
              strokeWidth={1.8}
            />
          )}
        {(visual.region === 'between' || visual.region === 'tails' || visual.region === 'upper') &&
          Number.isFinite(hi) &&
          hi >= xMin &&
          hi <= xMax && (
            <line
              x1={toPxX(hi)}
              y1={toPxY(normalPdf(hi, mu, sd))}
              x2={toPxX(hi)}
              y2={toPxY(0)}
              stroke={visual.region === 'tails' ? 'var(--vis-danger)' : 'var(--vis-primary)'}
              strokeWidth={1.8}
            />
          )}

        {/* Observed statistic marker */}
        {markerVisible && (
          <g>
            <line
              x1={toPxX(markerX)}
              y1={pad.t + 12}
              x2={toPxX(markerX)}
              y2={toPxY(0)}
              stroke="var(--vis-accent)"
              strokeWidth={2}
              strokeDasharray="5 3"
            />
            <circle
              cx={toPxX(markerX)}
              cy={toPxY(0)}
              r={5}
              fill="var(--vis-accent)"
              stroke="var(--bg-surface)"
              strokeWidth={2}
            />
            <text
              x={toPxX(markerX)}
              y={pad.t + 10}
              textAnchor="middle"
              className="vis-point-label"
              fill="var(--vis-accent)"
            >
              {visual.marker?.label ?? '観測値'} ({fmt(markerX, 2)})
            </text>
          </g>
        )}
      </svg>

      {/* Auto probability readout */}
      <div className="visual-legend">
        <span className="visual-legend-item visual-legend-area">
          <span
            className="visual-legend-box"
            style={{
              background: visual.region === 'tails' ? 'var(--vis-danger)' : 'var(--vis-primary)',
            }}
          />
          塗った部分の確率：
          <strong style={{ marginLeft: '0.2rem' }}>
            {prob.toFixed(4)} ({(prob * 100).toFixed(2)}%)
          </strong>
        </span>
        <span className="visual-legend-item">
          平均 μ = <strong>{fmt(mu, 2)}</strong> / 標準偏差 σ = <strong>{fmt(sd, 3)}</strong>
        </span>
      </div>
    </div>
  );
};
