/**
 * Seeded PRNG, exact rational arithmetic (Frac), and clean KaTeX formatters
 * for mathematically exact original mock test generation.
 */

export interface Rng {
  next: () => number;
  int: (min: number, max: number) => number;
  pick: <T>(arr: readonly T[]) => T;
  shuffle: <T>(arr: readonly T[]) => T[];
}

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) =>
    Math.floor(next() * (max - min + 1)) + min;
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)];
  const shuffle = <T>(arr: readonly T[]): T[] => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return { next, int, pick, shuffle };
}

export function hashStringToSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* ================= Exact Rational Arithmetic ================= */

export interface Frac {
  n: number;
  d: number;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0 ? 1 : x;
}

export function frac(n: number, d = 1): Frac {
  if (d === 0) throw new Error('Division by zero in frac');
  let num = Math.round(n);
  let den = Math.round(d);
  if (den < 0) {
    num = -num;
    den = -den;
  }
  if (num === 0) return { n: 0, d: 1 };
  const g = gcd(num, den);
  return { n: num / g, d: den / g };
}

export function toFrac(x: number | Frac): Frac {
  return typeof x === 'number' ? frac(x, 1) : x;
}

export function fAdd(a: number | Frac, b: number | Frac): Frac {
  const x = toFrac(a);
  const y = toFrac(b);
  return frac(x.n * y.d + y.n * x.d, x.d * y.d);
}

export function fSub(a: number | Frac, b: number | Frac): Frac {
  const x = toFrac(a);
  const y = toFrac(b);
  return frac(x.n * y.d - y.n * x.d, x.d * y.d);
}

export function fMul(a: number | Frac, b: number | Frac): Frac {
  const x = toFrac(a);
  const y = toFrac(b);
  return frac(x.n * y.n, x.d * y.d);
}

export function fDiv(a: number | Frac, b: number | Frac): Frac {
  const x = toFrac(a);
  const y = toFrac(b);
  return frac(x.n * y.d, x.d * y.n);
}

export function fNeg(a: number | Frac): Frac {
  const x = toFrac(a);
  return { n: -x.n, d: x.d };
}

export function fAbs(a: number | Frac): Frac {
  const x = toFrac(a);
  return { n: Math.abs(x.n), d: x.d };
}

export function fPow(a: number | Frac, exp: number): Frac {
  const x = toFrac(a);
  return frac(Math.pow(x.n, exp), Math.pow(x.d, exp));
}

export function fToNum(a: number | Frac): number {
  const x = toFrac(a);
  return x.n / x.d;
}

export function fToLatex(a: number | Frac): string {
  const x = toFrac(a);
  if (x.d === 1) return `${x.n}`;
  if (x.n < 0) return `-\\frac{${-x.n}}{${x.d}}`;
  return `\\frac{${x.n}}{${x.d}}`;
}

export function fToParenLatex(a: number | Frac): string {
  const x = toFrac(a);
  if (x.n < 0 || x.d !== 1) return `\\left(${fToLatex(x)}\\right)`;
  return `${x.n}`;
}

/* ================= Polynomial & Expression Formatters ================= */

/**
 * Format a polynomial given coefficients from highest degree down to constant.
 * Example: polyLatex([1, -3, 0, 2], 'x') -> "x^3 - 3x^2 + 2"
 */
export function polyLatex(coeffs: readonly (number | Frac)[], variable = 'x'): string {
  const deg = coeffs.length - 1;
  const parts: string[] = [];

  for (let i = 0; i < coeffs.length; i++) {
    const c = toFrac(coeffs[i]);
    if (c.n === 0) continue;
    const p = deg - i;
    const isFirst = parts.length === 0;
    const neg = c.n < 0;
    const absC = fAbs(c);

    let sign = '';
    if (isFirst) {
      sign = neg ? '-' : '';
    } else {
      sign = neg ? ' - ' : ' + ';
    }

    let varPart = '';
    if (p === 1) varPart = variable;
    else if (p > 1) varPart = `${variable}^{${p}}`;

    let coeffPart = '';
    if (p === 0) {
      coeffPart = fToLatex(absC);
    } else if (absC.n === 1 && absC.d === 1) {
      coeffPart = '';
    } else {
      coeffPart = fToLatex(absC);
    }

    parts.push(`${sign}${coeffPart}${varPart}`);
  }

  return parts.length > 0 ? parts.join('') : '0';
}

/**
 * Format a polynomial as a JS-style expression for FunctionGraphVisual.
 * Example: polyExpr([1, -3, 0, 2], 'x') -> "x^3 - 3*x^2 + 2"
 */
export function polyExpr(coeffs: readonly (number | Frac)[], variable = 'x'): string {
  const deg = coeffs.length - 1;
  const parts: string[] = [];
  for (let i = 0; i < coeffs.length; i++) {
    const c = toFrac(coeffs[i]);
    if (c.n === 0) continue;
    const p = deg - i;
    const isFirst = parts.length === 0;
    const neg = c.n < 0;
    const absC = fAbs(c);
    const sign = isFirst ? (neg ? '-' : '') : neg ? ' - ' : ' + ';
    const numStr = absC.d === 1 ? `${absC.n}` : `(${absC.n}/${absC.d})`;
    if (p === 0) {
      parts.push(`${sign}${numStr}`);
    } else {
      const powStr = p === 1 ? variable : `${variable}^${p}`;
      if (absC.n === 1 && absC.d === 1) {
        parts.push(`${sign}${powStr}`);
      } else {
        parts.push(`${sign}${numStr}*${powStr}`);
      }
    }
  }
  return parts.length > 0 ? parts.join('') : '0';
}

/**
 * Format (x - r) cleanly:
 *   r = 0 -> "x"
 *   r = 2 -> "(x - 2)"
 *   r = -3 -> "(x + 3)"
 */
export function linearFactor(root: number | Frac, variable = 'x', wrapIfZero = false): string {
  const r = toFrac(root);
  if (r.n === 0) return wrapIfZero ? `(${variable})` : variable;
  if (r.n > 0) return `(${variable} - ${fToLatex(r)})`;
  return `(${variable} + ${fToLatex(fAbs(r))})`;
}

/**
 * Format a linear combination of named terms, e.g. plane equation ax + by + cz + d.
 * Each entry is [coeff, symbol] where symbol='' for constant term.
 */
export function linearComboLatex(terms: readonly [number | Frac, string][]): string {
  const parts: string[] = [];
  for (const [rawC, sym] of terms) {
    const c = toFrac(rawC);
    if (c.n === 0) continue;
    const isFirst = parts.length === 0;
    const neg = c.n < 0;
    const absC = fAbs(c);
    const sign = isFirst ? (neg ? '-' : '') : neg ? ' - ' : ' + ';
    let coeffPart = '';
    if (sym === '') {
      coeffPart = fToLatex(absC);
    } else if (absC.n === 1 && absC.d === 1) {
      coeffPart = '';
    } else {
      coeffPart = fToLatex(absC);
    }
    parts.push(`${sign}${coeffPart}${sym}`);
  }
  return parts.length > 0 ? parts.join('') : '0';
}

/**
 * Simplify sqrt(n) -> { outside, inside } where n = outside^2 * inside
 */
export function simplifySqrt(n: number): { outside: number; inside: number } {
  let out = 1;
  let rem = Math.abs(Math.round(n));
  for (let k = 2; k * k <= rem; k++) {
    while (rem % (k * k) === 0) {
      out *= k;
      rem /= k * k;
    }
  }
  return { outside: out, inside: rem };
}

export function sqrtLatex(n: number): string {
  if (n === 0) return '0';
  const { outside, inside } = simplifySqrt(n);
  if (inside === 1) return `${outside}`;
  if (outside === 1) return `\\sqrt{${inside}}`;
  return `${outside}\\sqrt{${inside}}`;
}

/**
 * Format exact fraction num / sqrt(denSq) rationalized!
 */
export function rationalizedSqrtFracLatex(num: number, denSq: number): string {
  if (num === 0) return '0';
  const sign = num < 0 ? '-' : '';
  const absNum = Math.abs(Math.round(num));
  const { outside, inside } = simplifySqrt(denSq);
  // absNum / (outside * sqrt(inside)) = (absNum * sqrt(inside)) / (outside * inside)
  const den = outside * inside;
  const g = gcd(absNum, den);
  const topNum = absNum / g;
  const bot = den / g;
  if (inside === 1) {
    return bot === 1 ? `${sign}${topNum}` : `${sign}\\frac{${topNum}}{${bot}}`;
  }
  const topStr = topNum === 1 ? `\\sqrt{${inside}}` : `${topNum}\\sqrt{${inside}}`;
  return bot === 1 ? `${sign}${topStr}` : `${sign}\\frac{${topStr}}{${bot}}`;
}

export function vec3Latex(v: readonly [number | Frac, number | Frac, number | Frac]): string {
  return `(${fToLatex(v[0])},\\ ${fToLatex(v[1])},\\ ${fToLatex(v[2])})`;
}

export function vec2Latex(v: readonly [number | Frac, number | Frac]): string {
  return `(${fToLatex(v[0])},\\ ${fToLatex(v[1])})`;
}

/**
 * Standard Normal Distribution Table values: p(z) = P(0 <= Z <= z)
 * Exact 4-decimal textbook values matching Japanese high school Math B tables.
 */
export const STD_NORMAL_TABLE: Record<string, number> = {
  '0.50': 0.1915,
  '0.60': 0.2257,
  '0.75': 0.2734,
  '0.80': 0.2881,
  '1.00': 0.3413,
  '1.20': 0.3849,
  '1.25': 0.3944,
  '1.28': 0.3997,
  '1.40': 0.4192,
  '1.50': 0.4332,
  '1.60': 0.4452,
  '1.64': 0.4495,
  '1.65': 0.4505,
  '1.75': 0.4599,
  '1.80': 0.4641,
  '1.96': 0.4750,
  '2.00': 0.4772,
  '2.20': 0.4861,
  '2.25': 0.4878,
  '2.33': 0.4901,
  '2.40': 0.4918,
  '2.50': 0.4938,
  '2.58': 0.4951,
  '3.00': 0.4987,
};

export function normalTableP(z: number): number {
  const key = Math.abs(z).toFixed(2);
  if (key in STD_NORMAL_TABLE) return STD_NORMAL_TABLE[key];
  // Fallback erf approximation (accurate to 4 decimals)
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429;
  const erf = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-x * x);
  return Math.round((erf / 2) * 10000) / 10000;
}

export function fmtDec(val: number, digits = 4): string {
  return Number(val.toFixed(digits)).toFixed(digits);
}
