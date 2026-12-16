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
  rotation: number;
  vRot: number;
  shape: 'circle' | 'diamond' | 'star';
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
  correct: ['#10b981', '#14b8a6', '#34d399', '#fbbf24'],
  combo: ['#f59e0b', '#fbbf24', '#14b8a6', '#38bdf8', '#fef08a'],
  mastered: ['#fbbf24', '#f59e0b', '#fde047', '#10b981', '#ffffff'],
  victory: ['#fbbf24', '#f59e0b', '#fde047', '#38bdf8', '#10b981', '#ffffff'],
};

export const GrandEffectsOverlay: React.FC<{ level: EffectLevel }> = ({ level }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const wavesRef = useRef<Shockwave[]>([]);
  const rafRef = useRef<number | null>(null);
  const [banner, setBanner] = useState<{ id: number; kind: GrandEventKind; text: string } | null>(null);

  useEffect(() => {
    setGlobalEffectLevel(level);
  }, [level]);

  useEffect(() => {
    const spawnBurst = (ev: GrandEventPayload) => {
      if (level === 'off') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = ev.kind === 'victory' || ev.kind === 'mastered' ? h * 0.42 : h * 0.36;
      const palette = GRAND_PALETTES[ev.kind];

      const isGrand = level === 'grand';
      const count =
        ev.kind === 'victory'
          ? isGrand ? 110 : 40
          : ev.kind === 'mastered'
          ? isGrand ? 85 : 30
          : ev.kind === 'combo'
          ? isGrand ? 55 : 22
          : isGrand ? 34 : 12;

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (ev.kind === 'victory' ? 3.5 : 2.2) + Math.random() * (isGrand ? 8.5 : 5);
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 40,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (ev.kind === 'victory' ? 2.5 : 1.2),
          size: 2.5 + Math.random() * (isGrand ? 4.5 : 3),
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: 1,
          decay: 0.011 + Math.random() * 0.012,
          gravity: 0.11,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.16,
          shape: isGrand ? (i % 3 === 0 ? 'star' : i % 2 === 0 ? 'diamond' : 'circle') : 'circle',
        });
      }

      if (isGrand) {
        wavesRef.current.push({
          x: cx,
          y: cy,
          radius: 14,
          maxRadius: ev.kind === 'victory' || ev.kind === 'mastered' ? 420 : 240,
          color: ev.kind === 'correct' ? '#14b8a6' : '#fbbf24',
          alpha: 0.75,
          lineWidth: ev.kind === 'victory' ? 4 : 2.5,
        });
        if (ev.kind === 'mastered' || ev.kind === 'victory') {
          wavesRef.current.push({
            x: cx,
            y: cy,
            radius: 4,
            maxRadius: 300,
            color: '#fef08a',
            alpha: 0.6,
            lineWidth: 2,
          });
        }
      }

      if (isGrand && (ev.kind === 'mastered' || ev.kind === 'victory' || (ev.kind === 'combo' && (ev.combo ?? 0) >= 5))) {
        const text =
          ev.label ||
          (ev.kind === 'victory'
            ? 'GLORIOUS VICTORY'
            : ev.kind === 'mastered'
            ? 'WORD MASTERED'
            : `${ev.combo} COMBO STREAK`);
        const id = Date.now();
        setBanner({ id, kind: ev.kind, text });
        setTimeout(() => {
          setBanner((cur) => (cur?.id === id ? null : cur));
        }, 1500);
      }
    };

    listeners.add(spawnBurst);
    return () => {
      listeners.delete(spawnBurst);
    };
  }, [level]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const ctx = canvas.getContext('2d');
    const drawStar = (c: CanvasRenderingContext2D, r: number) => {
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        c.lineTo(Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6);
        c.lineTo(Math.cos(a + Math.PI / 4) * r * 0.55, Math.sin(a + Math.PI / 4) * r * 0.55);
      }
      c.closePath();
      c.fill();
    };

    const tick = () => {
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Shockwaves
        for (let i = wavesRef.current.length - 1; i >= 0; i--) {
          const w = wavesRef.current[i];
          w.radius += (w.maxRadius - w.radius) * 0.08 + 2;
          w.alpha *= 0.94;
          if (w.alpha <= 0.02 || w.radius >= w.maxRadius) {
            wavesRef.current.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = w.alpha;
          ctx.strokeStyle = w.color;
          ctx.lineWidth = w.lineWidth;
          ctx.beginPath();
          ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Particles
        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const p = particlesRef.current[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.vx *= 0.985;
          p.rotation += p.vRot;
          p.alpha -= p.decay;
          if (p.alpha <= 0.02) {
            particlesRef.current.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          if (p.shape === 'star') {
            drawStar(ctx, p.size);
          } else if (p.shape === 'diamond') {
            ctx.fillRect(-p.size, -p.size, p.size * 2, p.size * 2);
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
    };
  }, []);

  if (level === 'off') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <canvas ref={canvasRef} className="h-full w-full" />

      {/* Majestic Crest & Light Halo Banner */}
      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.id}
            initial={{ opacity: 0, scale: 0.75, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.08, y: -18 }}
            transition={{ type: 'spring', bounce: 0.25, duration: 0.45 }}
            className="absolute inset-x-0 top-20 flex justify-center px-4"
          >
            <div className="relative flex items-center gap-3 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-500/95 via-yellow-400/95 to-amber-500/95 px-6 py-2.5 text-slate-950 shadow-2xl shadow-amber-500/30 backdrop-blur-md">
              <svg viewBox="0 0 32 32" className="h-5 w-5 shrink-0" fill="none">
                <path
                  d="M16 3L19.5 11.5L28 12.5L21.5 18.5L23.5 27L16 22.5L8.5 27L10.5 18.5L4 12.5L12.5 11.5L16 3Z"
                  fill="currentColor"
                />
              </svg>
              <span className="text-xs font-black tracking-[0.2em] uppercase">{banner.text}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
