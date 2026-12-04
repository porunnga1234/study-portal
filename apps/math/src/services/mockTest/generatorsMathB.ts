import type { MockTestQuestion } from '../../types/mockTest';
import type { Rng } from '../../lib/mathFormat';
import {
  fAdd,
  fmtDec,
  fMul,
  frac,
  fSub,
  fToLatex,
  normalTableP,
  sqrtLatex,
} from '../../lib/mathFormat';

type UnitGenFn = (rng: Rng, roundIndex: number) => MockTestQuestion[];

/* =========================================================================
 * mathB-sec08: 確率変数の和と積, 二項分布 (3問: 30 + 35 + 35 = 100点)
 * ========================================================================= */
function genMathBSec08(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'mathB-sec08';
  const unitLabel = '8. 確率変数の和と積, 二項分布';

  // Q1: 確率変数 X の期待値・分散・標準偏差と一次変換 Y = aX + b
  // Clean symmetric or integer-mean discrete distribution: X in {0, 1, 2, 3} or {1, 2, 3}
  const dists = [
    { vals: [0, 1, 2], probs: [frac(1, 4), frac(1, 2), frac(1, 4)] },
    { vals: [1, 2, 3], probs: [frac(1, 6), frac(2, 3), frac(1, 6)] },
    { vals: [0, 2, 4], probs: [frac(1, 4), frac(1, 2), frac(1, 4)] },
  ];
  const dist = dists[(roundIndex + rng.int(0, 1)) % dists.length];
  let ex = frac(0, 1);
  let ex2 = frac(0, 1);
  for (let i = 0; i < dist.vals.length; i++) {
    ex = fAdd(ex, fMul(dist.vals[i], dist.probs[i]));
    ex2 = fAdd(ex2, fMul(dist.vals[i] * dist.vals[i], dist.probs[i]));
  }
  const vx = fSub(ex2, fMul(ex, ex));
  const a1 = rng.pick([2, 3, -2, -3]);
  const b1 = rng.pick([-4, -1, 3, 5]);
  const ey = fAdd(fMul(a1, ex), b1);
  const vy = fMul(a1 * a1, vx);
  const absA1 = Math.abs(a1);

  const tableLines = dist.vals
    .map((v, i) => `$P(X = ${v}) = ${fToLatex(dist.probs[i])}$`)
    .join('，');

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 1,
    title: '確率変数の期待値・分散と一次変換 $Y = aX + b$',
    difficulty: '基礎',
    points: 30,
    statement: `確率変数 $X$ の確率分布が ${tableLines} で与えられている。\n(1) $X$ の期待値 $E(X)$ と分散 $V(X)$ を求めよ。\n(2) $Y = ${a1}X ${b1 >= 0 ? '+' : '-'} ${Math.abs(b1)}$ とおくとき，$Y$ の期待値 $E(Y)$ と分散 $V(Y)$ を求めよ。`,
    finalAnswer: `(1) $E(X) = ${fToLatex(ex)},\\ V(X) = ${fToLatex(vx)}$　(2) $E(Y) = ${fToLatex(ey)},\\ V(Y) = ${fToLatex(vy)}$`,
    strategy:
      '分散は公式 $V(X) = E(X^2) - \\{E(X)\\}^2$ を使うと計算が楽になります。一次変換 $Y = aX + b$ では，$E(aX+b) = aE(X)+b$，$V(aX+b) = a^2 V(X)$（$b$ は分散に影響せず，$a$ は2乗して正になる！）を正確に適用しましょう。',
    solutionSteps: [
      {
        heading: 'ステップ1：$E(X)$ と $E(X^2)$ を求める',
        body: `$$E(X) = ${dist.vals.map((v, i) => `${v}\\cdot ${fToLatex(dist.probs[i])}`).join(' + ')} = ${fToLatex(ex)}$$\n$$E(X^2) = ${dist.vals.map((v, i) => `${v}^2\\cdot ${fToLatex(dist.probs[i])}`).join(' + ')} = ${fToLatex(ex2)}$$`,
      },
      {
        heading: 'ステップ2：公式から $V(X)$ を計算する',
        body: `$$V(X) = E(X^2) - \\{E(X)\\}^2 = ${fToLatex(ex2)} - \\left(${fToLatex(ex)}\\right)^2 = ${fToLatex(vx)}$$`,
      },
      {
        heading: 'ステップ3：一次変換の公式で $E(Y),\\ V(Y)$ を求める',
        body: `$$E(Y) = ${a1}E(X) ${b1 >= 0 ? '+' : '-'} ${Math.abs(b1)} = ${a1}\\cdot ${fToLatex(ex)} ${b1 >= 0 ? '+' : '-'} ${Math.abs(b1)} = ${fToLatex(ey)}$$\n$$V(Y) = (${a1})^2 V(X) = ${absA1 * absA1} \\cdot ${fToLatex(vx)} = ${fToLatex(vy)}$$`,
      },
    ],
    tipsAndPitfalls: [
      'よくあるミス：$a < 0$ のときに $V(aX+b) = a V(X)$ や $\\sigma(aX+b) = a\\sigma(X)$ と負にしてしまうミス！分散は $a^2$ 倍，標準偏差は $|a|$ 倍で必ず $0$ 以上です。',
    ],
    rubric: [
      { id: 'r1', description: '(1) $E(X) = ' + fToLatex(ex) + '$ を正確に求めた', points: 7 },
      { id: 'r2', description: '(1) $V(X) = E(X^2) - \\{E(X)\\}^2$ から $V(X) = ' + fToLatex(vx) + '$ を求めた', points: 8 },
      { id: 'r3', description: '(2) $E(Y) = ' + fToLatex(ey) + '$ を正しく計算した', points: 7 },
      { id: 'r4', description: '(2) $V(Y) = a^2 V(X) = ' + fToLatex(vy) + '$ を符号ミスなく計算した', points: 8 },
    ],
  };

  // Q2: 二項分布 B(n, p) の期待値・分散・標準偏差
  const configs2 = [
    { n: 72, pNum: 1, pDen: 3, desc: '1個のサイコロを72回投げるとき，3の倍数が出る回数' },
    { n: 100, pNum: 1, pDen: 5, desc: 'あたりが20%のくじを復元抽出で100回引くとき，あたりが出る回数' },
    { n: 180, pNum: 1, pDen: 6, desc: '1個のサイコロを180回投げるとき，1の目が出る回数' },
    { n: 64, pNum: 1, pDen: 2, desc: '1枚の硬貨を64回投げるとき，表が出る回数' },
  ];
  const c2 = configs2[(roundIndex + rng.int(0, 1)) % configs2.length];
  const p2 = frac(c2.pNum, c2.pDen);
  const q2p = fSub(1, p2);
  const mean2 = fMul(c2.n, p2);
  const var2 = fMul(mean2, q2p);
  const sd2Num = var2.n; // var2.d is 1 for all configs2!
  const sd2Str = var2.d === 1 ? sqrtLatex(sd2Num) : `\\sqrt{${fToLatex(var2)}}`;

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 2,
    title: '二項分布 $B(n, p)$ の期待値・分散・標準偏差',
    difficulty: '基礎',
    points: 35,
    statement: `${c2.desc}を $X$ とする。\n(1) $X$ が従う確率分布を $B(n,\\ p)$ の形で表せ。\n(2) $X$ の期待値 $E(X)$，分散 $V(X)$，標準偏差 $\\sigma(X)$ をそれぞれ求めよ。`,
    finalAnswer: `(1) $B\\left(${c2.n},\\ ${fToLatex(p2)}\\right)$　(2) $E(X) = ${fToLatex(mean2)},\\ V(X) = ${fToLatex(var2)},\\ \\sigma(X) = ${sd2Str}$`,
    strategy:
      '独立な試行を $n$ 回繰り返し，1回あたり確率 $p$ で起こる事象の回数は二項分布 $B(n, p)$ に従います。公式 $E(X) = np$, $V(X) = npq$, $\\sigma(X) = \\sqrt{npq}$（$q = 1 - p$）を使えば即座に求められます。',
    solutionSteps: [
      {
        heading: 'ステップ1：二項分布のパラメータ $n,\\ p$ を特定する',
        body: `試行回数 $n = ${c2.n}$，1回の試行で事象が起こる確率は $p = ${fToLatex(p2)}$ であり，各試行は独立なので，\n$$X \\text{ は二項分布 } B\\left(${c2.n},\\ ${fToLatex(p2)}\\right) \\text{ に従う。}$$`,
      },
      {
        heading: 'ステップ2：期待値・分散・標準偏差を計算する',
        body: `$q = 1 - p = ${fToLatex(q2p)}$ とおくと，\n$$E(X) = np = ${c2.n} \\cdot ${fToLatex(p2)} = ${fToLatex(mean2)}$$\n$$V(X) = npq = ${fToLatex(mean2)} \\cdot ${fToLatex(q2p)} = ${fToLatex(var2)}$$\n$$\\sigma(X) = \\sqrt{V(X)} = \\sqrt{${fToLatex(var2)}} = ${sd2Str}$$`,
      },
    ],
    tipsAndPitfalls: [
      '「復元抽出（または独立反復試行）」だからこそ二項分布が使えます。非復元抽出の場合は二項分布になりません。',
    ],
    rubric: [
      { id: 'r1', description: '(1) $X$ が二項分布 $B(' + c2.n + ', ' + fToLatex(p2) + ')$ に従うことを正しく示した', points: 10 },
      { id: 'r2', description: '(2) $E(X) = np = ' + fToLatex(mean2) + '$ を正確に求めた', points: 8 },
      { id: 'r3', description: '(2) $V(X) = np(1-p) = ' + fToLatex(var2) + '$ を正確に求めた', points: 9 },
      { id: 'r4', description: '(2) $\\sigma(X) = ' + sd2Str + '$ を根号の整理まで正確に求めた', points: 8 },
    ],
  };

  // Q3: 期待値と分散（または標準偏差）から n と p を逆算
  const configs3 = [
    { n: 25, pNum: 2, pDen: 5 }, // E = 10, V = 6
    { n: 36, pNum: 1, pDen: 3 }, // E = 12, V = 8
    { n: 40, pNum: 1, pDen: 4 }, // E = 10, V = 15/2 -> skip non-int
    { n: 48, pNum: 1, pDen: 4 }, // E = 12, V = 9 -> sd = 3!
    { n: 50, pNum: 1, pDen: 5 }, // E = 10, V = 8
  ];
  const cleanConfigs3 = [configs3[0], configs3[1], configs3[3], configs3[4]];
  const c3 = cleanConfigs3[(roundIndex + rng.int(0, 1)) % cleanConfigs3.length];
  const p3 = frac(c3.pNum, c3.pDen);
  const q3p = fSub(1, p3);
  const e3 = fMul(c3.n, p3);
  const v3 = fMul(e3, q3p);

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 3,
    title: '期待値と分散の条件から二項分布の $n,\\ p$ を決定する',
    difficulty: '標準',
    points: 35,
    statement: `確率変数 $X$ が二項分布 $B(n,\\ p)$ に従い，期待値が $E(X) = ${fToLatex(e3)}$，分散が $V(X) = ${fToLatex(v3)}$ であるとき，$n$ と $p$ の値を求めよ。`,
    finalAnswer: `$n = ${c3.n},\\ p = ${fToLatex(p3)}$`,
    strategy:
      '$np = E(X)$ と $np(1-p) = V(X)$ の連立方程式を立てます。第2式に第1式をそのまま代入（つまり $\\frac{V(X)}{E(X)} = 1 - p$ を計算）すると，一発で $p$ が求まります！',
    solutionSteps: [
      {
        heading: 'ステップ1：公式より連立方程式を立てる',
        body: `$$np = ${fToLatex(e3)} \\quad \\cdots (1), \\qquad np(1 - p) = ${fToLatex(v3)} \\quad \\cdots (2)$$`,
      },
      {
        heading: 'ステップ2：$(1)$ を $(2)$ に代入して $p$ を求める',
        body: `$$${fToLatex(e3)}(1 - p) = ${fToLatex(v3)} \\implies 1 - p = \\frac{${fToLatex(v3)}}{${fToLatex(e3)}} = ${fToLatex(q3p)}$$\nよって，\n$$p = 1 - ${fToLatex(q3p)} = ${fToLatex(p3)}$$`,
      },
      {
        heading: 'ステップ3：$n$ を求める',
        body: `$p = ${fToLatex(p3)}$ を $(1)$ に代入すると，\n$$n \\cdot ${fToLatex(p3)} = ${fToLatex(e3)} \\implies n = ${c3.n}$$`,
      },
    ],
    tipsAndPitfalls: [
      '求めた $n$ が正の整数，$p$ が $0 < p < 1$ を満たしているか必ず確認しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '$np=' + fToLatex(e3) + ',\\ np(1-p)=' + fToLatex(v3) + '$ の連立方程式を正しく立てた', points: 10 },
      { id: 'r2', description: '$1 - p = ' + fToLatex(q3p) + '$ から $p = ' + fToLatex(p3) + '$ を導いた', points: 13 },
      { id: 'r3', description: '$n = ' + c3.n + '$ を正確に計算した', points: 12 },
    ],
  };

  return [q1, q2, q3];
}

/* =========================================================================
 * mathB-sec09: 正規分布 (4問 × 25点 = 100点)
 * ========================================================================= */
function genMathBSec09(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'mathB-sec09';
  const unitLabel = '9. 正規分布';

  // Q1: 確率密度関数 f(x) = k*x on [0, a] -> integral = k a^2 / 2 = 1 => k = 2/a^2
  const a1 = rng.pick([2, 4, 6]);
  const b1 = a1 / 2;
  const k1 = frac(2, a1 * a1);
  // P(b1 <= X <= a1) = 1 - (b1/a1)^2 = 3/4!
  const prob1 = frac(3, 4);

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 1,
    title: '確率密度関数の定数決定と確率の計算',
    difficulty: '基礎',
    points: 25,
    statement: `連続型確率変数 $X$ のとる値の範囲が $0 \\leqq x \\leqq ${a1}$ であり，その確率密度関数が $f(x) = kx$（$k$ は定数）で与えられるとき，次の問いに答えよ。\n(1) 定数 $k$ の値を求めよ。\n(2) 確率 $P(${b1} \\leqq X \\leqq ${a1})$ を求めよ。`,
    finalAnswer: `(1) $k = ${fToLatex(k1)}$　(2) $P(${b1} \\leqq X \\leqq ${a1}) = ${fToLatex(prob1)}$`,
    strategy:
      '確率密度関数 $f(x)$ の2大性質は「① 常に $f(x) \\geqq 0$」「② 全範囲の定積分（面積）が $1$」です。$f(x)=kx$ は直線なので，三角形の面積または定積分 $\\int_0^{' + a1 + '} kx\\,dx = 1$ から $k$ を求めます。',
    solutionSteps: [
      {
        heading: 'ステップ1：全範囲の積分が $1$ より $k$ を決定する',
        body: `$$\\int_{0}^{${a1}} kx\\,dx = \\left[\\frac{k}{2}x^2\\right]_{0}^{${a1}} = ${(a1 * a1) / 2}k = 1 \\implies k = ${fToLatex(k1)}$$`,
      },
      {
        heading: 'ステップ2：区間 $[${b1},\\ ${a1}]$ の定積分で確率を求める',
        body: `$$P(${b1} \\leqq X \\leqq ${a1}) = \\int_{${b1}}^{${a1}} ${fToLatex(k1)}x\\,dx = \\left[${fToLatex(fMul(k1, frac(1, 2)))}x^2\\right]_{${b1}}^{${a1}} = ${fToLatex(fMul(k1, frac(1, 2)))}(${a1}^2 - ${b1}^2) = ${fToLatex(prob1)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '三角形の相似比（底辺 $1:2 \\implies$ 面積比 $1:4$）を使うと，$P(0 \\leqq X \\leqq ' + b1 + ') = \\frac{1}{4}$ より $P(' + b1 + ' \\leqq X \\leqq ' + a1 + ') = 1 - \\frac{1}{4} = \\frac{3}{4}$ と一瞬で検算できます！',
    ],
    rubric: [
      { id: 'r1', description: '$\\int_0^{' + a1 + '} kx\\,dx = 1$ を立式して $k = ' + fToLatex(k1) + '$ を求めた', points: 12 },
      { id: 'r2', description: '求める確率を定積分（または台形の面積）で正しく表した', points: 6 },
      { id: 'r3', description: '確率 $' + fToLatex(prob1) + '$ を正確に計算した', points: 7 },
    ],
  };

  // Q2: 正規分布 N(m, sigma^2) の標準化と確率計算
  const configs2 = [
    { m: 60, sd: 10, lo: 50, hi: 75 },   // z: -1.0 to 1.5
    { m: 50, sd: 8, lo: 42, hi: 66 },    // z: -1.0 to 2.0
    { m: 70, sd: 5, lo: 65, hi: 77.5 },  // z: -1.0 to 1.5
    { m: 100, sd: 15, lo: 85, hi: 130 }, // z: -1.0 to 2.0
  ];
  const c2 = configs2[(roundIndex + rng.int(0, 1)) % configs2.length];
  const zLo = (c2.lo - c2.m) / c2.sd;
  const zHi = (c2.hi - c2.m) / c2.sd;
  const pLo = normalTableP(Math.abs(zLo));
  const pHi = normalTableP(Math.abs(zHi));
  const prob2 = Number((pLo + pHi).toFixed(4));

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 2,
    title: '正規分布の標準化と確率の計算',
    difficulty: '基礎',
    points: 25,
    statement: `確率変数 $X$ が正規分布 $N(${c2.m},\\ ${c2.sd}^2)$ に従うとき，確率 $P(${c2.lo} \\leqq X \\leqq ${c2.hi})$ を求めよ。`,
    supplementNote: `【正規分布表の値】 $p(${Math.abs(zLo).toFixed(2)}) = ${fmtDec(pLo)}$，$p(${Math.abs(zHi).toFixed(2)}) = ${fmtDec(pHi)}$（ただし $p(u) = P(0 \\leqq Z \\leqq u)$）`,
    finalAnswer: `$${fmtDec(prob2)}$`,
    strategy:
      '一般の正規分布 $N(m, \\sigma^2)$ は，$Z = \\frac{X - m}{\\sigma}$ と変換（標準化）することで標準正規分布 $N(0, 1)$ に帰着できます。負の値から正の値までの区間なので，対称性から $0$ の左側と右側を**足し算**します。',
    solutionSteps: [
      {
        heading: 'ステップ1：標準化 $Z = \\frac{X - ' + c2.m + '}{' + c2.sd + '}$ を行う',
        body: `$Z = \\frac{X - ${c2.m}}{${c2.sd}}$ とおくと，$Z$ は標準正規分布 $N(0,\\ 1)$ に従う。\n- $X = ${c2.lo}$ のとき：$Z = \\frac{${c2.lo} - ${c2.m}}{${c2.sd}} = ${zLo}$\n- $X = ${c2.hi}$ のとき：$Z = \\frac{${c2.hi} - ${c2.m}}{${c2.sd}} = ${zHi}$`,
      },
      {
        heading: 'ステップ2：対称性を使って確率を計算する',
        body: `$$P(${c2.lo} \\leqq X \\leqq ${c2.hi}) = P(${zLo} \\leqq Z \\leqq ${zHi}) = P(0 \\leqq Z \\leqq ${Math.abs(zLo)}) + P(0 \\leqq Z \\leqq ${zHi})$$\n$$= ${fmtDec(pLo)} + ${fmtDec(pHi)} = ${fmtDec(prob2)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '標準正規分布のグラフを軽く描き，$Z=0$ をまたぐ区間なら「足し算」，同じ側にある区間なら「引き算」と視覚的に確認すれば符号ミスがなくなります。',
    ],
    rubric: [
      { id: 'r1', description: '標準化 $Z = \\frac{X-' + c2.m + '}{' + c2.sd + '}$ を正しく実行し，$Z$ の区間 $[' + zLo + ', ' + zHi + ']$ を求めた', points: 10 },
      { id: 'r2', description: '対称性より $p(' + Math.abs(zLo) + ') + p(' + zHi + ')$ と正しく分解した', points: 8 },
      { id: 'r3', description: '最終確率 $' + fmtDec(prob2) + '$ を正確に計算した', points: 7 },
    ],
    interactiveVisual: {
      type: 'normal_dist',
      title: '正規分布の標準化と面積（確率）',
      mean: `${c2.m}`,
      sd: `${c2.sd}`,
      region: 'between',
      lower: `${c2.lo}`,
      upper: `${c2.hi}`,
      xLabel: 'X',
      showZAxis: true,
    },
  };

  // Q3: 正規分布の応用（上位割合・人数）
  const configs3 = [
    { m: 65, sd: 10, cut: 80, total: 1000 }, // z = 1.50 -> upper = 0.5 - 0.4332 = 0.0668 -> 67人
    { m: 70, sd: 8, cut: 86, total: 500 },   // z = 2.00 -> upper = 0.5 - 0.4772 = 0.0228 -> 11人
    { m: 55, sd: 12, cut: 70, total: 800 },  // z = 1.25 -> upper = 0.5 - 0.3944 = 0.1056 -> 84人
  ];
  const c3 = configs3[(roundIndex + rng.int(0, 1)) % configs3.length];
  const z3 = (c3.cut - c3.m) / c3.sd;
  const pZ3 = normalTableP(z3);
  const upperProb3 = Number((0.5 - pZ3).toFixed(4));
  const estPeople = Math.round(c3.total * upperProb3);

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 3,
    title: '正規分布の応用（試験成績の上位人数）',
    difficulty: '標準',
    points: 25,
    statement: `$${c3.total}$ 人が受験した数学の試験の得点 $X$ は，平均 $${c3.m}$ 点，標準偏差 $${c3.sd}$ 点の正規分布 $N(${c3.m},\\ ${c3.sd}^2)$ に従うものとする。得点が $${c3.cut}$ 点以上の受験者は約何人いると推定されるか。小数第1位を四捨五入して整数で答えよ。`,
    supplementNote: `【正規分布表の値】 $p(${z3.toFixed(2)}) = ${fmtDec(pZ3)}$`,
    finalAnswer: `約 $${estPeople}$ 人`,
    strategy:
      '「$' + c3.cut + '$ 点以上」の確率は $P(X \\geqq ' + c3.cut + ') = P(Z \\geqq ' + z3 + ') = 0.5 - p(' + z3 + ')$ です。求めた確率に全体人数 $' + c3.total + '$ を掛けて人数を出します。',
    solutionSteps: [
      {
        heading: 'ステップ1：標準化して $P(X \\geqq ' + c3.cut + ')$ を求める',
        body: `$Z = \\frac{X - ${c3.m}}{${c3.sd}}$ とおくと，$X = ${c3.cut}$ のとき $Z = \\frac{${c3.cut} - ${c3.m}}{${c3.sd}} = ${z3}$。\nよって，\n$$P(X \\geqq ${c3.cut}) = P(Z \\geqq ${z3}) = 0.5 - p(${z3.toFixed(2)}) = 0.5 - ${fmtDec(pZ3)} = ${fmtDec(upperProb3)}$$`,
      },
      {
        heading: 'ステップ2：受験者数を計算する',
        body: `$$${c3.total} \\times ${fmtDec(upperProb3)} = ${(c3.total * upperProb3).toFixed(1)}$$\n小数第1位を四捨五入して，約 **$${estPeople}$ 人**。`,
      },
    ],
    tipsAndPitfalls: [
      '$P(Z \\geqq u) = 0.5 - p(u)$ であり，$1 - p(u)$ ではありません（右半分の全面積は $0.5$ です）。',
    ],
    rubric: [
      { id: 'r1', description: '$Z = ' + z3 + '$ への標準化を正しく行った', points: 8 },
      { id: 'r2', description: '$P(Z \\geqq ' + z3 + ') = 0.5 - ' + fmtDec(pZ3) + ' = ' + fmtDec(upperProb3) + '$ を正しく求めた', points: 10 },
      { id: 'r3', description: '人数計算と四捨五入により約 $' + estPeople + '$ 人を導いた', points: 7 },
    ],
  };

  // Q4: 二項分布の正規近似
  const configs4 = [
    { n: 400, pNum: 1, pDen: 5, m: 80, sd: 8, lo: 68, hi: 92, zLo: -1.5, zHi: 1.5 },
    { n: 900, pNum: 1, pDen: 10, m: 90, sd: 9, lo: 81, hi: 108, zLo: -1.0, zHi: 2.0 },
    { n: 180, pNum: 1, pDen: 6, m: 30, sd: 5, lo: 25, hi: 40, zLo: -1.0, zHi: 2.0 },
  ];
  const c4 = configs4[(roundIndex + rng.int(0, 1)) % configs4.length];
  const p4Lo = normalTableP(Math.abs(c4.zLo));
  const p4Hi = normalTableP(Math.abs(c4.zHi));
  const prob4 = Number((p4Lo + p4Hi).toFixed(4));

  const q4: MockTestQuestion = {
    id: `${unitId}-q4-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 4,
    title: '二項分布の正規分布による近似',
    difficulty: '応用',
    points: 25,
    statement: `確率変数 $X$ が二項分布 $B\\left(${c4.n},\\ \\frac{${c4.pNum}}{${c4.pDen}}\\right)$ に従うとする。$n$ が十分に大きいことから正規分布で近似して，確率 $P(${c4.lo} \\leqq X \\leqq ${c4.hi})$ の近似値を求めよ。`,
    supplementNote: `【正規分布表の値】 $p(${Math.abs(c4.zLo).toFixed(2)}) = ${fmtDec(p4Lo)}$${Math.abs(c4.zLo) !== Math.abs(c4.zHi) ? `，$p(${Math.abs(c4.zHi).toFixed(2)}) = ${fmtDec(p4Hi)}$` : ''}`,
    finalAnswer: `$${fmtDec(prob4)}$`,
    strategy:
      '二項分布 $B(n, p)$ は $n$ が大きいとき，平均 $m = np$，標準偏差 $\\sigma = \\sqrt{np(1-p)}$ の正規分布 $N(np, np(1-p))$ に近似的に従います。まず $m$ と $\\sigma$ を求めてから標準化します。',
    solutionSteps: [
      {
        heading: 'ステップ1：平均 $m$ と標準偏差 $\\sigma$ を求める',
        body: `$$m = np = ${c4.n} \\cdot \\frac{${c4.pNum}}{${c4.pDen}} = ${c4.m}$$\n$$\\sigma = \\sqrt{np(1-p)} = \\sqrt{${c4.m} \\cdot \\frac{${c4.pDen - c4.pNum}}{${c4.pDen}}} = \\sqrt{${c4.sd * c4.sd}} = ${c4.sd}$$\nよって $X$ は近似的に正規分布 $N(${c4.m},\\ ${c4.sd}^2)$ に従う。`,
      },
      {
        heading: 'ステップ2：標準化して確率を求める',
        body: `$Z = \\frac{X - ${c4.m}}{${c4.sd}}$ とおくと，\n$$P(${c4.lo} \\leqq X \\leqq ${c4.hi}) = P\\left(\\frac{${c4.lo} - ${c4.m}}{${c4.sd}} \\leqq Z \\leqq \\frac{${c4.hi} - ${c4.m}}{${c4.sd}}\\right) = P(${c4.zLo} \\leqq Z \\leqq ${c4.zHi})$$\n$$= p(${Math.abs(c4.zLo).toFixed(2)}) + p(${Math.abs(c4.zHi).toFixed(2)}) = ${fmtDec(p4Lo)} + ${fmtDec(p4Hi)} = ${fmtDec(prob4)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '分散 $npq = ' + c4.sd * c4.sd + '$ をそのまま標準偏差として割ってしまわないよう，必ずルートをとって $\\sigma = ' + c4.sd + '$ で割りましょう。',
    ],
    rubric: [
      { id: 'r1', description: '$m = ' + c4.m + '$ と $\\sigma = ' + c4.sd + '$ を正しく計算した', points: 10 },
      { id: 'r2', description: '正規近似し，$Z$ の区間 $[' + c4.zLo + ', ' + c4.zHi + ']$ に標準化した', points: 8 },
      { id: 'r3', description: '近似確率 $' + fmtDec(prob4) + '$ を正確に計算した', points: 7 },
    ],
  };

  return [q1, q2, q3, q4];
}

/* =========================================================================
 * mathB-sec10: 母集団と標本 (4問 × 25点 = 100点)
 * ========================================================================= */
function genMathBSec10(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'mathB-sec10';
  const unitLabel = '10. 母集団と標本';

  // Q1: 小母集団の母平均・母標準偏差
  const pops = [
    { cards: [1, 3, 5, 7], m: 4, v: 5 },
    { cards: [2, 4, 6, 8], m: 5, v: 5 },
    { cards: [1, 2, 3, 4, 5], m: 3, v: 2 },
    { cards: [2, 5, 8], m: 5, v: 6 },
  ];
  const pop = pops[(roundIndex + rng.int(0, 1)) % pops.length];
  const sd1 = sqrtLatex(pop.v);

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 1,
    title: '母集団の母平均・母分散・母標準偏差',
    difficulty: '基礎',
    points: 25,
    statement: `数字 $${pop.cards.join(',\\ ')}$ が書かれたカードが1枚ずつ，計 $${pop.cards.length}$ 枚入っている袋がある。これを母集団とするとき，母平均 $m$，母分散 $\\sigma^2$，母標準偏差 $\\sigma$ を求めよ。`,
    finalAnswer: `$m = ${pop.m},\\ \\sigma^2 = ${pop.v},\\ \\sigma = ${sd1}$`,
    strategy:
      'すべての要素が等確率 $\\frac{1}{N}$ で選ばれる母集団では，母平均はデータの算術平均，母分散は「偏差の2乗の平均」で求めます。',
    solutionSteps: [
      {
        heading: 'ステップ1：母平均 $m$ を求める',
        body: `$$m = \\frac{${pop.cards.join(' + ')}}{${pop.cards.length}} = ${pop.m}$$`,
      },
      {
        heading: 'ステップ2：母分散 $\\sigma^2$ と母標準偏差 $\\sigma$ を求める',
        body: `$$\\sigma^2 = \\frac{${pop.cards.map((c) => `(${c} - ${pop.m})^2`).join(' + ')}}{${pop.cards.length}} = ${pop.v}$$\nよって母標準偏差は $\\sigma = \\sqrt{${pop.v}} = ${sd1}$。`,
      },
    ],
    tipsAndPitfalls: [
      '母分散と母標準偏差の書き間違い（2乗を外し忘れる）に気をつけましょう。',
    ],
    rubric: [
      { id: 'r1', description: '母平均 $m = ' + pop.m + '$ を正しく求めた', points: 8 },
      { id: 'r2', description: '母分散 $\\sigma^2 = ' + pop.v + '$ を正しく計算した', points: 10 },
      { id: 'r3', description: '母標準偏差 $\\sigma = ' + sd1 + '$ を正しく求めた', points: 7 },
    ],
  };

  // Q2: 標本平均の期待値と標準偏差
  const m2 = rng.pick([50, 65, 120, 170]);
  const sd2 = rng.pick([6, 8, 10, 12]);
  const n2 = rng.pick([16, 25, 36, 64]);
  const sqrtN2 = Math.round(Math.sqrt(n2));
  const se2 = frac(sd2, sqrtN2);

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 2,
    title: '標本平均 $\\overline{X}$ の期待値と標準偏差',
    difficulty: '基礎',
    points: 25,
    statement: `母平均 $m = ${m2}$，母標準偏差 $\\sigma = ${sd2}$ の母集団から，大きさ $n = ${n2}$ の無作為標本を抽出するとき，標本平均 $\\overline{X}$ の期待値 $E(\\overline{X})$ と標準偏差 $\\sigma(\\overline{X})$ を求めよ。`,
    finalAnswer: `$E(\\overline{X}) = ${m2},\\ \\sigma(\\overline{X}) = ${fToLatex(se2)}$`,
    strategy:
      '標本平均の公式 $E(\\overline{X}) = m$，$\\sigma(\\overline{X}) = \\frac{\\sigma}{\\sqrt{n}}$ を適用します。標本サイズ $n$ が大きくなるほど標準偏差が $\\frac{1}{\\sqrt{n}}$ 倍に小さくなり，母平均の近くに集中する（大数の法則）ことがポイントです。',
    solutionSteps: [
      {
        heading: 'ステップ1：公式を適用して計算する',
        body: `$$E(\\overline{X}) = m = ${m2}$$\n$$\\sigma(\\overline{X}) = \\frac{\\sigma}{\\sqrt{n}} = \\frac{${sd2}}{\\sqrt{${n2}}} = \\frac{${sd2}}{${sqrtN2}} = ${fToLatex(se2)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '分母は $n$ ではなく **$\\sqrt{n}$** です！分散が $\\frac{\\sigma^2}{n}$，標準偏差が $\\frac{\\sigma}{\\sqrt{n}}$ とセットで覚えましょう。',
    ],
    rubric: [
      { id: 'r1', description: '$E(\\overline{X}) = m = ' + m2 + '$ を正しく答えた', points: 10 },
      { id: 'r2', description: '$\\sigma(\\overline{X}) = \\frac{\\sigma}{\\sqrt{n}}$ を正しく適用し $' + fToLatex(se2) + '$ を求めた', points: 15 },
    ],
  };

  // Q3: 標本平均と正規分布（確率計算）
  const configs3 = [
    { m: 200, sd: 12, n: 36, se: 2, lo: 197, hi: 204, zLo: -1.5, zHi: 2.0 },
    { m: 500, sd: 15, n: 25, se: 3, lo: 497, hi: 504.5, zLo: -1.0, zHi: 1.5 },
    { m: 100, sd: 10, n: 100, se: 1, lo: 98, hi: 101.5, zLo: -2.0, zHi: 1.5 },
  ];
  const c3 = configs3[(roundIndex + rng.int(0, 1)) % configs3.length];
  const p3Lo = normalTableP(Math.abs(c3.zLo));
  const p3Hi = normalTableP(Math.abs(c3.zHi));
  const prob3 = Number((p3Lo + p3Hi).toFixed(4));

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 3,
    title: '標本平均の分布と確率計算',
    difficulty: '標準',
    points: 25,
    statement: `母平均 $${c3.m}\\text{ g}$，母標準偏差 $${c3.sd}\\text{ g}$ の製品から大きさ $n = ${c3.n}$ の無作為標本を抽出するとき，標本平均 $\\overline{X}$ が $${c3.lo}\\text{ g}$ 以上 $${c3.hi}\\text{ g}$ 以下となる確率 $P(${c3.lo} \\leqq \\overline{X} \\leqq ${c3.hi})$ を求めよ。`,
    supplementNote: `【正規分布表の値】 $p(${Math.abs(c3.zLo).toFixed(2)}) = ${fmtDec(p3Lo)}$，$p(${Math.abs(c3.zHi).toFixed(2)}) = ${fmtDec(p3Hi)}$`,
    finalAnswer: `$${fmtDec(prob3)}$`,
    strategy:
      '$n$ が大きいとき，標本平均 $\\overline{X}$ は近似的に正規分布 $N\\left(m, \\frac{\\sigma^2}{n}\\right)$ に従います。まず $\\sigma(\\overline{X}) = \\frac{\\sigma}{\\sqrt{n}} = ' + c3.se + '$ を計算し，それで標準化しましょう。',
    solutionSteps: [
      {
        heading: 'ステップ1：$\\overline{X}$ の平均と標準偏差を求める',
        body: `$E(\\overline{X}) = ${c3.m}$，$\\sigma(\\overline{X}) = \\frac{${c3.sd}}{\\sqrt{${c3.n}}} = ${c3.se}$。\nよって $\\overline{X}$ は近似的に正規分布 $N(${c3.m},\\ ${c3.se}^2)$ に従う。`,
      },
      {
        heading: 'ステップ2：標準化して確率を求める',
        body: `$Z = \\frac{\\overline{X} - ${c3.m}}{${c3.se}}$ とおくと，\n$$P(${c3.lo} \\leqq \\overline{X} \\leqq ${c3.hi}) = P(${c3.zLo} \\leqq Z \\leqq ${c3.zHi}) = ${fmtDec(p3Lo)} + ${fmtDec(p3Hi)} = ${fmtDec(prob3)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '母標準偏差 $\\sigma = ' + c3.sd + '$ ではなく，標本平均の標準偏差 $\\frac{\\sigma}{\\sqrt{n}} = ' + c3.se + '$ で割る点に注意！',
    ],
    rubric: [
      { id: 'r1', description: '$\\sigma(\\overline{X}) = ' + c3.se + '$ を正しく求め，正規分布近似を示した', points: 9 },
      { id: 'r2', description: '標準化により $P(' + c3.zLo + ' \\leqq Z \\leqq ' + c3.zHi + ')$ を導いた', points: 8 },
      { id: 'r3', description: '最終確率 $' + fmtDec(prob3) + '$ を正確に計算した', points: 8 },
    ],
    interactiveVisual: {
      type: 'normal_dist',
      title: '標本平均の分布と確率',
      mean: `${c3.m}`,
      sd: `${c3.se}`,
      region: 'between',
      lower: `${c3.lo}`,
      upper: `${c3.hi}`,
      xLabel: 'X̄',
      showZAxis: true,
    },
  };

  // Q4: 標本比率 R の期待値・標準偏差と確率
  const configs4 = [
    { p: 0.2, q: 0.8, n: 400, se: 0.02, cut: 0.23, z: 1.5 }, // 0.2 + 1.5*0.02 = 0.23
    { p: 0.5, q: 0.5, n: 100, se: 0.05, cut: 0.60, z: 2.0 }, // 0.5 + 2.0*0.05 = 0.60
    { p: 0.1, q: 0.9, n: 900, se: 0.01, cut: 0.12, z: 2.0 }, // 0.1 + 2.0*0.01 = 0.12
  ];
  const c4 = configs4[(roundIndex + rng.int(0, 1)) % configs4.length];
  const p4Z = normalTableP(c4.z);
  const prob4 = Number((0.5 - p4Z).toFixed(4));

  const q4: MockTestQuestion = {
    id: `${unitId}-q4-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 4,
    title: '標本比率 $R$ の分布と正規近似',
    difficulty: '応用',
    points: 25,
    statement: `ある特性をもつ割合（母比率）が $p = ${c4.p}$ である非常に大きな母集団から，大きさ $n = ${c4.n}$ の無作為標本を抽出するとき，標本比率を $R$ とする。\n(1) $R$ の期待値 $E(R)$ と標準偏差 $\\sigma(R)$ を求めよ。\n(2) 確率 $P(R \\geqq ${c4.cut})$ の近似値を求めよ。`,
    supplementNote: `【正規分布表の値】 $p(${c4.z.toFixed(2)}) = ${fmtDec(p4Z)}$`,
    finalAnswer: `(1) $E(R) = ${c4.p},\\ \\sigma(R) = ${c4.se}$　(2) $${fmtDec(prob4)}$`,
    strategy:
      '標本比率 $R$ は $E(R) = p$，$\\sigma(R) = \\sqrt{\\frac{p(1-p)}{n}}$ をもち，$n$ が大きいとき近似的に正規分布 $N\\left(p,\\ \\frac{p(1-p)}{n}\\right)$ に従います。',
    solutionSteps: [
      {
        heading: 'ステップ1：$E(R)$ と $\\sigma(R)$ を計算する',
        body: `$$E(R) = p = ${c4.p}$$\n$$\\sigma(R) = \\sqrt{\\frac{p(1-p)}{n}} = \\sqrt{\\frac{${c4.p} \\times ${c4.q}}{${c4.n}}} = \\sqrt{${(c4.se * c4.se).toFixed(4)}} = ${c4.se}$$`,
      },
      {
        heading: 'ステップ2：標準化して $P(R \\geqq ' + c4.cut + ')$ を求める',
        body: `$Z = \\frac{R - ${c4.p}}{${c4.se}}$ とおくと，$R = ${c4.cut}$ のとき $Z = \\frac{${c4.cut} - ${c4.p}}{${c4.se}} = ${c4.z}$。\n$$P(R \\geqq ${c4.cut}) = P(Z \\geqq ${c4.z}) = 0.5 - p(${c4.z.toFixed(2)}) = 0.5 - ${fmtDec(p4Z)} = ${fmtDec(prob4)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '標本比率 $R$ の標準偏差公式 $\\sqrt{\\frac{p(1-p)}{n}}$ は推定・検定でも毎回使う最重要公式です。',
    ],
    rubric: [
      { id: 'r1', description: '(1) $E(R) = ' + c4.p + '$ と $\\sigma(R) = ' + c4.se + '$ を正しく求めた', points: 12 },
      { id: 'r2', description: '(2) 標準化して $Z = ' + c4.z + '$ を求めた', points: 6 },
      { id: 'r3', description: '(2) $0.5 - ' + fmtDec(p4Z) + ' = ' + fmtDec(prob4) + '$ を正確に計算した', points: 7 },
    ],
  };

  return [q1, q2, q3, q4];
}

/* =========================================================================
 * mathB-sec11: 推定 (3問: 35 + 35 + 30 = 100点)
 * ========================================================================= */
function genMathBSec11(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'mathB-sec11';
  const unitLabel = '11. 推定';

  // Q1: 母平均の信頼度95%の信頼区間
  const configs1 = [
    { xbar: 64.5, sd: 8, n: 64, se: 1.0, conf: 95, z: 1.96 },
    { xbar: 150.0, sd: 12, n: 36, se: 2.0, conf: 95, z: 1.96 },
    { xbar: 72.4, sd: 10, n: 100, se: 1.0, conf: 99, z: 2.58 },
    { xbar: 42.0, sd: 15, n: 25, se: 3.0, conf: 95, z: 1.96 },
  ];
  const c1 = configs1[(roundIndex + rng.int(0, 1)) % configs1.length];
  const margin1 = Number((c1.z * c1.se).toFixed(2));
  const lo1 = Number((c1.xbar - margin1).toFixed(2));
  const hi1 = Number((c1.xbar + margin1).toFixed(2));

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 1,
    title: `母平均の信頼度 ${c1.conf}% の信頼区間`,
    difficulty: '基礎',
    points: 35,
    statement: `母標準偏差 $\\sigma = ${c1.sd}$ の母集団から，大きさ $n = ${c1.n}$ の無作為標本を抽出したところ，標本平均が $\\overline{x} = ${c1.xbar}$ であった。母平均 $m$ に対する信頼度 $${c1.conf}\\%$ の信頼区間を求めよ。`,
    supplementNote: `【参考】信頼度 $95\\%$ の係数は $1.96$，信頼度 $99\\%$ の係数は $2.58$ を用いよ。`,
    finalAnswer: `$${lo1.toFixed(2)} \\leqq m \\leqq ${hi1.toFixed(2)}$`,
    strategy:
      '母平均の信頼度 $95\\%$（$99\\%$）の信頼区間公式 $\\left[\\overline{x} - z \\frac{\\sigma}{\\sqrt{n}},\\ \\overline{x} + z \\frac{\\sigma}{\\sqrt{n}}\\right]$ に当てはめます。まず誤差限界 $z \\frac{\\sigma}{\\sqrt{n}}$ を丁寧に計算しましょう。',
    solutionSteps: [
      {
        heading: 'ステップ1：誤差限界 $z \\cdot \\frac{\\sigma}{\\sqrt{n}}$ を計算する',
        body: `信頼度 $${c1.conf}\\%$ に対応する標準正規分布の値は $z = ${c1.z}$ である。\n$$${c1.z} \\times \\frac{${c1.sd}}{\\sqrt{${c1.n}}} = ${c1.z} \\times ${c1.se} = ${margin1.toFixed(2)}$$`,
      },
      {
        heading: 'ステップ2：信頼区間の下端と上端を求める',
        body: `$$\\overline{x} - ${margin1.toFixed(2)} = ${c1.xbar} - ${margin1.toFixed(2)} = ${lo1.toFixed(2)}$$\n$$\\overline{x} + ${margin1.toFixed(2)} = ${c1.xbar} + ${margin1.toFixed(2)} = ${hi1.toFixed(2)}$$\nよって，求める信頼区間は **$${lo1.toFixed(2)} \\leqq m \\leqq ${hi1.toFixed(2)}$**。`,
      },
    ],
    tipsAndPitfalls: [
      '信頼度 $95\\% \\to 1.96$，信頼度 $99\\% \\to 2.58$ は入試でも必須の数値です。',
    ],
    rubric: [
      { id: 'r1', description: '信頼区間の公式 $\\overline{x} \\pm ' + c1.z + '\\frac{\\sigma}{\\sqrt{n}}$ を正しく立てた', points: 12 },
      { id: 'r2', description: '誤差限界 $' + margin1.toFixed(2) + '$ を正確に計算した', points: 12 },
      { id: 'r3', description: '信頼区間 $' + lo1.toFixed(2) + ' \\leqq m \\leqq ' + hi1.toFixed(2) + '$ を正しく記述した', points: 11 },
    ],
  };

  // Q2: 信頼区間の幅から必要な標本サイズ n の最小値を求める
  // Width = 2 * 1.96 * sigma / sqrt(n) <= W => sqrt(n) >= 2 * 1.96 * sigma / W
  const configs2 = [
    { sd: 5, width: 1.96 }, // sqrt(n) >= 10 => n >= 100
    { sd: 6, width: 1.96 }, // sqrt(n) >= 12 => n >= 144
    { sd: 10, width: 3.92 }, // sqrt(n) >= 10 => n >= 100
    { sd: 10, width: 1.96 }, // sqrt(n) >= 20 => n >= 400
  ];
  const c2 = configs2[(roundIndex + rng.int(0, 1)) % configs2.length];
  const sqrtNReq = Math.round((2 * 1.96 * c2.sd) / c2.width);
  const nReq = sqrtNReq * sqrtNReq;

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 2,
    title: '信頼区間の幅から必要な標本サイズ $n$ を求める',
    difficulty: '標準',
    points: 35,
    statement: `母標準偏差 $\\sigma = ${c2.sd}$ の母集団において，母平均 $m$ に対する信頼度 $95\\%$ の信頼区間の幅を $${c2.width}$ 以下にしたい。標本の大きさ $n$ は少なくともいくつ以上にする必要があるか。`,
    finalAnswer: `$n \\geqq ${nReq}$（少なくとも $${nReq}$ 以上）`,
    strategy:
      '信頼区間の**幅**は片側の誤差限界の **2倍**，すなわち $2 \\times 1.96 \\frac{\\sigma}{\\sqrt{n}}$ です！これを「$' + c2.width + '$ 以下」とする不等式を立てて $\\sqrt{n}$ について解き，最後に2乗します。',
    solutionSteps: [
      {
        heading: 'ステップ1：信頼区間の幅の条件を不等式で表す',
        body: `信頼度 $95\\%$ の信頼区間の幅は $2 \\times 1.96 \\times \\frac{${c2.sd}}{\\sqrt{n}}$ である。これが $${c2.width}$ 以下となる条件は，\n$$2 \\times 1.96 \\times \\frac{${c2.sd}}{\\sqrt{n}} \\leqq ${c2.width}$$`,
      },
      {
        heading: 'ステップ2：不等式を $n$ について解く',
        body: `両辺に $\\sqrt{n}$ を掛けて整理すると，\n$$\\sqrt{n} \\geqq \\frac{2 \\times 1.96 \\times ${c2.sd}}{${c2.width}} = ${sqrtNReq}$$\n両辺を2乗して，\n$$n \\geqq ${sqrtNReq}^2 = ${nReq}$$\nしたがって，標本の大きさは少なくとも **$${nReq}$** 以上にする必要がある。`,
      },
    ],
    tipsAndPitfalls: [
      '「幅を $W$ 以下」と「誤差を $E$ 以下」は2倍違います！幅 $= 2 \\times 1.96\\frac{\\sigma}{\\sqrt{n}}$ の「$2\\times$」を絶対に落とさないようにしましょう。',
    ],
    rubric: [
      { id: 'r1', description: '信頼区間の幅が $2 \\times 1.96 \\frac{\\sigma}{\\sqrt{n}}$ であることを正しく立式した', points: 14 },
      { id: 'r2', description: '$\\sqrt{n} \\geqq ' + sqrtNReq + '$ を導いた', points: 11 },
      { id: 'r3', description: '2乗して最小値 $n = ' + nReq + '$ を正確に求めた', points: 10 },
    ],
  };

  // Q3: 母比率の信頼度95%の信頼区間
  const configs3 = [
    { n: 400, k: 80, r: 0.2, se: 0.02 },   // 0.2 +- 0.0392 -> [0.1608, 0.2392]
    { n: 100, k: 50, r: 0.5, se: 0.05 },   // 0.5 +- 0.098  -> [0.402, 0.598]
    { n: 900, k: 90, r: 0.1, se: 0.01 },   // 0.1 +- 0.0196 -> [0.0804, 0.1196]
    { n: 400, k: 320, r: 0.8, se: 0.02 },  // 0.8 +- 0.0392 -> [0.7608, 0.8392]
  ];
  const c3 = configs3[(roundIndex + rng.int(0, 1)) % configs3.length];
  const margin3 = Number((1.96 * c3.se).toFixed(4));
  const lo3 = Number((c3.r - margin3).toFixed(4));
  const hi3 = Number((c3.r + margin3).toFixed(4));

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 3,
    title: '母比率の信頼度 95% の信頼区間',
    difficulty: '標準',
    points: 30,
    statement: `ある市で無作為に選んだ $${c3.n}$ 人にアンケート調査を行ったところ，新政策に賛成した人は $${c3.k}$ 人であった。市民全体の賛成率（母比率）$p$ に対する信頼度 $95\\%$ の信頼区間を，小数第4位まで求めよ。`,
    finalAnswer: `$${fmtDec(lo3)} \\leqq p \\leqq ${fmtDec(hi3)}$`,
    strategy:
      '母比率 $p$ は未知ですが，$n$ が大きいため標準偏差の式中の $p$ を標本比率 $R = \\frac{' + c3.k + '}{' + c3.n + '} = ' + c3.r + '$ で代用し，$R \\pm 1.96\\sqrt{\\frac{R(1-R)}{n}}$ で信頼区間を求めます。',
    solutionSteps: [
      {
        heading: 'ステップ1：標本比率 $R$ と標準誤差 $\\sqrt{\\frac{R(1-R)}{n}}$ を求める',
        body: `$$R = \\frac{${c3.k}}{${c3.n}} = ${c3.r}, \\qquad 1 - R = ${(1 - c3.r).toFixed(1)}$$\n$$\\sqrt{\\frac{R(1-R)}{n}} = \\sqrt{\\frac{${c3.r} \\times ${(1 - c3.r).toFixed(1)}}{${c3.n}}} = ${c3.se}$$`,
      },
      {
        heading: 'ステップ2：信頼区間を計算する',
        body: `誤差限界は $1.96 \\times ${c3.se} = ${fmtDec(margin3)}$。\nよって信頼度 $95\\%$ の信頼区間は，\n$$${c3.r} - ${fmtDec(margin3)} \\leqq p \\leqq ${c3.r} + ${fmtDec(margin3)}$$\n$$${fmtDec(lo3)} \\leqq p \\leqq ${fmtDec(hi3)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '小数点の位置のミスが非常に多い問題です。$R(1-R)/n$ の0の個数を丁寧に数え，ルートをとった後にもう一度2乗して検算しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '標本比率 $R = ' + c3.r + '$ と $\\sqrt{\\frac{R(1-R)}{n}} = ' + c3.se + '$ を正しく求めた', points: 12 },
      { id: 'r2', description: '誤差限界 $1.96 \\times ' + c3.se + ' = ' + fmtDec(margin3) + '$ を正確に計算した', points: 9 },
      { id: 'r3', description: '信頼区間 $' + fmtDec(lo3) + ' \\leqq p \\leqq ' + fmtDec(hi3) + '$ を正しく答えた', points: 9 },
    ],
  };

  return [q1, q2, q3];
}

/* =========================================================================
 * mathB-sec12: 仮説検定 (3問: 35 + 35 + 30 = 100点)
 * ========================================================================= */
function genMathBSec12(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'mathB-sec12';
  const unitLabel = '12. 仮説検定';

  // Q1: 母比率の両側検定（有意水準 5% -> |Z| >= 1.96）
  const configs1 = [
    { n: 100, p0: 0.5, m: 50, sd: 5, obs: 62, z: 2.4, reject: true },
    { n: 100, p0: 0.5, m: 50, sd: 5, obs: 58, z: 1.6, reject: false },
    { n: 400, p0: 0.2, m: 80, sd: 8, obs: 98, z: 2.25, reject: true },
  ];
  const c1 = configs1[(roundIndex + rng.int(0, 1)) % configs1.length];

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 1,
    title: '母比率の仮説検定（両側検定・有意水準 5%）',
    difficulty: '基礎',
    points: 35,
    statement: `ある硬貨（またはくじ）について，表（または当たり）が出る確率は $p = ${c1.p0}$ であると主張されている。これを検証するために $${c1.n}$ 回試行したところ，$${c1.obs}$ 回出た。確率は $${c1.p0}$ ではないと判断してよいか。有意水準 $5\\%$ で両側検定を行え。`,
    supplementNote: `【参考】有意水準 $5\\%$ の両側検定における棄却域の境界値は $Z = \\pm 1.96$ である。`,
    finalAnswer: c1.reject
      ? `$Z = ${c1.z}$ は棄却域（$|Z| \\geqq 1.96$）に入るため帰無仮説を棄却する。確率は $${c1.p0}$ ではないと判断してよい。`
      : `$Z = ${c1.z}$ は棄却域（$|Z| \\geqq 1.96$）に入らないため帰無仮説は棄却できない。確率は $${c1.p0}$ ではないと判断することはできない。`,
    strategy:
      '仮説検定は次の4ステップで記述すると満点がとれます：①帰無仮説 $H_0$ と対立仮説 $H_1$ の設定 → ② $H_0$ のもとでの分布と検定統計量 $Z$ の計算 → ③棄却域との比較 → ④結論の明記。',
    solutionSteps: [
      {
        heading: 'ステップ1：仮説の設定',
        body: `- 帰無仮説 $H_0$：確率は $p = ${c1.p0}$ である\n- 対立仮説 $H_1$：確率は $p \\neq ${c1.p0}$ である（両側検定）`,
      },
      {
        heading: 'ステップ2：検定統計量 $Z$ を計算する',
        body: `$H_0$ が正しいと仮定すると，回数 $X$ は二項分布 $B(${c1.n},\\ ${c1.p0})$ に従う。\n平均 $m = ${c1.n} \\times ${c1.p0} = ${c1.m}$，標準偏差 $\\sigma = \\sqrt{${c1.n} \\times ${c1.p0} \\times ${(1 - c1.p0).toFixed(1)}} = ${c1.sd}$。\n$n$ が大きいので $X$ は近似的に正規分布 $N(${c1.m},\\ ${c1.sd}^2)$ に従う。\n観測値 $X = ${c1.obs}$ を標準化すると，\n$$Z = \\frac{${c1.obs} - ${c1.m}}{${c1.sd}} = ${c1.z}$$`,
      },
      {
        heading: 'ステップ3：棄却域と比較して結論を述べる',
        body: `有意水準 $5\\%$ の両側検定なので，棄却域は $|Z| \\geqq 1.96$（すなわち $Z \\leqq -1.96$ または $Z \\geqq 1.96$）。\n` +
          (c1.reject
            ? `観測値 $Z = ${c1.z} \\geqq 1.96$ は棄却域に入る。よって帰無仮説 $H_0$ を棄却し，**確率は $${c1.p0}$ ではないと判断してよい**。`
            : `観測値 $|Z| = ${c1.z} < 1.96$ は棄却域に入らない。よって帰無仮説 $H_0$ は棄却できず，**確率は $${c1.p0}$ ではないと判断することはできない**。`),
      },
    ],
    tipsAndPitfalls: [
      '帰無仮説が棄却できなかったときに「確率は $' + c1.p0 + '$ であると証明された」と書くのは誤りです。「$' + c1.p0 + '$ ではないとは判断できない（棄却できない）」と書くのが統計学の正しい表現です。',
    ],
    rubric: [
      { id: 'r1', description: '帰無仮説 $H_0: p=' + c1.p0 + '$ と対立仮説 $H_1: p\\neq ' + c1.p0 + '$ を明記した', points: 8 },
      { id: 'r2', description: '平均 $' + c1.m + '$・標準偏差 $' + c1.sd + '$ を求め，$Z = ' + c1.z + '$ を正確に計算した', points: 14 },
      { id: 'r3', description: '両側検定の棄却域 $|Z| \\geqq 1.96$ と比較し，正しい結論を記述した', points: 13 },
    ],
    interactiveVisual: {
      type: 'normal_dist',
      title: '両側検定の棄却域（有意水準 5%）と観測値',
      mean: '0',
      sd: '1',
      region: 'tails',
      lower: '-1.96',
      upper: '1.96',
      xLabel: 'Z',
      marker: { x: `${c1.z}`, label: `観測値 Z=${c1.z}` },
    },
  };

  // Q2: 母比率の片側検定（有意水準 5% -> Z >= 1.64）
  const configs2 = [
    { n: 400, p0: 0.2, m: 80, sd: 8, obs: 96, z: 2.0, reject: true },
    { n: 100, p0: 0.5, m: 50, sd: 5, obs: 59, z: 1.8, reject: true },
    { n: 900, p0: 0.1, m: 90, sd: 9, obs: 102, z: 1.33, reject: false },
  ];
  const c2 = configs2[(roundIndex + rng.int(0, 1)) % configs2.length];

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 2,
    title: '母比率の仮説検定（片側検定・有意水準 5%）',
    difficulty: '標準',
    points: 35,
    statement: `従来は効果がある割合が $${Math.round(c2.p0 * 100)}\\%$ であった学習法を改良し，$${c2.n}$ 人に試したところ $${c2.obs}$ 人に効果が見られた。改良によって効果のある割合は以前より高くなったと判断してよいか。有意水準 $5\\%$ で片側検定を行え。`,
    supplementNote: `【参考】有意水準 $5\\%$ の上側片側検定の棄却域は $Z \\geqq 1.64$（$p(1.64) = 0.4495,\\ p(1.65) = 0.4505$）である。`,
    finalAnswer: c2.reject
      ? `$Z \\fallingdotseq ${c2.z} \\geqq 1.64$ より帰無仮説を棄却する。割合は以前より高くなったと判断してよい。`
      : `$Z \\fallingdotseq ${c2.z} < 1.64$ より帰無仮説は棄却できない。割合が高くなったとは判断できない。`,
    strategy:
      '「以前より**高くなった**」を調べたいので，対立仮説が $p > ' + c2.p0 + '$ の**片側検定**になります。片側5%の境界値は $1.96$ ではなく **$1.64$** であることに注意しましょう！',
    solutionSteps: [
      {
        heading: 'ステップ1：仮説の設定',
        body: `- 帰無仮説 $H_0$：割合は変わらない（$p = ${c2.p0}$）\n- 対立仮説 $H_1$：割合は高くなった（$p > ${c2.p0}$，上側片側検定）`,
      },
      {
        heading: 'ステップ2：検定統計量 $Z$ を計算する',
        body: `$H_0$ のもとで，効果が見られる人数 $X$ は二項分布 $B(${c2.n},\\ ${c2.p0})$ に従い，平均 $m = ${c2.m}$，標準偏差 $\\sigma = \\sqrt{${c2.n} \\cdot ${c2.p0} \\cdot ${(1 - c2.p0).toFixed(1)}} = ${c2.sd}$。\n観測値 $X = ${c2.obs}$ の標準化は，\n$$Z = \\frac{${c2.obs} - ${c2.m}}{${c2.sd}} ${Number.isInteger(c2.z * 10) ? '=' : '\\fallingdotseq'} ${c2.z}$$`,
      },
      {
        heading: 'ステップ3：片側棄却域と比較して結論を述べる',
        body: `有意水準 $5\\%$ の上側片側検定の棄却域は $Z \\geqq 1.64$。\n` +
          (c2.reject
            ? `$Z = ${c2.z} \\geqq 1.64$ は棄却域に入るため帰無仮説 $H_0$ を棄却し，**割合は以前より高くなったと判断してよい**。`
            : `$Z \\fallingdotseq ${c2.z} < 1.64$ は棄却域に入らないため帰無仮説 $H_0$ を棄却できず，**割合が高くなったと判断することはできない**。`),
      },
    ],
    tipsAndPitfalls: [
      '両側5%（$1.96$）と片側5%（$1.64$）の取り違えは仮説検定で最も多い減点ポイントです。問題文の「異なると言えるか（両側）」vs「高くなった／低くなったと言えるか（片側）」を必ずチェックしましょう。',
    ],
    rubric: [
      { id: 'r1', description: '片側検定であることを判断し，帰無仮説・対立仮説を正しく設定した', points: 9 },
      { id: 'r2', description: '検定統計量 $Z \\fallingdotseq ' + c2.z + '$ を正確に計算した', points: 13 },
      { id: 'r3', description: '片側5%の境界値 $1.64$ と比較して正しい結論を述べた', points: 13 },
    ],
  };

  // Q3: 母平均の仮説検定（両側5%）
  const configs3 = [
    { m0: 500, sd: 12, n: 36, se: 2, xbar: 495, z: -2.5, reject: true },
    { m0: 100, sd: 10, n: 25, se: 2, xbar: 103, z: 1.5, reject: false },
    { m0: 250, sd: 15, n: 25, se: 3, xbar: 257.5, z: 2.5, reject: true },
  ];
  const c3 = configs3[(roundIndex + rng.int(0, 1)) % configs3.length];

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'mathB',
    unitLabel,
    questionNumber: 3,
    title: '母平均の仮説検定（有意水準 5%）',
    difficulty: '標準',
    points: 30,
    statement: `ある工場で生産される飲料の内容量は，標準偏差 $${c3.sd}\\text{ mL}$ の正規分布に従い，平均は $${c3.m0}\\text{ mL}$ と表示されている。無作為に $${c3.n}$ 本を抽出して測定したところ，標本平均が $${c3.xbar}\\text{ mL}$ であった。内容量の平均は $${c3.m0}\\text{ mL}$ と異なると判断してよいか。有意水準 $5\\%$ で検定せよ。`,
    supplementNote: `【参考】有意水準 $5\\%$ の両側検定の棄却域は $|Z| \\geqq 1.96$ である。`,
    finalAnswer: c3.reject
      ? `$Z = ${c3.z}$ より $|Z| = ${Math.abs(c3.z)} \\geqq 1.96$。帰無仮説を棄却し，平均は $${c3.m0}\\text{ mL}$ と異なると判断してよい。`
      : `$Z = ${c3.z}$ より $|Z| = ${Math.abs(c3.z)} < 1.96$。帰無仮説は棄却できず，平均が $${c3.m0}\\text{ mL}$ と異なるとは判断できない。`,
    strategy:
      '母平均の検定では，標本平均 $\\overline{X}$ の標準偏差 $\\frac{\\sigma}{\\sqrt{n}} = ' + c3.se + '$ を用いて $Z = \\frac{\\overline{X} - m_0}{\\sigma / \\sqrt{n}}$ を計算します。',
    solutionSteps: [
      {
        heading: 'ステップ1：仮説を設定する',
        body: `- 帰無仮説 $H_0$：母平均 $m = ${c3.m0}$\n- 対立仮説 $H_1$：母平均 $m \\neq ${c3.m0}$（両側検定）`,
      },
      {
        heading: 'ステップ2：標本平均を標準化して $Z$ を求める',
        body: `$H_0$ のもとで $\\overline{X}$ は正規分布 $N\\left(${c3.m0},\\ \\frac{${c3.sd}^2}{${c3.n}}\\right) = N(${c3.m0},\\ ${c3.se}^2)$ に従う。\n$$Z = \\frac{\\overline{x} - m_0}{\\sigma / \\sqrt{n}} = \\frac{${c3.xbar} - ${c3.m0}}{${c3.sd} / \\sqrt{${c3.n}}} = \\frac{${c3.xbar - c3.m0}}{${c3.se}} = ${c3.z}$$`,
      },
      {
        heading: 'ステップ3：棄却域と比較して結論を述べる',
        body: c3.reject
          ? `$|Z| = ${Math.abs(c3.z)} \\geqq 1.96$ なので棄却域に入る。よって帰無仮説 $H_0$ を棄却し，**内容量の平均は $${c3.m0}\\text{ mL}$ と異なると判断してよい**。`
          : `$|Z| = ${Math.abs(c3.z)} < 1.96$ なので棄却域に入らない。よって帰無仮説 $H_0$ は棄却できず，**平均が $${c3.m0}\\text{ mL}$ と異なるとは判断できない**。`,
      },
    ],
    tipsAndPitfalls: [
      '分母に $\\sqrt{n} = \\sqrt{' + c3.n + '}$ を掛け忘れないように注意しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '帰無仮説 $H_0: m=' + c3.m0 + '$ と対立仮説 $H_1: m\\neq ' + c3.m0 + '$ を正しく設定した', points: 8 },
      { id: 'r2', description: '標準誤差 $' + c3.se + '$ を用いて $Z = ' + c3.z + '$ を正確に計算した', points: 12 },
      { id: 'r3', description: '棄却域 $|Z| \\geqq 1.96$ との比較と結論を正しく記述した', points: 10 },
    ],
  };

  return [q1, q2, q3];
}

export const MATHB_GENERATORS: Record<string, UnitGenFn> = {
  'mathB-sec08': genMathBSec08,
  'mathB-sec09': genMathBSec09,
  'mathB-sec10': genMathBSec10,
  'mathB-sec11': genMathBSec11,
  'mathB-sec12': genMathBSec12,
};
