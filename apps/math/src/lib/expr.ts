/**
 * 小さく安全な数式パーサ／評価器。
 * 問題データ(JSON)内の「動かせる図」の式を eval を使わずに計算する。
 *
 * 文法:
 *   cmp   := add (('<'|'>'|'<='|'>=') add)?
 *   add   := mul (('+'|'-') mul)*
 *   mul   := unary (('*'|'/') unary)*
 *   unary := ('-'|'+') unary | pow
 *   pow   := atom ('^' unary)?
 *   atom  := number | name | name '(' args ')' | '(' cmp ')'
 */

export type Scope = Record<string, number>;
type Node =
  | { k: 'num'; v: number }
  | { k: 'var'; n: string }
  | { k: 'neg'; a: Node }
  | { k: 'bin'; op: string; a: Node; b: Node }
  | { k: 'call'; f: string; args: Node[] };

const FUNCS: Record<string, (...a: number[]) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log10,
  min: Math.min,
  max: Math.max,
  floor: Math.floor,
  sign: Math.sign,
  cbrt: Math.cbrt,
};

const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };

export class ExprError extends Error {}

function tokenize(src: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n') {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j++;
      if (src[j] === 'e' && /[0-9+-]/.test(src[j + 1] ?? '') && !/[a-z]/i.test(src[j + 2] ?? '')) {
        j += 2;
        while (j < src.length && /[0-9]/.test(src[j])) j++;
      }
      tokens.push(src.slice(i, j));
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < src.length && /[A-Za-z_0-9]/.test(src[j])) j++;
      tokens.push(src.slice(i, j));
      i = j;
      continue;
    }
    if ((c === '<' || c === '>') && src[i + 1] === '=') {
      tokens.push(c + '=');
      i += 2;
      continue;
    }
    if ('+-*/^(),<>'.includes(c)) {
      tokens.push(c);
      i++;
      continue;
    }
    throw new ExprError(`使えない文字 "${c}" が含まれています: ${src}`);
  }
  return tokens;
}

function parse(src: string): Node {
  const t = tokenize(src);
  let p = 0;
  const peek = () => t[p];
  const eat = (s?: string) => {
    const tok = t[p];
    if (s !== undefined && tok !== s) throw new ExprError(`"${s}" が必要です: ${src}`);
    p++;
    return tok;
  };

  const cmp = (): Node => {
    let a = add();
    const op = peek();
    if (op === '<' || op === '>' || op === '<=' || op === '>=') {
      eat();
      a = { k: 'bin', op, a, b: add() };
    }
    return a;
  };
  const add = (): Node => {
    let a = mul();
    while (peek() === '+' || peek() === '-') {
      const op = eat();
      a = { k: 'bin', op, a, b: mul() };
    }
    return a;
  };
  const mul = (): Node => {
    let a = unary();
    while (peek() === '*' || peek() === '/') {
      const op = eat();
      a = { k: 'bin', op, a, b: unary() };
    }
    return a;
  };
  const unary = (): Node => {
    if (peek() === '-') {
      eat();
      return { k: 'neg', a: unary() };
    }
    if (peek() === '+') {
      eat();
      return unary();
    }
    return pow();
  };
  const pow = (): Node => {
    const a = atom();
    if (peek() === '^') {
      eat();
      return { k: 'bin', op: '^', a, b: unary() };
    }
    return a;
  };
  const atom = (): Node => {
    const tok = peek();
    if (tok === undefined) throw new ExprError(`式が途中で終わっています: ${src}`);
    if (tok === '(') {
      eat();
      const n = cmp();
      eat(')');
      return n;
    }
    if (/^[0-9.]/.test(tok)) {
      eat();
      const v = Number(tok);
      if (Number.isNaN(v)) throw new ExprError(`数値が不正です "${tok}": ${src}`);
      return { k: 'num', v };
    }
    if (/^[A-Za-z_]/.test(tok)) {
      eat();
      if (peek() === '(') {
        if (!(tok in FUNCS)) throw new ExprError(`未知の関数 "${tok}": ${src}`);
        eat('(');
        const args: Node[] = [];
        if (peek() !== ')') {
          args.push(cmp());
          while (peek() === ',') {
            eat();
            args.push(cmp());
          }
        }
        eat(')');
        return { k: 'call', f: tok, args };
      }
      return { k: 'var', n: tok };
    }
    throw new ExprError(`予期しない記号 "${tok}": ${src}`);
  };

  const node = cmp();
  if (p !== t.length) throw new ExprError(`余分な記号 "${t[p]}" があります: ${src}`);
  return node;
}

function evalNode(n: Node, s: Scope): number {
  switch (n.k) {
    case 'num':
      return n.v;
    case 'var':
      if (n.n in s) return s[n.n];
      if (n.n in CONSTS) return CONSTS[n.n];
      throw new ExprError(`未定義の変数 "${n.n}"`);
    case 'neg':
      return -evalNode(n.a, s);
    case 'call':
      return FUNCS[n.f](...n.args.map((a) => evalNode(a, s)));
    case 'bin': {
      const a = evalNode(n.a, s);
      const b = evalNode(n.b, s);
      switch (n.op) {
        case '+':
          return a + b;
        case '-':
          return a - b;
        case '*':
          return a * b;
        case '/':
          return a / b;
        case '^':
          // 負の底 × 分数指数（例: (-8)^(1/3)）は実数の立方根として扱う
          if (a < 0 && !Number.isInteger(b)) {
            const inv = 1 / b;
            if (Number.isInteger(inv) && Math.abs(inv) % 2 === 1) return -Math.pow(-a, b);
          }
          return Math.pow(a, b);
        case '<':
          return a < b ? 1 : 0;
        case '>':
          return a > b ? 1 : 0;
        case '<=':
          return a <= b ? 1 : 0;
        case '>=':
          return a >= b ? 1 : 0;
      }
    }
  }
  throw new ExprError('評価できない式です');
}

const cache = new Map<string, Node>();

export function compile(src: string): (scope: Scope) => number {
  let node = cache.get(src);
  if (!node) {
    node = parse(src);
    cache.set(src, node);
  }
  const n = node;
  return (scope: Scope) => evalNode(n, scope);
}

/** 失敗時は NaN を返す安全版 */
export function evaluate(src: string, scope: Scope): number {
  try {
    return compile(src)(scope);
  } catch {
    return NaN;
  }
}

/** 式に含まれる変数名（定数・関数を除く） */
export function collectVariables(src: string): string[] {
  const out = new Set<string>();
  const walk = (n: Node) => {
    if (n.k === 'var' && !(n.n in CONSTS)) out.add(n.n);
    if (n.k === 'neg') walk(n.a);
    if (n.k === 'bin') {
      walk(n.a);
      walk(n.b);
    }
    if (n.k === 'call') n.args.forEach(walk);
  };
  walk(parse(src));
  return [...out];
}

/** params の値から vars を順に計算したスコープを作る */
export function buildScope(
  params: { name: string; value: number }[] | undefined,
  vars: { name: string; expr: string }[] | undefined,
  values?: Record<string, number>,
): Scope {
  const scope: Scope = {};
  for (const p of params ?? []) scope[p.name] = values?.[p.name] ?? p.value;
  for (const v of vars ?? []) scope[v.name] = evaluate(v.expr, scope);
  return scope;
}

/** シンプソン則による数値積分 */
export function integrate(f: (x: number) => number, a: number, b: number, n = 200): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) return 0;
  const N = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / N;
  let sum = f(a) + f(b);
  for (let i = 1; i < N; i++) sum += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
  return (sum * h) / 3;
}
