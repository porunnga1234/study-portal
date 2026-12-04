import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Vector3DVisual, VisualColor } from '../../types/question';
import { evaluate, type Scope } from '../../lib/expr';

interface Props {
  visual: Vector3DVisual;
  scope: Scope;
  resetSignal?: number;
}

type Vec3 = [number, number, number];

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

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function norm(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function orthoBasis(n: Vec3): [Vec3, Vec3] {
  const nn = norm(n);
  const ref: Vec3 = Math.abs(nn[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const u = norm(cross(nn, ref));
  const v = norm(cross(nn, u));
  return [u, v];
}

export const Vector3DView: React.FC<Props> = ({ visual, scope, resetSignal }) => {
  const W = 560;
  const H = 350;
  const DEFAULT_YAW = 0.62;
  const DEFAULT_PITCH = 0.42;

  const [yaw, setYaw] = useState(DEFAULT_YAW);
  const [pitch, setPitch] = useState(DEFAULT_PITCH);
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  useEffect(() => {
    setYaw(DEFAULT_YAW);
    setPitch(DEFAULT_PITCH);
  }, [visual, resetSignal]);

  const evalVec3 = (exprs: [string, string, string]): Vec3 => [
    evaluate(exprs[0], scope),
    evaluate(exprs[1], scope),
    evaluate(exprs[2], scope),
  ];

  // Evaluate points & compute center + auto scale
  const pointMap = useMemo(() => {
    const map = new Map<
      string,
      { name: string; coord: Vec3; color?: VisualColor; hidden?: boolean }
    >();
    for (const pt of visual.points) {
      const c = evalVec3(pt.coord);
      if (c.every(Number.isFinite)) {
        map.set(pt.name, { name: pt.name, coord: c, color: pt.color, hidden: pt.hidden });
      }
    }
    return map;
  }, [visual.points, scope]);

  const { center, worldScale } = useMemo(() => {
    const coords: Vec3[] = [...pointMap.values()].map((p) => p.coord);
    for (const sp of visual.spheres ?? []) {
      const c = evalVec3(sp.center);
      const r = evaluate(sp.radius, scope);
      if (c.every(Number.isFinite) && Number.isFinite(r)) {
        coords.push([c[0] + r, c[1], c[2]], [c[0] - r, c[1], c[2]], [c[0], c[1] + r, c[2]], [c[0], c[1], c[2] + r]);
      }
    }
    if (visual.showAxes || coords.length === 0) {
      const s = visual.scale ?? 4;
      return { center: [0, 0, 0] as Vec3, worldScale: s };
    }
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (const [x, y, z] of coords) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const cz = (minZ + maxZ) / 2;
    const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1);
    return {
      center: [cx, cy, cz] as Vec3,
      worldScale: visual.scale ?? span * 0.72,
    };
  }, [pointMap, visual.spheres, visual.showAxes, visual.scale, scope]);

  // Right-handed math coordinates: x forward-left, y right, z up
  const project = (p: Vec3): { sx: number; sy: number; depth: number; k: number } => {
    const dx = p[0] - center[0];
    const dy = p[1] - center[1];
    const dz = p[2] - center[2];

    // Rotate around z-axis by yaw
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const rx = dx * cy - dy * sy;
    const ry = dx * sy + dy * cy;
    const rz = dz;

    // Tilt by pitch (camera looking toward origin from +x side)
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const camDepth = rx * cp + rz * sp; // larger = closer to viewer
    const camRight = ry;
    const camUp = -rx * sp + rz * cp;

    const fov = worldScale * 4.8;
    const k = fov / Math.max(fov - camDepth, fov * 0.3);
    const pxScale = (Math.min(W, H) * 0.36) / Math.max(worldScale, 0.5);

    return {
      sx: W / 2 + camRight * pxScale * k,
      sy: H / 2 - camUp * pxScale * k,
      depth: camDepth,
      k: pxScale * k,
    };
  };

  // Build sortable drawables (Painter's algorithm: smaller depth first)
  const drawables = useMemo(() => {
    type Item = { depth: number; key: string; node: React.ReactNode };
    const items: Item[] = [];

    // 1. Axes
    if (visual.showAxes) {
      const len = worldScale * 1.05;
      const o = project([0, 0, 0]);
      const axes: { end: Vec3; label: string; color: string }[] = [
        { end: [len, 0, 0], label: 'x', color: 'var(--vis-danger)' },
        { end: [0, len, 0], label: 'y', color: 'var(--vis-success)' },
        { end: [0, 0, len], label: 'z', color: 'var(--vis-primary)' },
      ];
      axes.forEach((ax) => {
        const neg = project([-ax.end[0] * 0.35, -ax.end[1] * 0.35, -ax.end[2] * 0.35]);
        const pos = project(ax.end);
        items.push({
          depth: (o.depth + pos.depth) / 2 - 0.1,
          key: `axis-${ax.label}`,
          node: (
            <g key={`axis-${ax.label}`} opacity={0.75}>
              <line
                x1={neg.sx}
                y1={neg.sy}
                x2={pos.sx}
                y2={pos.sy}
                stroke={ax.color}
                strokeWidth={1.3}
                strokeDasharray="4 3"
              />
              <line
                x1={o.sx}
                y1={o.sy}
                x2={pos.sx}
                y2={pos.sy}
                stroke={ax.color}
                strokeWidth={1.8}
              />
              <text
                x={pos.sx + 6}
                y={pos.sy + 4}
                className="vis-axis-name"
                fill={ax.color}
              >
                {ax.label}
              </text>
            </g>
          ),
        });
      });
    }

    // 2. Polygons (planes / faces)
    (visual.polygons ?? []).forEach((pg, idx) => {
      const pts = pg.vertices
        .map((name) => pointMap.get(name))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));
      if (pts.length < 3) return;
      const proj = pts.map((p) => project(p.coord));
      const avgDepth = proj.reduce((acc, p) => acc + p.depth, 0) / proj.length;
      const col = getColor(pg.color, 'primary');
      items.push({
        depth: avgDepth - 0.05,
        key: `pg-${idx}`,
        node: (
          <polygon
            key={`pg-${idx}`}
            points={proj.map((p) => `${p.sx.toFixed(1)},${p.sy.toFixed(1)}`).join(' ')}
            fill={col}
            fillOpacity={pg.opacity ?? 0.16}
            stroke={col}
            strokeOpacity={0.55}
            strokeWidth={1.2}
          />
        ),
      });
    });

    // 3. Spheres (translucent silhouette + 3 great circles)
    (visual.spheres ?? []).forEach((sp, idx) => {
      const c = evalVec3(sp.center);
      const r = evaluate(sp.radius, scope);
      if (!c.every(Number.isFinite) || !Number.isFinite(r) || r <= 0) return;
      const pc = project(c);
      const pr = r * pc.k;
      const col = getColor(sp.color, 'secondary');

      const ringPath = (n: Vec3) => {
        const [u, v] = orthoBasis(n);
        const pts: string[] = [];
        const N = 48;
        for (let i = 0; i <= N; i++) {
          const th = (2 * Math.PI * i) / N;
          const p: Vec3 = [
            c[0] + r * (Math.cos(th) * u[0] + Math.sin(th) * v[0]),
            c[1] + r * (Math.cos(th) * u[1] + Math.sin(th) * v[1]),
            c[2] + r * (Math.cos(th) * u[2] + Math.sin(th) * v[2]),
          ];
          const pp = project(p);
          pts.push(`${pp.sx.toFixed(1)} ${pp.sy.toFixed(1)}`);
        }
        return `M ${pts.join(' L ')} Z`;
      };

      items.push({
        depth: pc.depth - 0.08,
        key: `sp-${idx}`,
        node: (
          <g key={`sp-${idx}`}>
            <circle
              cx={pc.sx}
              cy={pc.sy}
              r={pr}
              fill={col}
              fillOpacity={0.1}
              stroke={col}
              strokeOpacity={0.65}
              strokeWidth={1.6}
            />
            <path d={ringPath([0, 0, 1])} fill="none" stroke={col} strokeOpacity={0.35} strokeWidth={1} strokeDasharray="3 3" />
            <path d={ringPath([1, 0, 0])} fill="none" stroke={col} strokeOpacity={0.25} strokeWidth={1} strokeDasharray="3 3" />
            <path d={ringPath([0, 1, 0])} fill="none" stroke={col} strokeOpacity={0.25} strokeWidth={1} strokeDasharray="3 3" />
          </g>
        ),
      });
    });

    // 4. Circles in 3D space
    (visual.circles ?? []).forEach((ci, idx) => {
      const c = evalVec3(ci.center);
      const n = evalVec3(ci.normal);
      const r = evaluate(ci.radius, scope);
      if (!c.every(Number.isFinite) || !n.every(Number.isFinite) || !Number.isFinite(r) || r <= 0) return;
      const [u, v] = orthoBasis(n);
      const N = 56;
      const pts: string[] = [];
      let depthSum = 0;
      for (let i = 0; i <= N; i++) {
        const th = (2 * Math.PI * i) / N;
        const p: Vec3 = [
          c[0] + r * (Math.cos(th) * u[0] + Math.sin(th) * v[0]),
          c[1] + r * (Math.cos(th) * u[1] + Math.sin(th) * v[1]),
          c[2] + r * (Math.cos(th) * u[2] + Math.sin(th) * v[2]),
        ];
        const pp = project(p);
        pts.push(`${pp.sx.toFixed(1)} ${pp.sy.toFixed(1)}`);
        depthSum += pp.depth;
      }
      const col = getColor(ci.color, 'danger');
      items.push({
        depth: depthSum / (N + 1) + 0.02,
        key: `ci-${idx}`,
        node: (
          <path
            key={`ci-${idx}`}
            d={`M ${pts.join(' L ')} Z`}
            fill={col}
            fillOpacity={0.14}
            stroke={col}
            strokeWidth={2.4}
          />
        ),
      });
    });

    // 5. Segments
    (visual.segments ?? []).forEach((seg, idx) => {
      const a = pointMap.get(seg.from);
      const b = pointMap.get(seg.to);
      if (!a || !b) return;
      const pa = project(a.coord);
      const pb = project(b.coord);
      const col = getColor(seg.color, 'muted');
      items.push({
        depth: (pa.depth + pb.depth) / 2,
        key: `seg-${idx}`,
        node: (
          <line
            key={`seg-${idx}`}
            x1={pa.sx}
            y1={pa.sy}
            x2={pb.sx}
            y2={pb.sy}
            stroke={seg.color ? col : 'var(--vis-axis)'}
            strokeWidth={seg.dashed ? 1.6 : 2.1}
            strokeDasharray={seg.dashed ? '5 4' : undefined}
            strokeLinecap="round"
          />
        ),
      });
    });

    // 6. Points
    for (const pt of pointMap.values()) {
      if (pt.hidden) continue;
      const pp = project(pt.coord);
      const col = getColor(pt.color, 'primary');
      items.push({
        depth: pp.depth + 0.1,
        key: `pt-${pt.name}`,
        node: (
          <g key={`pt-${pt.name}`}>
            <circle
              cx={pp.sx}
              cy={pp.sy}
              r={5}
              fill={col}
              stroke="var(--bg-surface)"
              strokeWidth={1.8}
            />
            <text
              x={pp.sx + 8}
              y={pp.sy - 7}
              className="vis-point-label"
              fill={col}
            >
              {pt.name}
            </text>
          </g>
        ),
      });
    }

    items.sort((a, b) => a.depth - b.depth);
    return items;
  }, [pointMap, visual, scope, yaw, pitch, center, worldScale]);

  return (
    <div className="visual-canvas-wrap">
      <div className="visual-hint-bar">
        <span>🔄 ドラッグして3D空間を自由に回転できます</span>
        <div className="visual-view-btns">
          <button
            type="button"
            className="visual-mini-btn"
            onClick={() => {
              setYaw(DEFAULT_YAW);
              setPitch(DEFAULT_PITCH);
            }}
          >
            標準
          </button>
          <button
            type="button"
            className="visual-mini-btn"
            onClick={() => {
              setYaw(0);
              setPitch(1.45);
            }}
          >
            上から
          </button>
          <button
            type="button"
            className="visual-mini-btn"
            onClick={() => {
              setYaw(0.02);
              setPitch(0.08);
            }}
          >
            正面
          </button>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="visual-svg visual-svg-interactive"
        style={{ cursor: dragRef.current ? 'grabbing' : 'grab' }}
        role="img"
        aria-label={visual.title}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = { x: e.clientX, y: e.clientY, yaw, pitch };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          setYaw(dragRef.current.yaw - dx * 0.009);
          setPitch(Math.max(-1.48, Math.min(1.48, dragRef.current.pitch + dy * 0.009)));
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
      >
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
        {drawables.map((d) => d.node)}
      </svg>
    </div>
  );
};
