import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export type EffectLevel = 'off' | 'standard' | 'grand';
export type GrandEventKind = 'correct' | 'combo' | 'mastered' | 'victory';

interface GrandEventPayload {
  kind: GrandEventKind;
  combo?: number;
  label?: string;
}

type Listener = (ev: GrandEventPayload) => void;
const listeners = new Set<Listener>();

let currentEffectLevel: EffectLevel = 'grand';

export function setGlobalEffectLevel(level: EffectLevel): void {
  currentEffectLevel = level;
}

export function getGlobalEffectLevel(): EffectLevel {
  return currentEffectLevel;
}

export function triggerGrandEffect(ev: GrandEventPayload): void {
  if (currentEffectLevel === 'off') return;
  listeners.forEach((fn) => fn(ev));
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  rotation: number;
  vRot: number;
  shape: 'circle' | 'ribbon' | 'star' | 'orb';
  glow?: boolean;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
}

const GRAND_PALETTES: Record<GrandEventKind, string[]> = {
  correct: ['#10b981', '#14b8a6', '#34d399', '#fde047', '#38bdf8'],
  combo: ['#f59e0b', '#fbbf24', '#14b8a6', '#38bdf8', '#fde047', '#fb7185'],
  mastered: ['#fbbf24', '#f59e0b', '#fde047', '#10b981', '#38bdf8', '#ffffff'],
  victory: ['#fbbf24', '#f59e0b', '#fde047', '#38bdf8', '#10b981', '#f43f5e', '#ffffff'],
};

function triggerHaptic(kind: GrandEventKind, isGrand: boolean): void {
  if (!isGrand || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  try {
    if (kind === 'victory' || kind === 'mastered') {
      navigator.vibrate([24, 35, 35, 35, 50]);
    } else if (kind === 'combo') {
      navigator.vibrate([18, 28, 28]);
    } else {
      navigator.vibrate(14);
    }
  } catch {
    // ignore
  }
}

function triggerScreenImpact(kind: GrandEventKind): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const el = document.getElementById('root');
  if (!el || typeof el.animate !== 'function') return;
  const intensity = kind === 'victory' || kind === 'mastered' ? 5 : 3;
  try {
    el.animate(
      [
        { transform: 'translate3d(0, 0, 0) scale(1)' },
        { transform: `translate3d(-${intensity}px, ${intensity * 0.6}px, 0) scale(1.004)` },
        { transform: `translate3d(${intensity}px, -${intensity * 0.5}px, 0) scale(1.002)` },
        { transform: `translate3d(-${intensity * 0.4}px, 0, 0) scale(1)` },
        { transform: 'translate3d(0, 0, 0) scale(1)' },
      ],
      { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  } catch {
    // ignore
  }
}

export const GrandEffectsOverlay: React.FC<{ level: EffectLevel }> = ({ level }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const wavesRef = useRef<Shockwave[]>([]);
  const rafRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);
  const [banner, setBanner] = useState<{ id: number; kind: GrandEventKind; text: string; sub?: string } | null>(null);
  const [auraFlash, setAuraFlash] = useState<{ id: number; kind: GrandEventKind } | null>(null);

  useEffect(() => {
    setGlobalEffectLevel(level);
  }, [level]);

  useEffect(() => {
    const spawnBurstAt = (
      cx: number,
      cy: number,
      ev: GrandEventPayload,
      scaleFactor = 1
    ) => {
      const palette = GRAND_PALETTES[ev.kind];
      const isGrand = level === 'grand';
      const baseCount =
        ev.kind === 'victory'
          ? isGrand ? 150 : 40
          : ev.kind === 'mastered'
          ? isGrand ? 115 : 30
          : ev.kind === 'combo'
          ? isGrand ? 80 : 22
          : isGrand ? 48 : 14;
      const count = Math.round(baseCount * scaleFactor);

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = ((ev.kind === 'victory' ? 4.2 : 2.6) + Math.random() * (isGrand ? 10.5 : 5)) * scaleFactor;
        const shapeRoll = Math.random();
        const shape: Particle['shape'] = isGrand
          ? shapeRoll < 0.34
            ? 'ribbon'
            : shapeRoll < 0.68
            ? 'star'
            : shapeRoll < 0.85
            ? 'orb'
            : 'circle'
          : 'circle';

        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 44,
          y: cy + (Math.random() - 0.5) * 28,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (ev.kind === 'victory' ? 3.2 : 1.8),
          size: shape === 'ribbon' ? 4 + Math.random() * 5 : 3 + Math.random() * (isGrand ? 5.5 : 3),
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: 1,
          decay: isGrand ? 0.0085 + Math.random() * 0.009 : 0.014 + Math.random() * 0.012,
          gravity: shape === 'orb' ? -0.04 : shape === 'ribbon' ? 0.09 : 0.13,
          drag: shape === 'ribbon' ? 0.965 : 0.985,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.24,
          shape,
          glow: isGrand && (shape === 'star' || shape === 'orb'),
        });
      }

      if (isGrand) {
        // Rising bottom-edge champagne / dopamine orbs
        const orbCount = ev.kind === 'victory' || ev.kind === 'mastered' ? 26 : ev.kind === 'combo' ? 14 : 8;
        const w = window.innerWidth;
        const h = window.innerHeight;
        for (let i = 0; i < orbCount; i++) {
          particlesRef.current.push({
            x: Math.random() * w,
            y: h + 10 + Math.random() * 20,
            vx: (Math.random() - 0.5) * 1.4,
            vy: -(4 + Math.random() * 5.5),
            size: 3.5 + Math.random() * 5,
            color: palette[Math.floor(Math.random() * palette.length)],
            alpha: 0.9,
            decay: 0.008 + Math.random() * 0.006,
            gravity: -0.03,
            drag: 0.995,
            rotation: 0,
            vRot: 0,
            shape: 'orb',
            glow: true,
          });
        }

        // Triple expanding shockwaves
        wavesRef.current.push({
          x: cx,
          y: cy,
          radius: 12,
          maxRadius: ev.kind === 'victory' || ev.kind === 'mastered' ? 480 : 290,
          color: ev.kind === 'correct' ? '#14b8a6' : '#fbbf24',
          alpha: 0.85,
          lineWidth: ev.kind === 'victory' ? 5 : 3.5,
        });
        wavesRef.current.push({
          x: cx,
          y: cy,
          radius: 4,
          maxRadius: ev.kind === 'victory' || ev.kind === 'mastered' ? 360 : 210,
          color: '#fde047',
          alpha: 0.72,
          lineWidth: 2.5,
        });
      }
    };

    const handleEvent = (ev: GrandEventPayload) => {
      if (level === 'off') return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w * 0.5;
      const cy = ev.kind === 'victory' || ev.kind === 'mastered' ? h * 0.42 : h * 0.36;
      const isGrand = level === 'grand';

      spawnBurstAt(cx, cy, ev, 1);
      triggerHaptic(ev.kind, isGrand);

      if (isGrand) {
        // Screen edge aura flash on every positive hit
        const auraId = Date.now() + Math.random();
        setAuraFlash({ id: auraId, kind: ev.kind });
        const auraTimer = window.setTimeout(() => {
          setAuraFlash((cur) => (cur?.id === auraId ? null : cur));
        }, 550);
        timersRef.current.push(auraTimer);

        // Multi-stage fireworks & impact shake
        if (ev.kind === 'mastered' || ev.kind === 'victory' || (ev.kind === 'combo' && (ev.combo ?? 0) >= 3)) {
          triggerScreenImpact(ev.kind);

          const secondaryCount = ev.kind === 'victory' ? 4 : ev.kind === 'mastered' ? 3 : 2;
          for (let s = 0; s < secondaryCount; s++) {
            const t = window.setTimeout(() => {
              const rx = w * (0.2 + Math.random() * 0.6);
              const ry = h * (0.2 + Math.random() * 0.38);
              spawnBurstAt(rx, ry, ev, 0.7);
            }, 170 * (s + 1));
            timersRef.current.push(t);
          }
        }

        // Dopamine callout banner
        const comboNum = ev.combo ?? 0;
        let text = ev.label || '';
        let sub = '';

        if (!text) {
          if (ev.kind === 'victory') {
            text = 'GLORIOUS VICTORY!';
            sub = '圧倒的勝利！';
          } else if (ev.kind === 'mastered') {
            text = 'WORD MASTERED!';
            sub = '完全習得達成';
          } else if (ev.kind === 'combo') {
            if (comboNum >= 10) {
              text = `GODLIKE ${comboNum} COMBO!`;
              sub = '神域の連続正解';
            } else if (comboNum >= 5) {
              text = `${comboNum} COMBO FEVER!`;
              sub = '絶好調！止まらない';
            } else {
              text = `${comboNum} COMBO!`;
              sub = 'ナイス連続正解';
            }
          } else {
            text = 'NICE!';
            sub = '正解';
          }
        }

        const bannerId = Date.now() + Math.random();
        setBanner({ id: bannerId, kind: ev.kind, text, sub });
        const bTimer = window.setTimeout(() => {
          setBanner((cur) => (cur?.id === bannerId ? null : cur));
        }, ev.kind === 'correct' ? 850 : 1650);
        timersRef.current.push(bTimer);
      }
    };

    listeners.add(handleEvent);
    return () => {
      listeners.delete(handleEvent);
    };
  }, [level]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const ctx = canvas.getContext('2d');
    const drawStar = (c: CanvasRenderingContext2D, r: number) => {
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        c.lineTo(Math.cos(a) * r * 1.75, Math.sin(a) * r * 1.75);
        c.lineTo(Math.cos(a + Math.PI / 4) * r * 0.52, Math.sin(a + Math.PI / 4) * r * 0.52);
      }
      c.closePath();
      c.fill();
    };

    const tick = () => {
      if (ctx) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);

        // Shockwaves
        for (let i = wavesRef.current.length - 1; i >= 0; i--) {
          const wave = wavesRef.current[i];
          wave.radius += (wave.maxRadius - wave.radius) * 0.09 + 2.5;
          wave.alpha *= 0.935;
          if (wave.alpha <= 0.02 || wave.radius >= wave.maxRadius) {
            wavesRef.current.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = wave.alpha;
          ctx.strokeStyle = wave.color;
          ctx.shadowColor = wave.color;
          ctx.shadowBlur = 14;
          ctx.lineWidth = wave.lineWidth;
          ctx.beginPath();
          ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Particles
        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const p = particlesRef.current[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.vx *= p.drag;
          p.rotation += p.vRot;
          p.alpha -= p.decay;
          if (p.alpha <= 0.02) {
            particlesRef.current.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          if (p.glow) {
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 12;
          }
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          if (p.shape === 'star') {
            drawStar(ctx, p.size);
          } else if (p.shape === 'ribbon') {
            ctx.fillRect(-p.size * 1.1, -p.size * 0.42, p.size * 2.2, p.size * 0.84);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  if (level === 'off') return null;

  const auraGradient =
    auraFlash?.kind === 'victory' || auraFlash?.kind === 'mastered'
      ? 'radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.22) 0%, rgba(245, 158, 11, 0.14) 55%, rgba(250, 204, 21, 0.34) 100%)'
      : auraFlash?.kind === 'combo'
      ? 'radial-gradient(circle at 50% 45%, rgba(20, 184, 166, 0.12) 0%, rgba(245, 158, 11, 0.22) 100%)'
      : 'radial-gradient(circle at 50% 45%, transparent 45%, rgba(16, 185, 129, 0.22) 100%)';

  const bannerTheme =
    banner?.kind === 'victory' || banner?.kind === 'mastered'
      ? 'border-amber-200/90 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 shadow-amber-500/40'
      : banner?.kind === 'combo'
      ? 'border-teal-200/90 bg-gradient-to-r from-teal-500 via-emerald-400 to-amber-400 text-slate-950 shadow-teal-500/35'
      : 'border-emerald-200/90 bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-emerald-500/30';

  return (
    <div className="pointer-events-none fixed inset-0 z-[99995] overflow-hidden">
      {/* Screen-Edge Dopamine Aura Flash */}
      <AnimatePresence>
        {auraFlash && level === 'grand' && (
          <motion.div
            key={auraFlash.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.52, ease: 'easeOut' }}
            className="absolute inset-0"
            style={{ background: auraGradient }}
          />
        )}
      </AnimatePresence>

      <canvas ref={canvasRef} className="h-full w-full" />

      {/* Dopamine Callout / Majestic Crest Banner */}
      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.id}
            initial={{ opacity: 0, scale: 0.55, y: 26 }}
            animate={{ opacity: 1, scale: [0.55, 1.1, 1], y: 0 }}
            exit={{ opacity: 0, scale: 1.08, y: -22 }}
            transition={{ type: 'spring', bounce: 0.4, duration: 0.42 }}
            className="absolute inset-x-0 top-16 flex justify-center px-4 sm:top-20"
          >
            <div
              className={`relative flex items-center gap-2.5 rounded-full border px-5 py-2 shadow-2xl backdrop-blur-md sm:px-6 sm:py-2.5 ${bannerTheme}`}
            >
              <svg viewBox="0 0 32 32" className="h-5 w-5 shrink-0" fill="none">
                <path
                  d="M16 2L19.8 11.2L29.5 12.2L22 18.8L24.2 28.5L16 23.4L7.8 28.5L10 18.8L2.5 12.2L12.2 11.2L16 2Z"
                  fill="currentColor"
                />
              </svg>
              <div className="flex flex-col leading-tight">
                <span className="text-xs font-black tracking-[0.16em] uppercase sm:text-sm">{banner.text}</span>
                {banner.sub && (
                  <span className="text-[10px] font-bold opacity-85">{banner.sub}</span>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
