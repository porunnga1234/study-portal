import type { MockTestQuestion } from '../../types/mockTest';
import type { Rng } from '../../lib/mathFormat';
import {
  fAdd,
  fMul,
  frac,
  fToLatex,
  linearFactor,
  polyExpr,
  polyLatex,
} from '../../lib/mathFormat';

type UnitGenFn = (rng: Rng, roundIndex: number) => MockTestQuestion[];

function evalCubic(a3: number, a2: number, a1: number, a0: number, x: number): number {
  return a3 * x ** 3 + a2 * x ** 2 + a1 * x + a0;
}

/* =========================================================================
 * math2-sec36: 関数の増減と極大・極小 (4問 × 25点 = 100点)
 * ========================================================================= */
function genMath2Sec36(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'math2-sec36';
  const unitLabel = '36. 関数の増減と極大・極小';

  // Q1: 3次関数の増減と極値
  // Choose roots alpha < beta of f'(x) = 3(x-alpha)(x-beta) or -3(x-alpha)(x-beta)
  const sign1 = roundIndex === 2 ? -1 : 1;
  const pairs1: [number, number][] = [
    [-2, 2],
    [-1, 3],
    [-3, 1],
    [0, 2],
    [-2, 0],
    [1, 3],
  ];
  const [alpha1, beta1] = pairs1[(roundIndex + rng.int(0, pairs1.length - 1)) % pairs1.length];
  // f'(x) = sign1 * 3(x - alpha1)(x - beta1) = sign1 * (3x^2 - 3(a+b)x + 3ab)
  // Actually let f(x) = sign1 * (2x^3 - 3(a+b)x^2 + 6ab x) + c so coefficients are always integers!
  const c1 = rng.pick([-4, -2, 1, 3, 5]);
  const a3_1 = sign1 * 2;
  const a2_1 = sign1 * -3 * (alpha1 + beta1);
  const a1_1 = sign1 * 6 * alpha1 * beta1;
  const a0_1 = c1;
  const fStr1 = polyLatex([a3_1, a2_1, a1_1, a0_1]);
  const dfStr1 = polyLatex([3 * a3_1, 2 * a2_1, a1_1]);
  const yAlpha1 = evalCubic(a3_1, a2_1, a1_1, a0_1, alpha1);
  const yBeta1 = evalCubic(a3_1, a2_1, a1_1, a0_1, beta1);
  const maxX1 = sign1 > 0 ? alpha1 : beta1;
  const maxY1 = sign1 > 0 ? yAlpha1 : yBeta1;
  const minX1 = sign1 > 0 ? beta1 : alpha1;
  const minY1 = sign1 > 0 ? yBeta1 : yAlpha1;
  const yMinPlot = Math.min(yAlpha1, yBeta1) - 8;
  const yMaxPlot = Math.max(yAlpha1, yBeta1) + 8;

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 1,
    title: '3次関数の増減と極値',
    difficulty: '基礎',
    points: 25,
    statement: `関数 $f(x) = ${fStr1}$ の増減を調べ，極値があればその値と，極値をとるときの $x$ の値を求めよ。`,
    finalAnswer: `$x = ${maxX1}$ で極大値 $${maxY1}$，$x = ${minX1}$ で極小値 $${minY1}$`,
    strategy:
      'まずは導関数 $f\'(x)$ を求めて因数分解し，$f\'(x) = 0$ となる $x$ の値を特定します。その後，最高次の係数の符号に注意して増減表を書き，極大・極小を判定します。',
    solutionSteps: [
      {
        heading: 'ステップ1：導関数を求めて因数分解する',
        body: `$f(x) = ${fStr1}$ を $x$ で微分すると，\n$$f'(x) = ${dfStr1} = ${sign1 > 0 ? '6' : '-6'}${linearFactor(alpha1)}${linearFactor(beta1)}$$\nしたがって，$f'(x) = 0$ となるのは $x = ${alpha1},\\ ${beta1}$ のときである。`,
      },
      {
        heading: 'ステップ2：符号の変化と増減表を確認する',
        body: `導関数 $f'(x)$ のグラフは${sign1 > 0 ? '下に凸' : '上に凸'}の放物線なので，符号は次のように変化する。\n- $x < ${alpha1}$ のとき $f'(x) ${sign1 > 0 ? '> 0$（増加）' : '< 0$（減少）'}\n- $${alpha1} < x < ${beta1}$ のとき $f'(x) ${sign1 > 0 ? '< 0$（減少）' : '> 0$（増加）'}\n- $x > ${beta1}$ のとき $f'(x) ${sign1 > 0 ? '> 0$（増加）' : '< 0$（減少）'}\n\n増減表より，$x = ${maxX1}$ で極大，$x = ${minX1}$ で極小となる。`,
      },
      {
        heading: 'ステップ3：極値を正確に計算する',
        body: `それぞれの $x$ の値を元の式 $f(x)$ に代入する。\n$$f(${alpha1}) = ${yAlpha1}, \\qquad f(${beta1}) = ${yBeta1}$$\nよって，$x = ${maxX1}$ で**極大値 $${maxY1}$**，$x = ${minX1}$ で**極小値 $${minY1}$** をとる。`,
      },
    ],
    tipsAndPitfalls: [
      '$f\'(x)$ の最高次係数が負のときは，増減が「減少→増加→減少」の順になり，小さい $x$ で極小・大きい $x$ で極大になります。',
      '極値を計算するときに誤って $f\'(x)$ に代入しないよう注意しましょう（元の $f(x)$ に代入します）。',
    ],
    rubric: [
      { id: 'r1', description: '導関数 $f\'(x)$ を正しく計算し，$f\'(x)=0$ の解 $x = ' + alpha1 + ', ' + beta1 + '$ を求めた', points: 8 },
      { id: 'r2', description: '増減表（または符号変化の議論）を正しく示し，極大・極小の位置を特定した', points: 8 },
      { id: 'r3', description: '極大値・極小値を正確に計算し，$x$ の値とセットで解答した', points: 9 },
    ],
    interactiveVisual: {
      type: 'function_graph',
      title: '3次関数のグラフと極値の位置',
      description: '極大点・極小点で接線の傾きが $0$（水平）になることを確認しましょう。',
      xRange: [alpha1 - 2.5, beta1 + 2.5],
      yRange: [yMinPlot, yMaxPlot],
      curves: [
        { expr: polyExpr([a3_1, a2_1, a1_1, a0_1]), label: 'y = f(x)', color: 'primary' },
      ],
      points: [
        { x: `${maxX1}`, y: `${maxY1}`, label: `極大(${maxX1},${maxY1})`, color: 'danger' },
        { x: `${minX1}`, y: `${minY1}`, label: `極小(${minX1},${minY1})`, color: 'success' },
      ],
    },
  };

  // Q2: 極値の条件から3次関数の係数決定
  // f(x) = x^3 + ax^2 + bx + c has extrema at x = p and x = q, with f(p) = yP
  const pairs2: [number, number][] = [
    [-1, 3],
    [1, 3],
    [-2, 2],
    [-3, 1],
    [0, 2],
  ];
  const [p2, q2] = pairs2[(roundIndex * 2 + rng.int(0, 2)) % pairs2.length];
  // Use f(x) = 2x^3 + a x^2 + b x + c so a = -3(p+q), b = 6pq are always integers!
  const aVal2 = -3 * (p2 + q2);
  const bVal2 = 6 * p2 * q2;
  const cVal2 = rng.pick([-3, -1, 2, 4, 6]);
  const fP2 = evalCubic(2, aVal2, bVal2, cVal2, p2);
  const fQ2 = evalCubic(2, aVal2, bVal2, cVal2, q2);

  const q2Item: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 2,
    title: '極値の条件から3次関数の係数を決定する',
    difficulty: '標準',
    points: 25,
    statement: `関数 $f(x) = 2x^3 + ax^2 + bx + c$ が $x = ${p2}$ で極大値 $${fP2}$ をとり，$x = ${q2}$ で極小値をとるとき，定数 $a,\\ b,\\ c$ の値と，極小値を求めよ。`,
    finalAnswer: `$a = ${aVal2},\\ b = ${bVal2},\\ c = ${cVal2}$，極小値は $${fQ2}$`,
    strategy:
      '「$x=\\alpha$ で極値をとる $\\implies f\'(\\alpha)=0$」を用いて連立方程式を立てます。ただしこれは**必要条件**にすぎないため，$a, b, c$ を求めた後に必ず増減表で「確かに $x=' + p2 + '$ で極大，$x=' + q2 + '$ で極小になること（十分性）」を確認するのが減点されないコツです。',
    solutionSteps: [
      {
        heading: 'ステップ1：導関数と必要条件の立式',
        body: `$f'(x) = 6x^2 + 2ax + b$ である。\n$x = ${p2},\\ ${q2}$ で極値をとるので，$f'(${p2}) = 0$ かつ $f'(${q2}) = 0$ が成り立つ。\nまた，$f(${p2}) = ${fP2}$ である。\n\nよって，次の連立方程式を得る。\n$$\\begin{cases} ${6 * p2 * p2} + ${2 * p2}a + b = 0 & \\cdots (1) \\\\ ${6 * q2 * q2} + ${2 * q2}a + b = 0 & \\cdots (2) \\\\ ${2 * p2 ** 3} + ${p2 * p2}a + ${p2}b + c = ${fP2} & \\cdots (3) \\end{cases}$$`,
      },
      {
        heading: 'ステップ2：連立方程式を解く',
        body: `$(2) - (1)$ より，$6(${q2}^2 - ${p2}^2) + 2(${q2} - ${p2})a = 0$。\n$${q2} - ${p2} = ${q2 - p2} \\neq 0$ で割ると，$6(${q2 + p2}) + 2a = 0$ となるので，\n$$a = ${aVal2}$$\nこれを $(1)$ に代入して $b = ${bVal2}$。\nさらに $(3)$ に $a = ${aVal2},\\ b = ${bVal2}$ を代入して，\n$$c = ${fP2} - (${2 * p2 ** 3} + ${p2 * p2 * aVal2} + ${p2 * bVal2}) = ${cVal2}$$`,
      },
      {
        heading: 'ステップ3：十分性の確認と極小値の計算',
        body: `このとき $f'(x) = 6x^2 ${aVal2 * 2 >= 0 ? '+' : '-'} ${Math.abs(aVal2 * 2)}x ${bVal2 >= 0 ? '+' : '-'} ${Math.abs(bVal2)} = 6${linearFactor(p2)}${linearFactor(q2)}$。\n$x = ${p2}$ の前後で $f'(x)$ の符号は $+$ から $-$ に変わるので確かに極大値をとり，$x = ${q2}$ の前後で $-$ から $+$ に変わるので極小値をとる。\n極小値は\n$$f(${q2}) = ${polyLatex([2, aVal2, bVal2, cVal2]).replace(/x/g, `(${q2})`)} = ${fQ2}$$`,
      },
    ],
    tipsAndPitfalls: [
      '「$f\'(\\alpha)=0$ だから極値」は偽です（例：$y=x^3$ は $f\'(0)=0$ でも極値をとらない）。記述答案では必ず**十分性の確認**を一言書きましょう。',
      '$f\'(x) = 6(x-' + p2 + ')(x-' + q2 + ')$ を展開して係数比較すると検算が一瞬でできます！',
    ],
    rubric: [
      { id: 'r1', description: '$f\'(' + p2 + ')=0,\\ f\'(' + q2 + ')=0,\\ f(' + p2 + ')=' + fP2 + '$ の3条件を立式した', points: 7 },
      { id: 'r2', description: '連立方程式を正しく解き，$a=' + aVal2 + ',\\ b=' + bVal2 + ',\\ c=' + cVal2 + '$ を求めた', points: 8 },
      { id: 'r3', description: '符号変化により極大・極小となること（十分性）を確認した', points: 5 },
      { id: 'r4', description: '極小値 $f(' + q2 + ')=' + fQ2 + '$ を正しく求めた', points: 5 },
    ],
  };

  // Q3: 3次関数が極値をもつ／もたない条件
  const wantHasExtrema = roundIndex % 2 === 1;
  // f(x) = x^3 + a x^2 + k a x + c -> f'(x) = 3x^2 + 2ax + ka, D/4 = a^2 - 3ka = a(a - 3k)
  const k3 = rng.pick([1, 2, 3, 4]);
  const c3 = rng.pick([-5, -2, 1, 4]);
  const bound3 = 3 * k3;

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 3,
    title: wantHasExtrema ? '3次関数が極値をもつための条件' : '3次関数が極値をもたないための条件',
    difficulty: '標準',
    points: 25,
    statement: `関数 $f(x) = x^3 + ax^2 + ${k3}ax ${c3 >= 0 ? '+' : '-'} ${Math.abs(c3)}$ が極値を${wantHasExtrema ? 'もつ' : 'もたない'}ような定数 $a$ の値の範囲を求めよ。`,
    finalAnswer: wantHasExtrema
      ? `$a < 0,\\ ${bound3} < a$`
      : `$0 \\leqq a \\leqq ${bound3}$`,
    strategy:
      '3次関数 $f(x)$ の導関数 $f\'(x)$ は2次関数です。$f(x)$ が極値をもつ $\\iff$ 2次方程式 $f\'(x)=0$ が**異なる2つの実数解**をもつ（$D > 0$）。極値をもたない $\\iff$ $D \\leqq 0$（重解または実数解なし）に帰着します。',
    solutionSteps: [
      {
        heading: 'ステップ1：導関数と判別式の立式',
        body: `微分すると $f'(x) = 3x^2 + 2ax + ${k3}a$。\n2次方程式 $f'(x) = 0$ の判別式を $D$ とすると，\n$$\\frac{D}{4} = a^2 - 3 \\cdot ${k3}a = a^2 - ${bound3}a = a(a - ${bound3})$$`,
      },
      {
        heading: 'ステップ2：条件に合わせて不等式を解く',
        body: wantHasExtrema
          ? `3次関数 $f(x)$ が極値をもつための必要十分条件は，$f'(x)=0$ が異なる2つの実数解をもつこと，すなわち $D > 0$ である。\n$$a(a - ${bound3}) > 0$$\nこれを解いて，$a < 0,\\ ${bound3} < a$。`
          : `3次関数 $f(x)$ が極値をもたないための必要十分条件は，$f'(x)$ の符号が変化しないこと，すなわち $f'(x) = 0$ の判別式が $D \\leqq 0$ となることである。\n$$a(a - ${bound3}) \\leqq 0$$\nこれを解いて，$0 \\leqq a \\leqq ${bound3}$。`,
      },
    ],
    tipsAndPitfalls: [
      '等号（$D=0$）をどちらに含めるかが最大の落とし穴です。$D=0$ のとき $f\'(x)=3(x-\\alpha)^2 \\geqq 0$ となり符号が変わらないため，**極値をもたない側**に等号が入ります。',
    ],
    rubric: [
      { id: 'r1', description: '導関数 $f\'(x) = 3x^2 + 2ax + ' + k3 + 'a$ を正しく求めた', points: 7 },
      { id: 'r2', description: '極値の有無と判別式 $D$ の符号条件（等号の有無を含む）を正しく対応させた', points: 9 },
      { id: 'r3', description: '2次不等式を正しく解き，最終範囲を正確に求めた', points: 9 },
    ],
  };

  // Q4: 4次関数の極値
  // f(x) = x^4 - 2*m^2*x^2 + d -> f'(x) = 4x(x-m)(x+m)
  const m4 = rng.pick([1, 2, 3]);
  const d4 = rng.pick([-2, 0, 3, 5]);
  const fStr4 = polyLatex([1, 0, -2 * m4 * m4, 0, d4]);
  const minVal4 = -(m4 ** 4) + d4;

  const q4: MockTestQuestion = {
    id: `${unitId}-q4-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 4,
    title: '4次関数の増減と極値',
    difficulty: '応用',
    points: 25,
    statement: `関数 $f(x) = ${fStr4}$ の増減を調べ，極値を求めよ。`,
    finalAnswer: `$x = 0$ で極大値 $${d4}$，$x = \\pm ${m4}$ で極小値 $${minVal4}$`,
    strategy:
      '4次関数は微分すると3次関数になります。共通因数でくくって因数分解し，3つの解の前後で $f\'(x)$ の符号がどう入れ替わるかを増減表で整理しましょう。',
    solutionSteps: [
      {
        heading: 'ステップ1：導関数を求めて因数分解する',
        body: `$$f'(x) = 4x^3 - ${4 * m4 * m4}x = 4x(x^2 - ${m4 * m4}) = 4x(x + ${m4})(x - ${m4})$$\nよって，$f'(x) = 0$ の解は $x = -${m4},\\ 0,\\ ${m4}$ である。`,
      },
      {
        heading: 'ステップ2：各区間での符号を判定する',
        body: `- $x < -${m4}$ のとき：$f'(x) < 0$（減少）\n- $-${m4} < x < 0$ のとき：$f'(x) > 0$（増加）\n- $0 < x < ${m4}$ のとき：$f'(x) < 0$（減少）\n- $x > ${m4}$ のとき：$f'(x) > 0$（増加）\n\nしたがって，W字型のグラフになり，$x = 0$ で極大，$x = \\pm ${m4}$ で極小をとる。`,
      },
      {
        heading: 'ステップ3：極値を計算する',
        body: `$$f(0) = ${d4}$$\n$$f(\\pm ${m4}) = (${m4})^4 - ${2 * m4 * m4} \\cdot (${m4})^2 ${d4 >= 0 ? '+' : '-'} ${Math.abs(d4)} = ${m4 ** 4} - ${2 * m4 ** 4} ${d4 >= 0 ? '+' : '-'} ${Math.abs(d4)} = ${minVal4}$$`,
      },
    ],
    tipsAndPitfalls: [
      '偶関数（$x^4$ と $x^2$ と定数のみ）なので $y$ 軸対称になり，$f(-' + m4 + ') = f(' + m4 + ')$ と検算できます。',
    ],
    rubric: [
      { id: 'r1', description: '$f\'(x) = 4x(x+' + m4 + ')(x-' + m4 + ')$ と正しく因数分解した', points: 8 },
      { id: 'r2', description: '4つの区間の符号変化（$-$→$+$→$-$→$+$）を正しく求めた', points: 9 },
      { id: 'r3', description: '極大値と2箇所の極小値を正確に計算した', points: 8 },
    ],
  };

  return [q1, q2Item, q3, q4];
}

/* =========================================================================
 * math2-sec37: 最大値・最小値, 方程式・不等式 (4問 × 25点 = 100点)
 * ========================================================================= */
function genMath2Sec37(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'math2-sec37';
  const unitLabel = '37. 最大値・最小値, 方程式・不等式';

  // Q1: 閉区間での3次関数の最大・最小
  const configs1 = [
    { a: -1, b: 1, lo: -2, hi: 2, c: 2 },
    { a: 0, b: 2, lo: -1, hi: 3, c: 1 },
    { a: -2, b: 0, lo: -3, hi: 1, c: 3 },
    { a: 1, b: 3, lo: 0, hi: 4, c: -2 },
  ];
  const cfg1 = configs1[(roundIndex + rng.int(0, 1)) % configs1.length];
  // f(x) = 2x^3 - 3(a+b)x^2 + 6ab x + c
  const a3 = 2, a2 = -3 * (cfg1.a + cfg1.b), a1 = 6 * cfg1.a * cfg1.b, a0 = cfg1.c;
  const fStr1 = polyLatex([a3, a2, a1, a0]);
  const dfStr1 = polyLatex([6, 2 * a2, a1]);
  const candXs = Array.from(new Set([cfg1.lo, cfg1.a, cfg1.b, cfg1.hi])).sort((u, v) => u - v);
  const vals = candXs.map((x) => ({ x, y: evalCubic(a3, a2, a1, a0, x) }));
  const maxY = Math.max(...vals.map((v) => v.y));
  const minY = Math.min(...vals.map((v) => v.y));
  const maxXs = vals.filter((v) => v.y === maxY).map((v) => v.x);
  const minXs = vals.filter((v) => v.y === minY).map((v) => v.x);

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 1,
    title: '閉区間における3次関数の最大値・最小値',
    difficulty: '基礎',
    points: 25,
    statement: `関数 $f(x) = ${fStr1}$ の区間 $${cfg1.lo} \\leqq x \\leqq ${cfg1.hi}$ における最大値と最小値，およびそのときの $x$ の値を求めよ。`,
    finalAnswer: `最大値 $${maxY}$ ($x = ${maxXs.join(',\\ ')}$)，最小値 $${minY}$ ($x = ${minXs.join(',\\ ')}$)`,
    strategy:
      '閉区間での最大・最小は「区間内の極値」と「両端点の値」をすべて比較して決まります。極値だけで判断せず，必ず $f(' + cfg1.lo + ')$ と $f(' + cfg1.hi + ')$ も計算しましょう。',
    solutionSteps: [
      {
        heading: 'ステップ1：導関数から区間内の極値候補を求める',
        body: `$$f'(x) = ${dfStr1} = 6${linearFactor(cfg1.a)}${linearFactor(cfg1.b)}$$\n$f'(x) = 0$ の解は $x = ${cfg1.a},\\ ${cfg1.b}$ であり，いずれも区間 $[${cfg1.lo},\\ ${cfg1.hi}]$ に含まれる。`,
      },
      {
        heading: 'ステップ2：極値と両端点の値をすべて計算する',
        body: vals.map((v) => `- $f(${v.x}) = ${v.y}$`).join('\n'),
      },
      {
        heading: 'ステップ3：大小比較して最大・最小を決定する',
        body: `増減表と上の値より，\n- 最大値は **$x = ${maxXs.join(',\\ ')}$ のとき $${maxY}$**\n- 最小値は **$x = ${minXs.join(',\\ ')}$ のとき $${minY}$**`,
      },
    ],
    tipsAndPitfalls: [
      '最大値・最小値をとる $x$ が2箇所（例：極大点と右端点）で一致することもあります。すべての候補値を並べて見落とさないようにしましょう。',
    ],
    rubric: [
      { id: 'r1', description: '導関数を求め，$f\'(x)=0$ の解と増減表を正しく作成した', points: 8 },
      { id: 'r2', description: '区間内の極値と両端点 $f(' + cfg1.lo + '),\\ f(' + cfg1.hi + ')$ をすべて正確に計算した', points: 9 },
      { id: 'r3', description: '最大値・最小値とそれをとる $x$ の値を漏れなく答えた', points: 8 },
    ],
    interactiveVisual: {
      type: 'function_graph',
      title: '閉区間における3次関数の最大・最小',
      xRange: [cfg1.lo - 1, cfg1.hi + 1],
      yRange: [minY - 6, maxY + 6],
      curves: [
        { expr: polyExpr([a3, a2, a1, a0]), label: 'y = f(x)', color: 'primary', domain: [`${cfg1.lo}`, `${cfg1.hi}`] },
      ],
      verticalLines: [
        { x: `${cfg1.lo}`, label: `x=${cfg1.lo}`, color: 'muted' },
        { x: `${cfg1.hi}`, label: `x=${cfg1.hi}`, color: 'muted' },
      ],
      points: [
        { x: `${maxXs[0]}`, y: `${maxY}`, label: `最大(${maxXs[0]},${maxY})`, color: 'danger' },
        { x: `${minXs[0]}`, y: `${minY}`, label: `最小(${minXs[0]},${minY})`, color: 'success' },
      ],
    },
  };

  // Q2: 3次方程式の実数解の個数（定数分離）
  const r2 = rng.pick([1, 2]);
  // f(x) = x^3 - 3 r^2 x -> extrema at -r (max = 2r^3) and r (min = -2r^3)
  const shift2 = rng.pick([-2, 0, 3]);
  const max2 = 2 * r2 ** 3 + shift2;
  const min2 = -2 * r2 ** 3 + shift2;
  const eqLeft = polyLatex([1, 0, -3 * r2 * r2, shift2]);

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 2,
    title: '3次方程式の実数解の個数（定数分離）',
    difficulty: '標準',
    points: 25,
    statement: `$a$ を実数の定数とするとき，3次方程式 $${eqLeft} = a$ の異なる実数解の個数を，$a$ の値によって分類せよ。`,
    finalAnswer: `$a < ${min2},\\ a > ${max2}$ のとき $1$ 個，$a = ${min2},\\ ${max2}$ のとき $2$ 個，$${min2} < a < ${max2}$ のとき $3$ 個`,
    strategy:
      '定数 $a$ がすでに右辺に分離されている形なので，曲線 $y = f(x)$ と水平な直線 $y = a$ の**共有点の個数**に言い換えます。$f(x)$ の極大値と極小値が境界になります。',
    solutionSteps: [
      {
        heading: 'ステップ1：左辺を $f(x)$ とおき微分して極値を求める',
        body: `$f(x) = ${eqLeft}$ とおくと，\n$$f'(x) = 3x^2 - ${3 * r2 * r2} = 3(x + ${r2})(x - ${r2})$$\n$f'(x)=0$ の解は $x = -${r2},\\ ${r2}$。\n増減表より，\n- $x = -${r2}$ で極大値 $f(-${r2}) = ${max2}$\n- $x = ${r2}$ で極小値 $f(${r2}) = ${min2}$`,
      },
      {
        heading: 'ステップ2：直線 $y = a$ との共有点の個数を数える',
        body: `方程式 $f(x) = a$ の異なる実数解の個数は，曲線 $y = f(x)$ と直線 $y = a$ の共有点の個数に等しい。グラフの概形より，\n- $a < ${min2}$ または $a > ${max2}$ のとき：**$1$ 個**\n- $a = ${min2}$ または $a = ${max2}$ のとき：**$2$ 個**（極値で接する）\n- $${min2} < a < ${max2}$ のとき：**$3$ 個**`,
      },
    ],
    tipsAndPitfalls: [
      '「実数解の個数」はグラフの**共有点の個数**であり，重解は「異なる実数解」としては1個と数えます（$a = ' + min2 + ', ' + max2 + '$ のとき2個）。',
    ],
    rubric: [
      { id: 'r1', description: '曲線 $y=f(x)$ と直線 $y=a$ の共有点の個数に帰着する方針を明記した', points: 6 },
      { id: 'r2', description: '極大値 $' + max2 + '$ と極小値 $' + min2 + '$ を正しく求めた', points: 10 },
      { id: 'r3', description: '$a$ の値による場合分け（1個・2個・3個）を等号含めて正確に記述した', points: 9 },
    ],
  };

  // Q3: 微分を用いた不等式の証明
  // Prove x^3 + 3k^2 >= 3k x for x >= 0 -> actually f(x) = x^3 - 3m^2 x + 2m^3 = (x-m)^2(x+2m) >= 0 for x >= 0!
  const m3 = rng.pick([1, 2, 3]);
  const lhs3 = polyLatex([1, 0, 0, 2 * m3 ** 3]);
  const rhs3 = `${3 * m3 * m3}x`;

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 3,
    title: '微分を利用した不等式の証明',
    difficulty: '標準',
    points: 25,
    statement: `$x \\geqq 0$ のとき，不等式 $${lhs3} \\geqq ${rhs3}$ が成り立つことを証明せよ。また，等号が成り立つときの $x$ の値を求めよ。`,
    finalAnswer: `証明略（$x \\geqq 0$ で最小値 $0$）。等号成立は $x = ${m3}$ のとき。`,
    strategy:
      '「$A \\geqq B$ を示せ」の基本は $f(x) = A - B$ とおいて，与えられた範囲（$x \\geqq 0$）での**最小値が $0$ 以上**であることを増減表で示すことです。',
    solutionSteps: [
      {
        heading: 'ステップ1：$f(x) = (\\text{左辺}) - (\\text{右辺})$ とおく',
        body: `$f(x) = x^3 - ${3 * m3 * m3}x + ${2 * m3 ** 3}$ とおくと，\n$$f'(x) = 3x^2 - ${3 * m3 * m3} = 3(x + ${m3})(x - ${m3})$$\n$x \\geqq 0$ において $f'(x) = 0$ となるのは $x = ${m3}$ のみである。`,
      },
      {
        heading: 'ステップ2：$x \\geqq 0$ での増減と最小値を調べる',
        body: `- $0 \\leqq x < ${m3}$ のとき $f'(x) < 0$（減少）\n- $x > ${m3}$ のとき $f'(x) > 0$（増加）\n\nよって，$x \\geqq 0$ において $f(x)$ は $x = ${m3}$ で**最小値**\n$$f(${m3}) = ${m3}^3 - ${3 * m3 * m3} \\cdot ${m3} + ${2 * m3 ** 3} = ${m3 ** 3} - ${3 * m3 ** 3} + ${2 * m3 ** 3} = 0$$\nをとる。`,
      },
      {
        heading: 'ステップ3：結論と等号成立条件',
        body: `最小値が $0$ なので，$x \\geqq 0$ で常に $f(x) \\geqq 0$，すなわち $${lhs3} \\geqq ${rhs3}$ が成り立つ。\nまた，等号が成り立つのは最小値をとるときなので **$x = ${m3}$** である。`,
      },
    ],
    tipsAndPitfalls: [
      '「極小値が $0$」だけでは不十分で，定義域 $x \\geqq 0$ において「**最小値**が $0$」であることを増減表から言い切るのが証明の決め手です。',
    ],
    rubric: [
      { id: 'r1', description: '$f(x) = (\\text{左辺})-(\\text{右辺})$ とおき，$f\'(x)$ を正しく因数分解した', points: 8 },
      { id: 'r2', description: '$x \\geqq 0$ の範囲での増減表を書き，$x=' + m3 + '$ で最小値 $0$ をとることを示した', points: 11 },
      { id: 'r3', description: '不等式の成立と等号成立条件 $x=' + m3 + '$ を明記した', points: 6 },
    ],
  };

  // Q4: 最大・最小の文章題（箱の容積の最大値）
  // 1辺 L の正方形の四隅から1辺 x の正方形を切り取って蓋のない箱を作る
  // L = 6*k -> V(x) = x(L - 2x)^2 = 4x^3 - 4Lx^2 + L^2 x
  // V'(x) = 12x^2 - 8Lx + L^2 = (2x - L)(6x - L) -> max at x = L/6 = k
  const k4 = rng.pick([1, 2, 3, 4]);
  const L4 = 6 * k4;
  const maxV4 = k4 * (L4 - 2 * k4) ** 2;

  const q4: MockTestQuestion = {
    id: `${unitId}-q4-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 4,
    title: '最大・最小の文章題（直方体の容積）',
    difficulty: '応用',
    points: 25,
    statement: `1辺の長さが $${L4}\\text{ cm}$ の正方形の厚紙がある。この厚紙の四隅から1辺の長さが $x\\text{ cm}$ の正方形を切り取り，残りを折り曲げてふたのない直方体の箱を作るとき，箱の容積 $V$ の最大値と，そのときの $x$ の値を求めよ。`,
    finalAnswer: `$x = ${k4}$ のとき最大値 $${maxV4}\\text{ cm}^3$`,
    strategy:
      '文章題で最優先すべきは**変数の定義域（$x$ のとりうる範囲）の確認**です。辺の長さが正になる条件から $0 < x < ' + L4 / 2 + '$ を明記した上で，容積 $V(x)$ を微分します。',
    solutionSteps: [
      {
        heading: 'ステップ1：変数の範囲と容積 $V(x)$ の立式',
        body: `底面は1辺が $${L4} - 2x$ の正方形，高さは $x$ である。\n辺の長さは正なので，$x > 0$ かつ $${L4} - 2x > 0$ より，\n$$0 < x < ${L4 / 2}$$\nこの範囲で容積 $V(x)$ は，\n$$V(x) = x(${L4} - 2x)^2 = 4x^3 - ${4 * L4}x^2 + ${L4 * L4}x$$`,
      },
      {
        heading: 'ステップ2：微分して増減を調べる',
        body: `$$V'(x) = 12x^2 - ${8 * L4}x + ${L4 * L4} = (6x - ${L4})(2x - ${L4}) = 12(x - ${k4})(x - ${L4 / 2})$$\n定義域 $0 < x < ${L4 / 2}$ において $V'(x) = 0$ となるのは $x = ${k4}$ のみ。\n- $0 < x < ${k4}$ で $V'(x) > 0$（増加）\n- $${k4} < x < ${L4 / 2}$ で $V'(x) < 0$（減少）`,
      },
      {
        heading: 'ステップ3：最大値の計算',
        body: `したがって，$x = ${k4}$ で $V(x)$ は最大となり，その値は\n$$V(${k4}) = ${k4} \\times (${L4} - ${2 * k4})^2 = ${k4} \\times ${L4 - 2 * k4}^2 = ${maxV4}$$`,
      },
    ],
    tipsAndPitfalls: [
      '定義域 $0 < x < ' + L4 / 2 + '$ を書かずにいきなり微分すると大幅な減点対象になります。図形・文章題では必ず最初に変数の範囲を確認しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '定義域 $0 < x < ' + L4 / 2 + '$ と容積の式 $V(x) = x(' + L4 + '-2x)^2$ を正しく立てた', points: 8 },
      { id: 'r2', description: '$V\'(x)$ を正しく計算・因数分解し，定義域内の増減表を書いた', points: 9 },
      { id: 'r3', description: '$x = ' + k4 + '$ のとき最大値 $' + maxV4 + '$ を正確に求めた', points: 8 },
    ],
  };

  return [q1, q2, q3, q4];
}

/* =========================================================================
 * math2-sec38: 関連発展問題（微分法） (3問: 30 + 35 + 35 = 100点)
 * ========================================================================= */
function genMath2Sec38(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'math2-sec38';
  const unitLabel = '38. 関連発展問題（微分法）';

  // Q1: 不等式が x >= 0 で常に成り立つ条件
  // x^3 - 3*m*x^2 + a >= 0 for x >= 0 -> f'(x) = 3x(x - 2m), min on x>=0 is at x=2m: 8m^3 - 12m^3 + a = a - 4m^3 >= 0 => a >= 4m^3
  const m1 = rng.pick([1, 2, 3]);
  const minConst = 4 * m1 ** 3;

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 1,
    title: '不等式が常に成り立つための定数の範囲',
    difficulty: '標準',
    points: 30,
    statement: `$x \\geqq 0$ のすべての値に対して，不等式 $x^3 - ${3 * m1}x^2 + a \\geqq 0$ が常に成り立つような定数 $a$ の値の範囲を求めよ。`,
    finalAnswer: `$a \\geqq ${minConst}$`,
    strategy:
      '「ある区間で常に $f(x) \\geqq 0$」$\\iff$「その区間における **$f(x)$ の最小値が $0$ 以上**」と言い換えます。$f(x)$ の $x \\geqq 0$ での増減表を書き，最小値を $a$ の式で表しましょう。',
    solutionSteps: [
      {
        heading: 'ステップ1：微分して $x \\geqq 0$ での増減を調べる',
        body: `$f(x) = x^3 - ${3 * m1}x^2 + a$ とおくと，\n$$f'(x) = 3x^2 - ${6 * m1}x = 3x(x - ${2 * m1})$$\n$x \\geqq 0$ で $f'(x) = 0$ となるのは $x = 0,\\ ${2 * m1}$。\n- $0 < x < ${2 * m1}$ のとき $f'(x) < 0$（減少）\n- $x > ${2 * m1}$ のとき $f'(x) > 0$（増加）`,
      },
      {
        heading: 'ステップ2：最小値 $\\geqq 0$ の条件を解く',
        body: `増減表より，$x \\geqq 0$ における $f(x)$ の最小値は $x = ${2 * m1}$ のときであり，\n$$f(${2 * m1}) = (${2 * m1})^3 - ${3 * m1} \\cdot (${2 * m1})^2 + a = ${8 * m1 ** 3} - ${12 * m1 ** 3} + a = a - ${minConst}$$\n常に $f(x) \\geqq 0$ となるための必要十分条件は最小値 $\\geqq 0$ なので，\n$$a - ${minConst} \\geqq 0 \\iff a \\geqq ${minConst}$$`,
      },
    ],
    tipsAndPitfalls: [
      '別解として $a \\geqq -x^3 + ' + 3 * m1 + 'x^2$ と定数分離し，右辺の $x \\geqq 0$ での最大値 $' + minConst + '$ を求める方法でも同じ答えになります。',
    ],
    rubric: [
      { id: 'r1', description: '「$x\\geqq 0$ での最小値 $\\geqq 0$」という同値条件を明示した', points: 8 },
      { id: 'r2', description: '増減表から $x=' + 2 * m1 + '$ で最小値をとることを正しく導いた', points: 12 },
      { id: 'r3', description: '最小値 $a - ' + minConst + ' \\geqq 0$ を解き $a \\geqq ' + minConst + '$ を得た', points: 10 },
    ],
  };

  // Q2: 点 (0, a) から3次曲線 y = x^3 - 3k x^2 (or y = x^3 - c x) に引ける接線の本数
  // Let C: y = x^3 - 3*k*x^2, point (0, a).
  // Tangent at (t, t^3 - 3kt^2): y - (t^3 - 3kt^2) = (3t^2 - 6kt)(x - t)
  // Passes (0, a): a = t^3 - 3kt^2 - 3t^3 + 6kt^2 = -2t^3 + 3kt^2.
  // Let g(t) = -2t^3 + 3kt^2. g'(t) = -6t^2 + 6kt = -6t(t - k).
  // Extrema at t = 0 (min = 0) and t = k (max = k^3).
  // Wait: for y = x^3 - 3kx^2, different t gives different tangents! So #tangents = #real roots of g(t) = a.
  // 3 tangents <=> 0 < a < k^3!
  const k2 = rng.pick([1, 2, 3]);
  const maxG2 = k2 ** 3;

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 2,
    title: '点から3次曲線に3本の接線が引ける条件',
    difficulty: '応用',
    points: 35,
    statement: `点 $(0,\\ a)$ から曲線 $C : y = x^3 - ${3 * k2}x^2$ に異なる3本の接線が引けるような定数 $a$ の値の範囲を求めよ。`,
    finalAnswer: `$0 < a < ${maxG2}$`,
    strategy:
      '曲線外の点から引く接線の本数問題は，**接点の $x$ 座標を $t$ とおいて接線の方程式を立て，通る点 $(0, a)$ を代入する**のが鉄則です。3次曲線では「接点が異なれば接線も異なる（1対1対応）」ため，$t$ の3次方程式の異なる実数解の個数がそのまま接線の本数になります。',
    solutionSteps: [
      {
        heading: 'ステップ1：接点の $x$ 座標を $t$ として接線の方程式を立てる',
        body: `$f(x) = x^3 - ${3 * k2}x^2$ とおくと $f'(x) = 3x^2 - ${6 * k2}x$。\n曲線 $C$ 上の点 $(t,\\ t^3 - ${3 * k2}t^2)$ における接線の方程式は，\n$$y - (t^3 - ${3 * k2}t^2) = (3t^2 - ${6 * k2}t)(x - t)$$\n整理すると $y = (3t^2 - ${6 * k2}t)x - 2t^3 + ${3 * k2}t^2$。`,
      },
      {
        heading: 'ステップ2：点 $(0, a)$ を通る条件から $t$ の方程式を導く',
        body: `この接線が点 $(0,\\ a)$ を通るので $x = 0,\\ y = a$ を代入すると，\n$$a = -2t^3 + ${3 * k2}t^2 \\qquad \\cdots (*)$$\n3次曲線では異なる接点における接線は必ず異なるので，接線が3本引けるための必要十分条件は，$(*)$ が**異なる3つの実数解 $t$ をもつ**ことである。`,
      },
      {
        heading: 'ステップ3：$g(t) = -2t^3 + ' + 3 * k2 + 't^2$ の極値から $a$ の範囲を求める',
        body: `$g(t) = -2t^3 + ${3 * k2}t^2$ とおくと，\n$$g'(t) = -6t^2 + ${6 * k2}t = -6t(t - ${k2})$$\n増減表より，$t = 0$ で極小値 $g(0) = 0$，$t = ${k2}$ で極大値 $g(${k2}) = -2(${k2})^3 + ${3 * k2}(${k2})^2 = ${maxG2}$ をとる。\n曲線 $y = g(t)$ と直線 $y = a$ が異なる3点で交わる条件より，\n$$0 < a < ${maxG2}$$`,
      },
    ],
    tipsAndPitfalls: [
      '「3次曲線では接点の個数と接線の本数が一致する」という一言を添えると，記述答案として非常に完成度が高くなります（4次曲線では二重接線があり得るため一致しないことがあります）。',
    ],
    rubric: [
      { id: 'r1', description: '接点の $x$ 座標を $t$ とおき，接線の方程式を正しく立てた', points: 10 },
      { id: 'r2', description: '点 $(0,a)$ を代入して $a = -2t^3 + ' + 3 * k2 + 't^2$ を導き，実数解の個数に帰着させた', points: 10 },
      { id: 'r3', description: '$g(t)$ の増減表・極値を求め，異なる3実数解の条件 $0 < a < ' + maxG2 + '$ を導いた', points: 15 },
    ],
  };

  // Q3: 4次曲線に2点で接する直線（二重接線）
  // Construct f(x) = (x - p)^2 (x - q)^2 + m x + n!
  // Let p = -d, q = d -> (x^2 - d^2)^2 + m x + n = x^4 - 2d^2 x^2 + m x + (d^4 + n)
  const d3 = rng.pick([1, 2]);
  const m3 = rng.pick([-3, -2, 2, 3, 4]);
  const n3 = rng.pick([-2, 1, 3]);
  const c0_3 = d3 ** 4 + n3;
  const fStr3 = polyLatex([1, 0, -2 * d3 * d3, m3, c0_3]);
  const lineStr3 = polyLatex([m3, n3]);

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 3,
    title: '4次曲線に異なる2点で接する直線（二重接線）',
    difficulty: '応用',
    points: 35,
    statement: `4次曲線 $y = ${fStr3}$ に異なる2点で接する直線の方程式と，2つの接点の $x$ 座標を求めよ。`,
    finalAnswer: `直線：$y = ${lineStr3}$，接点の $x$ 座標：$x = \\pm ${d3}$`,
    strategy:
      '4次曲線 $y=f(x)$ と直線 $y=mx+n$ が $x=\\alpha,\\ \\beta$（$\\alpha \\neq \\beta$）で接する $\\iff$ 方程式 $f(x) - (mx+n) = 0$ が $\\alpha,\\ \\beta$ を**重解**にもつ，つまり恒等式 $f(x) - (mx+n) = (x-\\alpha)^2(x-\\beta)^2$ が成り立つ！この恒等式の係数比較が最もエレガントで計算ミスも少ない解法です。',
    solutionSteps: [
      {
        heading: 'ステップ1：恒等式を立てる',
        body: `求める直線を $y = px + q$，2つの接点の $x$ 座標を $\\alpha,\\ \\beta$（$\\alpha < \\beta$）とおくと，次の恒等式が成り立つ。\n$$${fStr3} - (px + q) = (x - \\alpha)^2(x - \\beta)^2$$\n右辺を展開する。$s = \\alpha + \\beta,\\ t = \\alpha\\beta$ とおくと，\n$$(x^2 - sx + t)^2 = x^4 - 2sx^3 + (s^2 + 2t)x^2 - 2stx + t^2$$`,
      },
      {
        heading: 'ステップ2：各次の係数を比較して $s, t, p, q$ を求める',
        body: `左辺 $= x^4 - ${2 * d3 * d3}x^2 + (${m3} - p)x + (${c0_3} - q)$ と右辺の係数を比較する。\n- $x^3$ の係数：$0 = -2s \\implies s = 0$\n- $x^2$ の係数：$-${2 * d3 * d3} = s^2 + 2t = 2t \\implies t = -${d3 * d3}$\n- $x^1$ の係数：${m3} - p = -2st = 0 \\implies p = ${m3}\n- 定数項：${c0_3} - q = t^2 = ${d3 ** 4} \\implies q = ${c0_3} - ${d3 ** 4} = ${n3}`,
      },
      {
        heading: 'ステップ3：接点の $x$ 座標と直線の方程式を答える',
        body: `$\\alpha + \\beta = 0,\\ \\alpha\\beta = -${d3 * d3}$ より，$\\alpha,\\ \\beta$ は $u^2 - ${d3 * d3} = 0$ の2解なので，$x = -${d3},\\ ${d3}$。\n求める直線の方程式は **$y = ${lineStr3}$** である。`,
      },
    ],
    tipsAndPitfalls: [
      '「$x^3$ の係数が $0$ $\\implies \\alpha + \\beta = 0$」に気づくと，計算が一気にシンプルになります。',
      '接点の $x$ 座標を元の4次式と直線に代入して $y$ 座標と微分係数が一致するか検算しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '恒等式 $f(x)-(px+q) = (x-\\alpha)^2(x-\\beta)^2$ を正しく立式した', points: 12 },
      { id: 'r2', description: '右辺を展開して係数比較を行い，$\\alpha+\\beta=0,\\ \\alpha\\beta=-' + d3 * d3 + '$ を求めた', points: 12 },
      { id: 'r3', description: '直線の方程式 $y=' + lineStr3 + '$ と接点の $x$ 座標 $x=\\pm ' + d3 + '$ を正確に求めた', points: 11 },
    ],
  };

  return [q1, q2, q3];
}

/* =========================================================================
 * math2-sec39: 不定積分 (4問 × 25点 = 100点)
 * ========================================================================= */
function genMath2Sec39(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'math2-sec39';
  const unitLabel = '39. 不定積分';

  // Q1: 多項式の展開と不定積分
  // Integral of (ax + b)(cx + d) dx where a*c is multiple of 3, (ad+bc) is even
  const a1 = rng.pick([1, 2, 3]);
  const c1 = a1 === 3 ? rng.pick([1, 2]) : 3;
  const b1 = rng.pick([-2, -1, 1, 2]);
  const d1 = rng.pick([-2, 2, 4]);
  const c2 = a1 * c1;
  const c1_ = a1 * d1 + b1 * c1;
  const c0_ = b1 * d1;
  const expanded1 = polyLatex([c2, c1_, c0_]);
  const antideriv1 = polyLatex([frac(c2, 3), frac(c1_, 2), frac(c0_, 1), 0]);

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 1,
    title: '積の形の多項式の不定積分',
    difficulty: '基礎',
    points: 25,
    statement: `次の不定積分を求めよ。\n$$\\int (${polyLatex([a1, b1])})(${polyLatex([c1, d1])})\\,dx$$`,
    finalAnswer: `$${antideriv1} + C$（$C$ は積分定数）`,
    strategy:
      '積のままでは積分公式が使えないため，まず被積分関数を展開して多項式の和・差の形にしてから各項を積分します。',
    solutionSteps: [
      {
        heading: 'ステップ1：被積分関数を展開する',
        body: `$$(${polyLatex([a1, b1])})(${polyLatex([c1, d1])}) = ${expanded1}$$`,
      },
      {
        heading: 'ステップ2：公式 $\\int x^n\\,dx = \\frac{1}{n+1}x^{n+1} + C$ を適用する',
        body: `$$\\int (${expanded1})\\,dx = ${antideriv1} + C \\quad (C \\text{ は積分定数})$$`,
      },
    ],
    tipsAndPitfalls: [
      '不定積分では**積分定数 $+C$**（および「$C$ は積分定数」の一言）を絶対に書き忘れないようにしましょう。',
      '求めた答えを微分して元の式 $' + expanded1 + '$ に戻るか検算すれば100%ミスを防げます。',
    ],
    rubric: [
      { id: 'r1', description: '被積分関数を $' + expanded1 + '$ と正しく展開した', points: 8 },
      { id: 'r2', description: '各項を正確に積分し，約分まで完了した', points: 12 },
      { id: 'r3', description: '積分定数 $+C$ を忘れずに記述した', points: 5 },
    ],
  };

  // Q2: (ax+b)^2 や (ax+b)^3 の不定積分
  const p2 = rng.pick([2, 3]);
  const q2v = rng.pick([-5, -1, 1, 4]);
  const n2 = roundIndex === 3 ? 3 : 2;
  const coeff2 = frac(1, p2 * (n2 + 1));

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 2,
    title: '$(ax+b)^n$ 型の不定積分',
    difficulty: '標準',
    points: 25,
    statement: `次の不定積分を求めよ。\n$$\\int (${polyLatex([p2, q2v])})^{${n2}}\\,dx$$`,
    finalAnswer: `$${fToLatex(coeff2)}(${polyLatex([p2, q2v])})^{${n2 + 1}} + C$（$C$ は積分定数）`,
    strategy:
      '公式 $\\int (ax+b)^n\\,dx = \\frac{1}{a(n+1)}(ax+b)^{n+1} + C$ を使うと展開せずに一発で求められます。合成関数の微分の逆操作なので，$\\frac{1}{a}$ を掛けるのを忘れないことが重要です。',
    solutionSteps: [
      {
        heading: 'ステップ1：$(ax+b)^n$ の積分公式を適用する',
        body: `$a = ${p2},\\ b = ${q2v},\\ n = ${n2}$ として公式を適用すると，\n$$\\int (${polyLatex([p2, q2v])})^{${n2}}\\,dx = \\frac{1}{${p2} \\cdot ${n2 + 1}}(${polyLatex([p2, q2v])})^{${n2 + 1}} + C = ${fToLatex(coeff2)}(${polyLatex([p2, q2v])})^{${n2 + 1}} + C$$`,
      },
      {
        heading: 'ステップ2：微分して検算する',
        body: `求めた式を $x$ で微分すると，\n$$\\frac{d}{dx}\\left\\{${fToLatex(coeff2)}(${polyLatex([p2, q2v])})^{${n2 + 1}}\\right\\} = ${fToLatex(coeff2)} \\cdot ${n2 + 1}(${polyLatex([p2, q2v])})^{${n2}} \\cdot ${p2} = (${polyLatex([p2, q2v])})^{${n2}}$$\nとなり，元の被積分関数と一致する。`,
      },
    ],
    tipsAndPitfalls: [
      '展開して積分しても正解ですが，定数項は積分定数 $C$ に吸収されるため見た目が異なることがあります。微分して元に戻れば同じ原始関数です。',
    ],
    rubric: [
      { id: 'r1', description: '指数を $+1$ して $' + (n2 + 1) + '$ 乗にし，$\\frac{1}{' + (n2 + 1) + '}$ を付けた', points: 10 },
      { id: 'r2', description: '中の微分 $' + p2 + '$ の逆数 $\\frac{1}{' + p2 + '}$ を正しく掛けた', points: 10 },
      { id: 'r3', description: '積分定数 $+C$ を明記した', points: 5 },
    ],
  };

  // Q3: 導関数と1点から関数決定
  const k3 = rng.pick([1, 2]);
  const m3 = rng.pick([-3, -1, 2, 3]);
  const x0_3 = rng.pick([-1, 1, 2]);
  const cVal3 = rng.pick([-4, -2, 1, 3, 5]);
  // f(x) = k3 x^3 + m3 x^2 - 2x + cVal3
  const fStr3 = polyLatex([k3, m3, -2, cVal3]);
  const dfStr3 = polyLatex([3 * k3, 2 * m3, -2]);
  const y0_3 = evalCubic(k3, m3, -2, cVal3, x0_3);

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 3,
    title: '導関数と初期条件からの関数決定',
    difficulty: '基礎',
    points: 25,
    statement: `導関数が $f'(x) = ${dfStr3}$ であり，$f(${x0_3}) = ${y0_3}$ を満たす関数 $f(x)$ を求めよ。`,
    finalAnswer: `$f(x) = ${fStr3}$`,
    strategy:
      '$f\'(x)$ を不定積分して $f(x)$ を積分定数 $C$ を含んだ形で表し，初期条件 $f(' + x0_3 + ') = ' + y0_3 + '$ を代入して $C$ を確定させます。',
    solutionSteps: [
      {
        heading: 'ステップ1：$f\'(x)$ を不定積分する',
        body: `$$f(x) = \\int (${dfStr3})\\,dx = ${polyLatex([k3, m3, -2, 0])} + C \\quad (C \\text{ は積分定数})$$`,
      },
      {
        heading: 'ステップ2：条件 $f(' + x0_3 + ') = ' + y0_3 + '$ から $C$ を決定する',
        body: `$x = ${x0_3}$ を代入すると，\n$$f(${x0_3}) = ${y0_3 - cVal3} + C = ${y0_3} \\implies C = ${cVal3}$$\nしたがって，$f(x) = ${fStr3}$。`,
      },
    ],
    tipsAndPitfalls: [
      '「接線の傾きが $g(x)$」という表現も $f\'(x) = g(x)$ と同じ意味です。',
    ],
    rubric: [
      { id: 'r1', description: '$f\'(x)$ を正しく不定積分し，積分定数 $+C$ を含めて表した', points: 12 },
      { id: 'r2', description: '$f(' + x0_3 + ')=' + y0_3 + '$ を代入して $C=' + cVal3 + '$ を求めた', points: 8 },
      { id: 'r3', description: '最終的な関数 $f(x)=' + fStr3 + '$ を正しく記述した', points: 5 },
    ],
  };

  // Q4: 接線の傾きと極値から関数決定
  // f'(x) = 3x^2 - 3r^2 (so extrema at x = -r, r), local max or min given
  const r4 = rng.pick([1, 2]);
  const c4 = rng.pick([-3, 1, 4, 6]);
  // f(x) = x^3 - 3r^2 x + c4 -> local max at x = -r is 2r^3 + c4, local min at x = r is -2r^3 + c4
  const localMin4 = -2 * r4 ** 3 + c4;
  const fStr4 = polyLatex([1, 0, -3 * r4 * r4, c4]);

  const q4: MockTestQuestion = {
    id: `${unitId}-q4-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 4,
    title: '接線の傾きと極値の条件からの関数決定',
    difficulty: '標準',
    points: 25,
    statement: `曲線 $y = f(x)$ 上の点 $(x,\\ f(x))$ における接線の傾きが $3x^2 - ${3 * r4 * r4}$ で与えられ，さらに $f(x)$ の極小値が $${localMin4}$ であるとき，関数 $f(x)$ を求めよ。`,
    finalAnswer: `$f(x) = ${fStr4}$`,
    strategy:
      '「点 $(x, f(x))$ における接線の傾き」とは $f\'(x)$ のことです。まず $f\'(x)=0$ から極小をとる $x$ の値を増減表で特定し，次に不定積分した $f(x)$ に代入して積分定数 $C$ を決めます。',
    solutionSteps: [
      {
        heading: 'ステップ1：極小値をとる $x$ を特定する',
        body: `条件より $f'(x) = 3x^2 - ${3 * r4 * r4} = 3(x + ${r4})(x - ${r4})$。\n$f'(x)$ の符号は $x = -${r4}$ で $+$ から $-$，$x = ${r4}$ で $-$ から $+$ に変わるため，$f(x)$ は **$x = ${r4}$ で極小**となる。`,
      },
      {
        heading: 'ステップ2：不定積分と極小値の条件から $C$ を求める',
        body: `$$f(x) = \\int (3x^2 - ${3 * r4 * r4})\\,dx = x^3 - ${3 * r4 * r4}x + C$$\n極小値が $${localMin4}$ より $f(${r4}) = ${localMin4}$ なので，\n$$${r4}^3 - ${3 * r4 * r4} \\cdot ${r4} + C = ${localMin4} \\implies -${2 * r4 ** 3} + C = ${localMin4} \\implies C = ${c4}$$\nよって，$f(x) = ${fStr4}$。`,
      },
    ],
    tipsAndPitfalls: [
      '$x = -' + r4 + '$（極大）と $x = ' + r4 + '$（極小）を取り違えないよう，必ず符号変化を確認しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '接線の傾きから $f\'(x) = 3x^2 - ' + 3 * r4 * r4 + '$ と立式した', points: 6 },
      { id: 'r2', description: '増減を確認し，$x=' + r4 + '$ で極小となることを特定した', points: 9 },
      { id: 'r3', description: '不定積分して $f(' + r4 + ')=' + localMin4 + '$ から $C=' + c4 + '$ を求めた', points: 10 },
    ],
  };

  return [q1, q2, q3, q4];
}

/* =========================================================================
 * math2-sec40: 定積分 (4問 × 25点 = 100点)
 * ========================================================================= */
function genMath2Sec40(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'math2-sec40';
  const unitLabel = '40. 定積分';

  // Q1: 偶関数・奇関数を使った定積分
  // \int_{-a}^{a} (p x^3 + q x^2 + r x + s) dx = 2 * \int_0^a (q x^2 + s) dx = 2 * (q a^3 / 3 + s a)
  const a1 = rng.pick([1, 2, 3]);
  const p1 = rng.pick([-5, -2, 3, 4]);
  const q1v = rng.pick([3, 6, -3]);
  const r1 = rng.pick([-7, -4, 5, 8]);
  const s1 = rng.pick([-2, 1, 2, 3]);
  const integrand1 = polyLatex([p1, q1v, r1, s1]);
  const evenPart1 = polyLatex([q1v, 0, s1]);
  const ans1 = fMul(2, fAdd(fMul(frac(q1v, 3), a1 ** 3), s1 * a1));

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 1,
    title: '偶関数・奇関数の性質を利用した定積分',
    difficulty: '基礎',
    points: 25,
    statement: `次の定積分を求めよ。\n$$\\int_{-${a1}}^{${a1}} (${integrand1})\\,dx$$`,
    finalAnswer: `$${fToLatex(ans1)}$`,
    strategy:
      '積分区間が $[-a, a]$ のように $0$ に関して対称なときは，**奇関数（$x^3, x$）の定積分は $0$**，**偶関数（$x^2$, 定数）は $2\\int_0^a$** を使うと計算量とミスが激減します。',
    solutionSteps: [
      {
        heading: 'ステップ1：奇関数を消去し，偶関数を2倍する',
        body: `積分区間が $[-${a1},\\ ${a1}]$ なので，奇関数の項（$x^3,\\ x$）の定積分は $0$ になる。\n$$\\int_{-${a1}}^{${a1}} (${integrand1})\\,dx = 2\\int_{0}^{${a1}} (${evenPart1})\\,dx$$`,
      },
      {
        heading: 'ステップ2：定積分を計算する',
        body: `$$= 2\\left[${polyLatex([frac(q1v, 3), 0, s1, 0])}\\right]_{0}^{${a1}} = 2\\left(${fToLatex(fMul(frac(q1v, 3), a1 ** 3))} ${s1 * a1 >= 0 ? '+' : '-'} ${Math.abs(s1 * a1)}\\right) = ${fToLatex(ans1)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '下端が $0$ になるため，下端の代入計算が丸ごと不要になり，符号ミスを防げます。',
    ],
    rubric: [
      { id: 'r1', description: '偶関数・奇関数の性質を正しく適用して式を簡単化した（または通常計算で正確に展開した）', points: 10 },
      { id: 'r2', description: '原始関数を正しく求めた', points: 8 },
      { id: 'r3', description: '最終値 $' + fToLatex(ans1) + '$ を正確に計算した', points: 7 },
    ],
  };

  // Q2: 1/6公式を使った定積分
  const alpha2 = rng.pick([-3, -2, -1, 1]);
  const diff2 = rng.pick([2, 3, 4, 5]);
  const beta2 = alpha2 + diff2;
  const k2 = rng.pick([1, 2, -1, -2]);
  // \int_\alpha^\beta k(x-\alpha)(x-\beta) dx = -k/6 * (\beta - \alpha)^3
  const ans2 = fMul(frac(-k2, 6), diff2 ** 3);
  const quadExpanded = polyLatex([k2, -k2 * (alpha2 + beta2), k2 * alpha2 * beta2]);

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 2,
    title: '1/6公式を活用した定積分',
    difficulty: '基礎',
    points: 25,
    statement: `次の定積分を求めよ。\n$$\\int_{${alpha2}}^{${beta2}} (${quadExpanded})\\,dx$$`,
    finalAnswer: `$${fToLatex(ans2)}$`,
    strategy:
      '被積分関数を因数分解したときに，その2つの解が積分区間の下端・上端と一致していれば，**$\\frac{1}{6}$ 公式** $\\int_\\alpha^\\beta (x-\\alpha)(x-\\beta)\\,dx = -\\frac{1}{6}(\\beta-\\alpha)^3$ が使えます！',
    solutionSteps: [
      {
        heading: 'ステップ1：被積分関数を因数分解する',
        body: `$$${quadExpanded} = ${k2 === 1 ? '' : k2 === -1 ? '-' : k2}${linearFactor(alpha2)}${linearFactor(beta2)}$$\n2つの解が積分区間の両端 $${alpha2},\\ ${beta2}$ と一致している。`,
      },
      {
        heading: 'ステップ2：1/6公式を適用する',
        body: `$$\\int_{${alpha2}}^{${beta2}} ${k2 === 1 ? '' : k2 === -1 ? '-' : k2}${linearFactor(alpha2)}${linearFactor(beta2)}\\,dx = ${k2 === 1 ? '' : k2 === -1 ? '-' : `${k2} \\cdot `}\\left\\{-\\frac{1}{6}(${beta2} - (${alpha2}))^3\\right\\} = ${fToLatex(frac(-k2, 6))} \\cdot ${diff2}^3 = ${fToLatex(ans2)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '符号のマイナス（$-\\frac{1}{6}(\\beta-\\alpha)^3$）を忘れやすいので注意！$k>0$ なら区間内でグラフは $x$ 軸の下側にあるので負の値になります。',
    ],
    rubric: [
      { id: 'r1', description: '被積分関数を因数分解し，積分区間との一致を確認した（または通常積分を正しく実行した）', points: 10 },
      { id: 'r2', description: '符号に注意して $\\frac{1}{6}$ 公式（または原始関数計算）を正確に適用した', points: 10 },
      { id: 'r3', description: '最終値 $' + fToLatex(ans2) + '$ を約分まで正確に求めた', points: 5 },
    ],
  };

  // Q3: 定積分を含む関数 f(x) = 3x^2 + 2x + \int_0^1 f(t) dt (or \int_0^2 ...)
  // Wait: if f(x) = p x^2 + q x + \int_0^b f(t) dt, then k = \int_0^b (pt^2 + qt + k) dt = p b^3/3 + q b^2/2 + b*k
  // => (1 - b) k = p b^3/3 + q b^2/2. Choose b = 2 (so 1 - b = -1!), p multiple of 3, q integer!
  const p3 = rng.pick([3, 6, -3]);
  const q3v = rng.pick([-2, 1, 2, 3]);
  const b3 = 2;
  // (1 - 2)k = p3 * 8/3 + q3v * 2 => -k = (8 p3 / 3) + 2 q3v => k = -(8 p3 / 3 + 2 q3v)
  const kVal3 = -((8 * p3) / 3 + 2 * q3v);
  const fStr3 = polyLatex([p3, q3v, kVal3]);

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 3,
    title: '定積分を含む関数の決定',
    difficulty: '標準',
    points: 25,
    statement: `次の等式を満たす関数 $f(x)$ を求めよ。\n$$f(x) = ${polyLatex([p3, q3v, 0])} + \\int_{0}^{${b3}} f(t)\\,dt$$`,
    finalAnswer: `$f(x) = ${fStr3}$`,
    strategy:
      '積分区間 $[0, ' + b3 + ']$ が定数なので，$\\int_0^{' + b3 + '} f(t)\\,dt$ は $x$ によらない**ただの定数**です。これを $k$ とおいて $f(x)$ を表し，$k$ の定義式に代入して $k$ の1次方程式を解きます。',
    solutionSteps: [
      {
        heading: 'ステップ1：定積分を定数 $k$ とおく',
        body: `$k = \\int_{0}^{${b3}} f(t)\\,dt$ とおくと，\n$$f(x) = ${polyLatex([p3, q3v, 0])} + k$$`,
      },
      {
        heading: 'ステップ2：$k$ の定義式に代入して $k$ を求める',
        body: `$f(t) = ${polyLatex([p3, q3v, 0], 't')} + k$ を $k = \\int_0^{${b3}} f(t)\\,dt$ に代入すると，\n$$k = \\int_{0}^{${b3}} (${polyLatex([p3, q3v, 0], 't')} + k)\\,dt = \\left[${polyLatex([p3 / 3, frac(q3v, 2), 0], 't')} + kt\\right]_{0}^{${b3}} = ${(8 * p3) / 3 + 2 * q3v} + ${b3}k$$\nこれを解くと $-k = ${(8 * p3) / 3 + 2 * q3v} \\implies k = ${kVal3}$。`,
      },
      {
        heading: 'ステップ3：$f(x)$ を答える',
        body: `よって，$f(x) = ${fStr3}$。`,
      },
    ],
    tipsAndPitfalls: [
      '$\\int_0^2 k\\,dt = 2k$ のように，定数 $k$ を $t$ で積分すると $kt$ になるのをうっかり $k$ のままにしないよう注意しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '定積分部分を定数 $k$ とおき，$f(x)$ を $k$ を用いて表した', points: 8 },
      { id: 'r2', description: '$k = \\int_0^2 f(t)\\,dt$ に代入して正しく定積分を実行した', points: 10 },
      { id: 'r3', description: '$k = ' + kVal3 + '$ を解き，$f(x)=' + fStr3 + '$ を得た', points: 7 },
    ],
  };

  // Q4: 定積分で表された関数 F(x) = \int_a^x g(t) dt の極値
  // g(t) = 3(t - r1)(t - r2) -> F'(x) = 3(x - r1)(x - r2)
  // Pick a = r1 so F(r1) = 0 cleanly!
  const r4a = rng.pick([-2, -1, 0, 1]);
  const gap4 = rng.pick([2, 3]);
  const r4b = r4a + gap4;
  // g(t) = 3(t - r4a)(t - r4b) = 3t^2 - 3(r4a+r4b)t + 3 r4a r4b
  const gStr4 = polyLatex([3, -3 * (r4a + r4b), 3 * r4a * r4b], 't');
  // F(r4a) = 0 (local max), F(r4b) = \int_{r4a}^{r4b} 3(t-r4a)(t-r4b) dt = -3/6 * gap4^3 = -gap4^3 / 2
  const minVal4 = frac(-(gap4 ** 3), 2);

  const q4: MockTestQuestion = {
    id: `${unitId}-q4-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 4,
    title: '定積分で表された関数の極値',
    difficulty: '標準',
    points: 25,
    statement: `関数 $F(x) = \\int_{${r4a}}^{x} (${gStr4})\\,dt$ の極値を求めよ。`,
    finalAnswer: `$x = ${r4a}$ で極大値 $0$，$x = ${r4b}$ で極小値 $${fToLatex(minVal4)}$`,
    strategy:
      '微分積分学の基本定理 $\\frac{d}{dx}\\int_a^x g(t)\\,dt = g(x)$ を用いれば，積分を実行しなくても一発で $F\'(x)$ が求まります！また $F(' + r4a + ') = 0$（上下端が一致）も即座にわかります。',
    solutionSteps: [
      {
        heading: 'ステップ1：両辺を $x$ で微分して $F\'(x)$ を求める',
        body: `$$F'(x) = ${gStr4.replace(/t/g, 'x')} = 3${linearFactor(r4a)}${linearFactor(r4b)}$$\n$F'(x) = 0$ の解は $x = ${r4a},\\ ${r4b}$。増減表より，$x = ${r4a}$ で極大，$x = ${r4b}$ で極小となる。`,
      },
      {
        heading: 'ステップ2：極大値と極小値を計算する',
        body: `上端と下端が一致するとき定積分は $0$ なので，\n$$F(${r4a}) = \\int_{${r4a}}^{${r4a}} (${gStr4})\\,dt = 0$$\nまた，$\\frac{1}{6}$ 公式より，\n$$F(${r4b}) = \\int_{${r4a}}^{${r4b}} 3${linearFactor(r4a, 't')}${linearFactor(r4b, 't')}\\,dt = 3 \\cdot \\left(-\\frac{1}{6}\\right)(${r4b} - (${r4a}))^3 = -\\frac{1}{2} \\cdot ${gap4}^3 = ${fToLatex(minVal4)}$$`,
      },
    ],
    tipsAndPitfalls: [
      'わざわざ $F(x)$ を展開してから微分し直す必要はありません。公式 $\\frac{d}{dx}\\int_a^x g(t)\\,dt = g(x)$ で一気に $F\'(x)$ を出しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '$F\'(x) = 3' + linearFactor(r4a) + linearFactor(r4b) + '$ を導いた', points: 9 },
      { id: 'r2', description: '増減表から $x=' + r4a + '$ で極大，$x=' + r4b + '$ で極小を特定した', points: 7 },
      { id: 'r3', description: '極大値 $0$ と極小値 $' + fToLatex(minVal4) + '$ を正確に計算した', points: 9 },
    ],
  };

  return [q1, q2, q3, q4];
}

/* =========================================================================
 * math2-sec41: 面積 (4問 × 25点 = 100点)
 * ========================================================================= */
function genMath2Sec41(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'math2-sec41';
  const unitLabel = '41. 面積';

  // Q1: 放物線と直線で囲まれた面積
  // y = x^2 + px + q, y = mx + n -> difference x^2 - (a+b)x + ab = (x-a)(x-b)
  const a1 = rng.pick([-2, -1, 0]);
  const gap1 = rng.pick([3, 4, 5]);
  const b1 = a1 + gap1;
  const m1 = rng.pick([-1, 1, 2]);
  const n1 = rng.pick([1, 2, 3]);
  // parabola: y = x^2 + (m1 - a1 - b1)x + (n1 + a1*b1)
  const p1 = m1 - (a1 + b1);
  const q1v = n1 + a1 * b1;
  const area1 = frac(gap1 ** 3, 6);

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 1,
    title: '放物線と直線で囲まれた部分の面積',
    difficulty: '基礎',
    points: 25,
    statement: `放物線 $y = ${polyLatex([1, p1, q1v])}$ と直線 $y = ${polyLatex([m1, n1])}$ で囲まれた部分の面積 $S$ を求めよ。`,
    finalAnswer: `$S = ${fToLatex(area1)}$`,
    strategy:
      'まず連立して交点の $x$ 座標 $\\alpha, \\beta$ を求めます。放物線が下に凸なので囲まれる区間では「直線が上・放物線が下」になり，$\\frac{1}{6}$ 公式で素早く正確に面積が出せます。',
    solutionSteps: [
      {
        heading: 'ステップ1：交点の $x$ 座標を求める',
        body: `2式を連立すると，\n$$${polyLatex([1, p1, q1v])} = ${polyLatex([m1, n1])}$$\n$$${polyLatex([1, -(a1 + b1), a1 * b1])} = 0 \\implies ${linearFactor(a1)}${linearFactor(b1)} = 0$$\nよって交点の $x$ 座標は $x = ${a1},\\ ${b1}$。`,
      },
      {
        heading: 'ステップ2：上下関係を確認して定積分する',
        body: `$${a1} \\leqq x \\leqq ${b1}$ では直線が放物線より上にあるので，\n$$S = \\int_{${a1}}^{${b1}} \\left\\{(${polyLatex([m1, n1])}) - (${polyLatex([1, p1, q1v])})\\right\\}\\,dx = -\\int_{${a1}}^{${b1}} ${linearFactor(a1)}${linearFactor(b1)}\\,dx$$\n$\\frac{1}{6}$ 公式より，\n$$S = \\frac{1}{6}(${b1} - (${a1}))^3 = \\frac{${gap1}^3}{6} = ${fToLatex(area1)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '面積は必ず正の値になります。もし計算結果が負になったら上下の引き算が逆になっています。',
    ],
    rubric: [
      { id: 'r1', description: '連立方程式を解き，交点の $x$ 座標 $' + a1 + ',\\ ' + b1 + '$ を求めた', points: 8 },
      { id: 'r2', description: '上下関係を正しく把握して面積の定積分を立式した', points: 8 },
      { id: 'r3', description: '$S = ' + fToLatex(area1) + '$ を正確に計算した', points: 9 },
    ],
    interactiveVisual: {
      type: 'function_graph',
      title: '放物線と直線で囲まれた領域',
      xRange: [a1 - 1.5, b1 + 1.5],
      yRange: [Math.min(m1 * a1 + n1, m1 * b1 + n1) - 4, Math.max(m1 * a1 + n1, m1 * b1 + n1) + 4],
      curves: [
        { expr: polyExpr([1, p1, q1v]), label: '放物線', color: 'primary' },
        { expr: polyExpr([m1, n1]), label: '直線', color: 'secondary' },
      ],
      shades: [
        {
          upper: polyExpr([m1, n1]),
          lower: polyExpr([1, p1, q1v]),
          from: `${a1}`,
          to: `${b1}`,
          label: 'S',
          color: 'accent',
        },
      ],
    },
  };

  // Q2: 2つの放物線で囲まれた面積
  // C1: y = x^2 - 2ax + c1, C2: y = -x^2 + 2bx + c2
  // C1 - C2 = 2(x - alpha)(x - beta)
  const a2 = rng.pick([-1, 0, 1]);
  const gap2 = rng.pick([2, 3, 4]);
  const b2 = a2 + gap2;
  // Let C1 = x^2 - (a2+b2)x + a2*b2 + 2, C2 = -x^2 + (a2+b2)x - a2*b2 + 2 => C1 - C2 = 2(x-a2)(x-b2)
  const shift2 = rng.pick([1, 2, 3]);
  const c1_2 = polyLatex([1, -(a2 + b2), a2 * b2 + shift2]);
  const c2_2 = polyLatex([-1, a2 + b2, -a2 * b2 + shift2]);
  const area2 = frac(2 * gap2 ** 3, 6);

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 2,
    title: '2つの放物線で囲まれた部分の面積',
    difficulty: '基礎',
    points: 25,
    statement: `2つの放物線 $y = ${c1_2}$ と $y = ${c2_2}$ で囲まれた部分の面積 $S$ を求めよ。`,
    finalAnswer: `$S = ${fToLatex(area2)}$`,
    strategy:
      '2つの放物線の差をとると $2$ 次式 $2(x-\\alpha)(x-\\beta)$ になるため，係数 $|a_1 - a_2| = 2$ を忘れないように $\\frac{|a_1 - a_2|}{6}(\\beta - \\alpha)^3$ を適用します。',
    solutionSteps: [
      {
        heading: 'ステップ1：交点の $x$ 座標を求める',
        body: `2式を連立して整理すると，\n$$2x^2 ${-2 * (a2 + b2) >= 0 ? '+' : '-'} ${Math.abs(2 * (a2 + b2))}x ${2 * a2 * b2 >= 0 ? '+' : '-'} ${Math.abs(2 * a2 * b2)} = 0$$\n両辺を $2$ で割って因数分解すると，\n$$${linearFactor(a2)}${linearFactor(b2)} = 0 \\implies x = ${a2},\\ ${b2}$$`,
      },
      {
        heading: 'ステップ2：面積を計算する',
        body: `区間 $[${a2},\\ ${b2}]$ では上に凸の放物線 $y = ${c2_2}$ が上にあるので，\n$$S = \\int_{${a2}}^{${b2}} \\left\\{-2${linearFactor(a2)}${linearFactor(b2)}\\right\\}\\,dx = \\frac{2}{6}(${b2} - (${a2}))^3 = \\frac{${gap2}^3}{3} = ${fToLatex(area2)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '交点を求めるときに両辺を $2$ で割ったせいで，面積の式でも係数 $2$ を落としがちです！必ず「元の2式の差の $x^2$ の係数」を確認しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '交点の $x$ 座標 $' + a2 + ',\\ ' + b2 + '$ を正しく求めた', points: 8 },
      { id: 'r2', description: '被積分関数の係数 $2$ を落とさずに定積分を立式した', points: 9 },
      { id: 'r3', description: '面積 $S = ' + fToLatex(area2) + '$ を正確に計算した', points: 8 },
    ],
  };

  // Q3: 放物線と接線・y軸で囲まれた面積
  // y = x^2 + c, tangent at x = p (p > 0): y = 2px - p^2 + c
  // Area between parabola, tangent, and y-axis (x = 0 to p): \int_0^p (x - p)^2 dx = p^3 / 3
  const p3 = rng.pick([2, 3, 4]);
  const c3 = rng.pick([1, 2, 3]);
  const yP3 = p3 * p3 + c3;
  const tanStr3 = polyLatex([2 * p3, -p3 * p3 + c3]);
  const area3 = frac(p3 ** 3, 3);

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 3,
    title: '放物線・接線・y軸で囲まれた面積',
    difficulty: '標準',
    points: 25,
    statement: `放物線 $C : y = x^2 + ${c3}$ 上の点 $\\mathrm{P}(${p3},\\ ${yP3})$ における接線を $\\ell$ とする。放物線 $C$，接線 $\\ell$，および $y$ 軸で囲まれた部分の面積 $S$ を求めよ。`,
    finalAnswer: `$S = ${fToLatex(area3)}$`,
    strategy:
      'まず接線 $\\ell$ の方程式を求めます。放物線と接線の差は必ず**接点での完全平方式 $(x - p)^2$** になるため，展開せずにそのまま $\\left[\\frac{1}{3}(x-p)^3\\right]_0^p$ と積分するのが最速です！',
    solutionSteps: [
      {
        heading: 'ステップ1：接線 $\\ell$ の方程式を求める',
        body: `$y' = 2x$ より，点 $\\mathrm{P}(${p3},\\ ${yP3})$ における接線の傾きは $2 \\cdot ${p3} = ${2 * p3}$。\nよって接線 $\\ell$ の方程式は，\n$$y - ${yP3} = ${2 * p3}(x - ${p3}) \\implies y = ${tanStr3}$$`,
      },
      {
        heading: 'ステップ2：面積を定積分で計算する',
        body: `$0 \\leqq x \\leqq ${p3}$ で放物線 $C$ は常に接線 $\\ell$ の上側にあるので，\n$$S = \\int_{0}^{${p3}} \\left\\{(x^2 + ${c3}) - (${tanStr3})\\right\\}\\,dx = \\int_{0}^{${p3}} (x - ${p3})^2\\,dx$$\n$$= \\left[\\frac{1}{3}(x - ${p3})^3\\right]_{0}^{${p3}} = 0 - \\frac{1}{3}(-${p3})^3 = \\frac{${p3 ** 3}}{3} = ${fToLatex(area3)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '放物線 $y=ax^2+\\cdots$ とその接線および直線 $x=k$ で囲まれた面積は常に $\\frac{|a|}{3}|p-k|^3$（$\\frac{1}{3}$ 公式）になります。検算にとても便利です！',
    ],
    rubric: [
      { id: 'r1', description: '接線の方程式 $y = ' + tanStr3 + '$ を正しく求めた', points: 9 },
      { id: 'r2', description: '積分区間 $[0, ' + p3 + ']$ と被積分関数 $(x-' + p3 + ')^2$ を正しく立式した', points: 8 },
      { id: 'r3', description: '面積 $S = ' + fToLatex(area3) + '$ を正確に計算した', points: 8 },
    ],
  };

  // Q4: 3次曲線とx軸（または接線）で囲まれた面積
  // y = x(x - a)(x - b) with a = -k, b = k (symmetric!) -> y = x^3 - k^2 x
  // Area between y = x^3 - k^2 x and x-axis: 2 * \int_0^k (k^2 x - x^3) dx = 2 * (k^4/2 - k^4/4) = k^4 / 2
  const k4 = rng.pick([1, 2, 3]);
  const area4 = frac(k4 ** 4, 2);

  const q4: MockTestQuestion = {
    id: `${unitId}-q4-${roundIndex}`,
    unitId,
    subjectId: 'math2',
    unitLabel,
    questionNumber: 4,
    title: '3次曲線と $x$ 軸で囲まれた部分の面積',
    difficulty: '応用',
    points: 25,
    statement: `曲線 $y = x^3 - ${k4 * k4}x$ と $x$ 軸で囲まれた部分の面積 $S$ を求めよ。`,
    finalAnswer: `$S = ${fToLatex(area4)}$`,
    strategy:
      '3次曲線と $x$ 軸は3点で交わり，途中で**上下関係が入れ替わります**。そのまま $-' + k4 + '$ から $' + k4 + '$ まで1回で積分すると正負が打ち消し合って $0$ になってしまうので，必ず交点で区間を分割しましょう！',
    solutionSteps: [
      {
        heading: 'ステップ1：$x$ 軸との交点と符号変化を調べる',
        body: `$x^3 - ${k4 * k4}x = x(x + ${k4})(x - ${k4}) = 0$ より，交点は $x = -${k4},\\ 0,\\ ${k4}$。\n- $-${k4} \\leqq x \\leqq 0$ では $y \\geqq 0$（$x$ 軸の上側）\n- $0 \\leqq x \\leqq ${k4}$ では $y \\leqq 0$（$x$ 軸の下側）`,
      },
      {
        heading: 'ステップ2：区間を分けて（対称性も活かして）積分する',
        body: `$$S = \\int_{-${k4}}^{0} (x^3 - ${k4 * k4}x)\\,dx + \\int_{0}^{${k4}} -(x^3 - ${k4 * k4}x)\\,dx$$\n曲線は原点対称なので2つの部分の面積は等しく，\n$$S = 2\\int_{0}^{${k4}} (${k4 * k4}x - x^3)\\,dx = 2\\left[\\frac{${k4 * k4}}{2}x^2 - \\frac{1}{4}x^4\\right]_{0}^{${k4}} = 2\\left(\\frac{${k4 ** 4}}{2} - \\frac{${k4 ** 4}}{4}\\right) = ${fToLatex(area4)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '$\\int_{-' + k4 + '}^{' + k4 + '} (x^3 - ' + k4 * k4 + 'x)\\,dx = 0$ となるのは「面積」ではなく「符号付き定積分」です。面積では必ず絶対値（上下の引き算）をとりましょう。',
    ],
    rubric: [
      { id: 'r1', description: '$x$ 軸との3交点 $x = -' + k4 + ',\\ 0,\\ ' + k4 + '$ と各区間の符号を正しく求めた', points: 8 },
      { id: 'r2', description: '区間を $[-' + k4 + ',0]$ と $[0,' + k4 + ']$ に分けて（または対称性を用いて）立式した', points: 9 },
      { id: 'r3', description: '面積 $S = ' + fToLatex(area4) + '$ を正確に計算した', points: 8 },
    ],
  };

  return [q1, q2, q3, q4];
}

export const MATH2_GENERATORS: Record<string, UnitGenFn> = {
  'math2-sec36': genMath2Sec36,
  'math2-sec37': genMath2Sec37,
  'math2-sec38': genMath2Sec38,
  'math2-sec39': genMath2Sec39,
  'math2-sec40': genMath2Sec40,
  'math2-sec41': genMath2Sec41,
};
