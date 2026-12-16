/* D3 Motion Pro — Browser Runtime for Spring Physics, Odometer Counters & Spotlight Cards */
(function (global) {
  'use strict';

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, p) => a + (b - a) * p;

  const sprRaw = (p) =>
    1 - Math.exp(-6.5 * p) * (Math.cos(9.86 * p) + (6.5 / 9.86) * Math.sin(9.86 * p));
  const spring = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : sprRaw(p) / sprRaw(1));

  const soft = (p) => {
    const f = (q) => 1 - Math.exp(-7 * q) * (1 + 7 * q);
    return p <= 0 ? 0 : p >= 1 ? 1 : f(p) / f(1);
  };

  const SPRING_PRESETS = {
    follow: { stiffness: 900, damping: 50 },
    settle: { stiffness: 280, damping: 22 },
    soft: { stiffness: 260, damping: 24 },
    pop: { stiffness: 520, damping: 16 },
  };

  function createSpring(initial = 0, preset = 'settle') {
    const cfg =
      typeof preset === 'string'
        ? { ...(SPRING_PRESETS[preset] || SPRING_PRESETS.settle) }
        : { ...preset };
    let x = initial;
    let v = 0;
    let target = initial;

    return {
      get value() {
        return x;
      },
      setTarget(next) {
        target = next;
      },
      snap(next) {
        x = next;
        target = next;
        v = 0;
      },
      step(dt = 1 / 60) {
        const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
        const h = dt / steps;
        for (let i = 0; i < steps; i++) {
          const force = -cfg.stiffness * (x - target) - cfg.damping * v;
          v += force * h;
          x += v * h;
        }
        return x;
      },
      isSettled(eps = 0.001) {
        return Math.abs(x - target) < eps && Math.abs(v) < eps;
      },
    };
  }

  function prefersReducedMotion() {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  // Smooth spring-eased numeric counter for KPIs
  function animateNumber(el, targetVal, opts = {}) {
    if (!el) return;
    const to = Number(targetVal);
    if (!Number.isFinite(to)) return;
    const decimals = opts.decimals ?? 0;
    const format =
      opts.format ||
      ((n) => (decimals > 0 ? n.toFixed(decimals) : Math.round(n).toLocaleString()));

    if (prefersReducedMotion()) {
      el.textContent = format(to);
      el.dataset.d3Val = String(to);
      return;
    }

    const from = Number(el.dataset.d3Val ?? 0);
    if (from === to) {
      el.textContent = format(to);
      return;
    }

    if (el._d3Raf) cancelAnimationFrame(el._d3Raf);
    const dur = opts.duration ?? 680;
    const start = performance.now();

    const tick = (now) => {
      const p = clamp((now - start) / dur);
      const eased = soft(p);
      const cur = mix(from, to, eased);
      el.textContent = format(cur);
      if (p < 1) {
        el._d3Raf = requestAnimationFrame(tick);
      } else {
        el.textContent = format(to);
        el.dataset.d3Val = String(to);
        el._d3Raf = null;
      }
    };
    el._d3Raf = requestAnimationFrame(tick);
  }

  // MagicUI-style cursor spotlight tracking on cards
  function attachSpotlights(selector = '.subject-card, .bento-tile, .surface-card') {
    if (typeof document === 'undefined' || prefersReducedMotion()) return;
    document.addEventListener(
      'pointermove',
      (e) => {
        const card = e.target && e.target.closest ? e.target.closest(selector) : null;
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      },
      { passive: true }
    );
  }

  attachSpotlights();

  global.D3Motion = {
    clamp,
    mix,
    spring,
    soft,
    createSpring,
    animateNumber,
    attachSpotlights,
  };
})(window);
