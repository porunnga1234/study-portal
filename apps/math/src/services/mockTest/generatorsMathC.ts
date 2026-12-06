import type { MockTestQuestion } from '../../types/mockTest';
import type { Rng } from '../../lib/mathFormat';
import {
  fDiv,
  fMul,
  frac,
  fSub,
  fToLatex,
  linearComboLatex,
  rationalizedSqrtFracLatex,
  sqrtLatex,
  vec3Latex,
} from '../../lib/mathFormat';

type UnitGenFn = (rng: Rng, roundIndex: number) => MockTestQuestion[];

/* =========================================================================
 * mathC-sec05: ベクトル方程式（終点の存在範囲） (3問: 30 + 35 + 35 = 100点)
 * ========================================================================= */
function genMathCSec05(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'mathC-sec05';
  const unitLabel = '5. ベクトル方程式（終点の存在範囲）';

  // Q1: s + t <= k, s >= 0, t >= 0 (or 1 <= s + t <= 2) の終点の存在範囲と面積比
  const k1 = rng.pick([2, 3]);
  const isBand = roundIndex === 2;
  const areaRatio = isBand ? k1 * k1 - 1 : k1 * k1;

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 1,
    title: '終点の存在範囲と面積比（基本形）',
    difficulty: '基礎',
    points: 30,
    statement: `$\\triangle\\mathrm{OAB}$ があり，点 $\\mathrm{P}$ が $\\overrightarrow{\\mathrm{OP}} = s\\overrightarrow{\\mathrm{OA}} + t\\overrightarrow{\\mathrm{OB}}$ を満たす。実数 $s,\\ t$ が次の条件を満たしながら動くとき，点 $\\mathrm{P}$ の存在範囲を図形的に説明し，その面積が $\\triangle\\mathrm{OAB}$ の面積の何倍かを求めよ。\n$$${isBand ? `1 \\leqq s + t \\leqq ${k1}` : `s + t \\leqq ${k1}`}, \\qquad s \\geqq 0, \\qquad t \\geqq 0$$`,
    finalAnswer: isBand
      ? `$\\overrightarrow{\\mathrm{OA}'} = ${k1}\\overrightarrow{\\mathrm{OA}},\\ \\overrightarrow{\\mathrm{OB}'} = ${k1}\\overrightarrow{\\mathrm{OB}}$ とおくとき，台形 $\\mathrm{ABB'A'}$ の周および内部。面積は $${areaRatio}$ 倍。`
      : `$\\overrightarrow{\\mathrm{OA}'} = ${k1}\\overrightarrow{\\mathrm{OA}},\\ \\overrightarrow{\\mathrm{OB}'} = ${k1}\\overrightarrow{\\mathrm{OB}}$ とおくとき，$\\triangle\\mathrm{OA'B'}$ の周および内部。面積は $${areaRatio}$ 倍。`,
    strategy:
      '係数和の上限が $' + k1 + '$ のときは，$s + t = ' + k1 + '$ を両辺 $' + k1 + '$ で割って $\\frac{s}{' + k1 + '} + \\frac{t}{' + k1 + '} = 1$ と変形し，$s\' = \\frac{s}{' + k1 + '},\\ t\' = \\frac{t}{' + k1 + '}$ と置換して新しい基準点 $\\mathrm{A}\',\\ \\mathrm{B}\'$ を作ります。',
    solutionSteps: [
      {
        heading: 'ステップ1：$s + t = u$ とおいて新しい基準ベクトルを導入する',
        body: `$\\overrightarrow{\\mathrm{OA}'} = ${k1}\\overrightarrow{\\mathrm{OA}},\\ \\overrightarrow{\\mathrm{OB}'} = ${k1}\\overrightarrow{\\mathrm{OB}}$ とおき，$s' = \\frac{s}{${k1}},\\ t' = \\frac{t}{${k1}}$ とすると，\n$$\\overrightarrow{\\mathrm{OP}} = s'\\overrightarrow{\\mathrm{OA}'} + t'\\overrightarrow{\\mathrm{OB}'}$$\n条件は ${isBand ? `$\\frac{1}{${k1}} \\leqq s' + t' \\leqq 1$` : `$0 \\leqq s' + t' \\leqq 1$`}，かつ $s' \\geqq 0,\\ t' \\geqq 0$ となる。`,
      },
      {
        heading: 'ステップ2：存在範囲と面積比を求める',
        body: isBand
          ? `$s'+t'=1$ は線分 $\\mathrm{A'B'}$，$s'+t'=\\frac{1}{${k1}}$ は線分 $\\mathrm{AB}$ を表すため，点 $\\mathrm{P}$ の存在範囲は**台形 $\\mathrm{ABB'A'}$ の周および内部**である。\n$\\triangle\\mathrm{OA'B'}$ は $\\triangle\\mathrm{OAB}$ と相似で相似比が $${k1}:1$ なので，面積は $${k1}^2 = ${k1 * k1}$ 倍。\nしたがって台形 $\\mathrm{ABB'A'}$ の面積は $\\triangle\\mathrm{OAB}$ の **$${k1 * k1} - 1 = ${areaRatio}$ 倍**。`
          : `$0 \\leqq s' + t' \\leqq 1,\\ s' \\geqq 0,\\ t' \\geqq 0$ より，点 $\\mathrm{P}$ の存在範囲は **$\\triangle\\mathrm{OA'B'}$ の周および内部**である。\n$\\triangle\\mathrm{OA'B'}$ は $\\triangle\\mathrm{OAB}$ と相似で相似比が $${k1}:1$ なので，面積は **$${k1}^2 = ${areaRatio}$ 倍**。`,
      },
    ],
    tipsAndPitfalls: [
      '「周および内部」なのか「線分」なのかを明確に記述しましょう。等号（$\\leqq$）が入っているので境界（周）も含みます。',
    ],
    rubric: [
      { id: 'r1', description: '新しい基準点 $\\mathrm{A}\',\\ \\mathrm{B}\'$（$' + k1 + '$ 倍の位置）を導入して係数和を $1$ に帰着させた', points: 10 },
      { id: 'r2', description: '存在範囲の図形（周および内部を含む）を正確に記述した', points: 10 },
      { id: 'r3', description: '相似比から面積比 $' + areaRatio + '$ 倍を正しく導いた', points: 10 },
    ],
    interactiveVisual: {
      type: 'vector_2d',
      title: '終点 P の存在範囲の可視化',
      a: [1.5, 0.3],
      b: [0.4, 1.4],
      showGrid: true,
      regions: [
        {
          kind: 'polygon',
          coords: isBand
            ? [[1, 0], [k1, 0], [0, k1], [0, 1]]
            : [[0, 0], [k1, 0], [0, k1]],
          label: 'P の存在範囲',
          color: 'accent',
        },
      ],
    },
  };

  // Q2: 係数変換型 a*s + b*t = c (or <= 1)
  const pairs2: [number, number][] = [
    [2, 3],
    [3, 2],
    [2, 5],
    [3, 4],
  ];
  const [p2, q2v] = pairs2[(roundIndex + rng.int(0, 1)) % pairs2.length];
  const areaFrac2 = frac(1, p2 * q2v);

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 2,
    title: '係数変換による終点の存在範囲（$as + bt \\leqq 1$ 型）',
    difficulty: '標準',
    points: 35,
    statement: `$\\triangle\\mathrm{OAB}$ があり，点 $\\mathrm{P}$ が $\\overrightarrow{\\mathrm{OP}} = s\\overrightarrow{\\mathrm{OA}} + t\\overrightarrow{\\mathrm{OB}}$ を満たす。実数 $s,\\ t$ が\n$$${p2}s + ${q2v}t \\leqq 1, \\qquad s \\geqq 0, \\qquad t \\geqq 0$$\nを満たしながら動くとき，点 $\\mathrm{P}$ の存在範囲を述べ，その面積が $\\triangle\\mathrm{OAB}$ の面積の何倍かを求めよ。`,
    finalAnswer: `辺 $\\mathrm{OA}$ を $1:${p2 - 1}$ に内分する点を $\\mathrm{A}'$，辺 $\\mathrm{OB}$ を $1:${q2v - 1}$ に内分する点を $\\mathrm{B}'$ とするとき，$\\triangle\\mathrm{OA'B'}$ の周および内部。面積は $${fToLatex(areaFrac2)}$ 倍。`,
    strategy:
      '係数に $' + p2 + ',\\ ' + q2v + '$ が付いているときは，$s\' = ' + p2 + 's,\\ t\' = ' + q2v + 't$ とおいて「$s\' + t\' \\leqq 1$」の形に直します。その代わりベクトル側を $\\frac{1}{' + p2 + '}\\overrightarrow{\\mathrm{OA}},\\ \\frac{1}{' + q2v + '}\\overrightarrow{\\mathrm{OB}}$ と**逆数倍**するのがポイントです！',
    solutionSteps: [
      {
        heading: 'ステップ1：$s\' = ' + p2 + 's,\\ t\' = ' + q2v + 't$ と置換する',
        body: `$\\overrightarrow{\\mathrm{OP}}$ の式を無理やり $s',\\ t'$ が現れるように変形する。\n$$\\overrightarrow{\\mathrm{OP}} = (${p2}s)\\left(\\frac{1}{${p2}}\\overrightarrow{\\mathrm{OA}}\\right) + (${q2v}t)\\left(\\frac{1}{${q2v}}\\overrightarrow{\\mathrm{OB}}\\right)$$\nここで $\\overrightarrow{\\mathrm{OA}'} = \\frac{1}{${p2}}\\overrightarrow{\\mathrm{OA}},\\ \\overrightarrow{\\mathrm{OB}'} = \\frac{1}{${q2v}}\\overrightarrow{\\mathrm{OB}}$ とおくと，\n$$\\overrightarrow{\\mathrm{OP}} = s'\\overrightarrow{\\mathrm{OA}'} + t'\\overrightarrow{\\mathrm{OB}'}, \\quad s' + t' \\leqq 1, \\quad s' \\geqq 0, \\quad t' \\geqq 0$$`,
      },
      {
        heading: 'ステップ2：存在範囲と面積比を求める',
        body: `点 $\\mathrm{A}'$ は辺 $\\mathrm{OA}$ を $1:${p2 - 1}$ に内分する点，点 $\\mathrm{B}'$ は辺 $\\mathrm{OB}$ を $1:${q2v - 1}$ に内分する点である。\nよって点 $\\mathrm{P}$ の存在範囲は **$\\triangle\\mathrm{OA'B'}$ の周および内部**。\n$\\angle\\mathrm{O}$ を共有するので，面積比は 2辺の積の比になり，\n$$\\frac{\\triangle\\mathrm{OA'B'}}{\\triangle\\mathrm{OAB}} = \\frac{\\mathrm{OA}'}{\\mathrm{OA}} \\times \\frac{\\mathrm{OB}'}{\\mathrm{OB}} = \\frac{1}{${p2}} \\times \\frac{1}{${q2v}} = ${fToLatex(areaFrac2)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '「$' + p2 + 's$ だから $\\overrightarrow{\\mathrm{OA}}$ も $' + p2 + '$ 倍」としてしまうのが超定番のミスです！積を保つため **$\\frac{1}{' + p2 + '}$ 倍**になることを必ず展開して検算しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '$s\'=' + p2 + 's,\\ t\'=' + q2v + 't$ とおき，基準ベクトルを $\\frac{1}{' + p2 + '}\\overrightarrow{\\mathrm{OA}},\\ \\frac{1}{' + q2v + '}\\overrightarrow{\\mathrm{OB}}$ と正しく変換した', points: 14 },
      { id: 'r2', description: '点 $\\mathrm{A}\',\\ \\mathrm{B}\'$ の位置と $\\triangle\\mathrm{OA\'B\'}$ の周および内部を正確に記述した', points: 11 },
      { id: 'r3', description: '面積比 $' + fToLatex(areaFrac2) + '$ 倍を正しく求めた', points: 10 },
    ],
  };

  // Q3: 平行四辺形領域（独立な範囲 alpha <= s <= beta, gamma <= t <= delta）
  const sLo = rng.pick([0, 1]);
  const sHi = sLo + rng.pick([1, 2]);
  const tLo = rng.pick([0, 1]);
  const tHi = tLo + rng.pick([1, 2]);
  const paraRatio = 2 * (sHi - sLo) * (tHi - tLo); // parallelogram built on OA, OB has area 2 * triangle OAB!

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 3,
    title: '平行四辺形の存在範囲（$s,\\ t$ が独立に動く場合）',
    difficulty: '標準',
    points: 35,
    statement: `$\\triangle\\mathrm{OAB}$ があり，点 $\\mathrm{P}$ が $\\overrightarrow{\\mathrm{OP}} = s\\overrightarrow{\\mathrm{OA}} + t\\overrightarrow{\\mathrm{OB}}$ を満たす。実数 $s,\\ t$ が\n$$${sLo} \\leqq s \\leqq ${sHi}, \\qquad ${tLo} \\leqq t \\leqq ${tHi}$$\nを満たしながら動くとき，点 $\\mathrm{P}$ の存在範囲はどのような図形か。また，その面積は $\\triangle\\mathrm{OAB}$ の面積の何倍かを求めよ。`,
    finalAnswer: `2辺の長さがそれぞれ $${sHi - sLo}\\mathrm{OA},\\ ${tHi - tLo}\\mathrm{OB}$ に平行な平行四辺形の周および内部（4頂点は $(s,t)=(${sLo},${tLo}),\\ (${sHi},${tLo}),\\ (${sHi},${tHi}),\\ (${sLo},${tHi})$ に対応する点）。面積は $\\triangle\\mathrm{OAB}$ の $${paraRatio}$ 倍。`,
    strategy:
      '$s$ と $t$ の間に関係式（和の制限）がなく独立に動くときは，**平行四辺形**になります！$\\overrightarrow{\\mathrm{OA}},\\ \\overrightarrow{\\mathrm{OB}}$ が張る基本平行四辺形の面積は $\\triangle\\mathrm{OAB}$ の **2倍** であることに注意しましょう。',
    solutionSteps: [
      {
        heading: 'ステップ1：基準点からの平行移動として見やすくする',
        body: `$s' = s - ${sLo},\\ t' = t - ${tLo}$ とおくと，$0 \\leqq s' \\leqq ${sHi - sLo},\\ 0 \\leqq t' \\leqq ${tHi - tLo}$ であり，\n$$\\overrightarrow{\\mathrm{OP}} = (${sLo}\\overrightarrow{\\mathrm{OA}} + ${tLo}\\overrightarrow{\\mathrm{OB}}) + s'\\overrightarrow{\\mathrm{OA}} + t'\\overrightarrow{\\mathrm{OB}}$$\nよって，点 $\\mathrm{P}$ の存在範囲は，点 $(s,t)=(${sLo},${tLo})$ を基準として $\\overrightarrow{\\mathrm{OA}}$ 方向に幅 $${sHi - sLo}$，$\\overrightarrow{\\mathrm{OB}}$ 方向に幅 $${tHi - tLo}$ だけ張られる**平行四辺形の周および内部**である。`,
      },
      {
        heading: 'ステップ2：面積比を求める',
        body: `$\\overrightarrow{\\mathrm{OA}}$ と $\\overrightarrow{\\mathrm{OB}}$ が張る基本平行四辺形（$0 \\leqq s \\leqq 1,\\ 0 \\leqq t \\leqq 1$）の面積は $\\triangle\\mathrm{OAB}$ の **$2$ 倍**である。\n求める平行四辺形は横幅が $${sHi - sLo}$ 倍，縦幅が $${tHi - tLo}$ 倍なので，面積は $\\triangle\\mathrm{OAB}$ の\n$$2 \\times ${sHi - sLo} \\times ${tHi - tLo} = ${paraRatio} \\text{ 倍}$$`,
      },
    ],
    tipsAndPitfalls: [
      '「$\\triangle\\mathrm{OAB}$ の何倍か」を聞かれているのに，基本平行四辺形との比（$' + (sHi - sLo) * (tHi - tLo) + '$ 倍）を答えて2倍し忘れるミスが非常に多いので要注意です！',
    ],
    rubric: [
      { id: 'r1', description: '存在範囲が平行四辺形の周および内部であることを特定し，4頂点または辺の位置を示した', points: 17 },
      { id: 'r2', description: '基本平行四辺形が $\\triangle\\mathrm{OAB}$ の2倍であることを踏まえて面積比 $' + paraRatio + '$ 倍を導いた', points: 18 },
    ],
  };

  return [q1, q2, q3];
}

/* =========================================================================
 * mathC-sec09: 位置ベクトル, ベクトルと図形（空間） (4問 × 25点 = 100点)
 * ========================================================================= */
function genMathCSec09(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'mathC-sec09';
  const unitLabel = '9. 位置ベクトル, ベクトルと図形';

  // Q1: 空間内の2直線の交点（平行六面体や四面体の面内での交点）
  // Triangle OAB: D divides OA in m:n, E divides OB in p:q, find intersection P of AE and BD
  const configs1 = [
    { m: 1, n: 2, p: 2, q: 1 },
    { m: 2, n: 1, p: 1, q: 1 },
    { m: 1, n: 1, p: 1, q: 2 },
  ];
  const c1 = configs1[(roundIndex + rng.int(0, 1)) % configs1.length];
  // OD = (m/(m+n)) a, OE = (p/(p+q)) b
  // P on AE: (1-s) a + s (p/(p+q)) b
  // P on BD: t (m/(m+n)) a + (1-t) b
  // Solve: 1 - s = t * m/(m+n),  s * p/(p+q) = 1 - t
  // Let alpha = m/(m+n), beta = p/(p+q).
  // 1 - s = alpha * t, t = 1 - beta * s => 1 - s = alpha(1 - beta*s) => 1 - alpha = s(1 - alpha*beta)
  const alpha1 = frac(c1.m, c1.m + c1.n);
  const beta1 = frac(c1.p, c1.p + c1.q);
  const s1 = fDiv(fSub(1, alpha1), fSub(1, fMul(alpha1, beta1)));
  const coeffA1 = fSub(1, s1);
  const coeffB1 = fMul(s1, beta1);

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 1,
    title: '2直線の交点の位置ベクトル',
    difficulty: '基礎',
    points: 25,
    statement: `空間内に $\\triangle\\mathrm{OAB}$ があり，$\\overrightarrow{\\mathrm{OA}} = \\vec{a},\\ \\overrightarrow{\\mathrm{OB}} = \\vec{b}$ とする。辺 $\\mathrm{OA}$ を $${c1.m}:${c1.n}$ に内分する点を $\\mathrm{D}$，辺 $\\mathrm{OB}$ を $${c1.p}:${c1.q}$ に内分する点を $\\mathrm{E}$ とするとき，線分 $\\mathrm{AE}$ と線分 $\\mathrm{BD}$ の交点 $\\mathrm{P}$ の位置ベクトル $\\overrightarrow{\\mathrm{OP}}$ を $\\vec{a},\\ \\vec{b}$ で表せ。`,
    finalAnswer: `$\\overrightarrow{\\mathrm{OP}} = ${fToLatex(coeffA1)}\\vec{a} + ${fToLatex(coeffB1)}\\vec{b}$`,
    strategy:
      '交点 $\\mathrm{P}$ を「線分 $\\mathrm{AE}$ 上の点（パラメータ $s$）」と「線分 $\\mathrm{BD}$ 上の点（パラメータ $t$）」の**2通りで表し**，$\\vec{a},\\ \\vec{b}$ の1次独立性から係数比較の連立方程式を解きます。',
    solutionSteps: [
      {
        heading: 'ステップ1：$\\overrightarrow{\\mathrm{OP}}$ を $s,\\ t$ を用いて2通りで表す',
        body: `$\\overrightarrow{\\mathrm{OD}} = ${fToLatex(alpha1)}\\vec{a},\\ \\overrightarrow{\\mathrm{OE}} = ${fToLatex(beta1)}\\vec{b}$ である。\n- 点 $\\mathrm{P}$ は線分 $\\mathrm{AE}$ 上にあるので，実数 $s$ を用いて\n$$\\overrightarrow{\\mathrm{OP}} = (1-s)\\vec{a} + s\\overrightarrow{\\mathrm{OE}} = (1-s)\\vec{a} + ${fToLatex(beta1)}s\\vec{b}$$\n- 点 $\\mathrm{P}$ は線分 $\\mathrm{BD}$ 上にあるので，実数 $t$ を用いて\n$$\\overrightarrow{\\mathrm{OP}} = t\\overrightarrow{\\mathrm{OD}} + (1-t)\\vec{b} = ${fToLatex(alpha1)}t\\vec{a} + (1-t)\\vec{b}$$`,
      },
      {
        heading: 'ステップ2：1次独立性から係数比較して $s,\\ t$ を求める',
        body: `$\\vec{a} \\neq \\vec{0},\\ \\vec{b} \\neq \\vec{0}$ で $\\vec{a} \\nparallel \\vec{b}$ より，係数を比較して\n$$1 - s = ${fToLatex(alpha1)}t, \\qquad ${fToLatex(beta1)}s = 1 - t$$\n第2式より $t = 1 - ${fToLatex(beta1)}s$。これを第1式に代入して解くと，$s = ${fToLatex(s1)}$。\nしたがって，\n$$\\overrightarrow{\\mathrm{OP}} = ${fToLatex(coeffA1)}\\vec{a} + ${fToLatex(coeffB1)}\\vec{b}$$`,
      },
    ],
    tipsAndPitfalls: [
      '係数比較をする前に「$\\vec{a} \\neq \\vec{0},\\ \\vec{b} \\neq \\vec{0},\\ \\vec{a} \\nparallel \\vec{b}$ より（1次独立性）」と一言断るのが記述答案のマナーです！',
    ],
    rubric: [
      { id: 'r1', description: '$\\overrightarrow{\\mathrm{OP}}$ を2つのパラメータ $s,\\ t$ で正しく2通りに表した', points: 9 },
      { id: 'r2', description: '1次独立性より連立方程式を立て，$s = ' + fToLatex(s1) + '$ を求めた', points: 9 },
      { id: 'r3', description: '最終結果 $\\overrightarrow{\\mathrm{OP}} = ' + fToLatex(coeffA1) + '\\vec{a} + ' + fToLatex(coeffB1) + '\\vec{b}$ を正確に導いた', points: 7 },
    ],
  };

  // Q2: 共面条件（4点が同一平面上にあるための z 座標 k の決定）
  // A=(1,0,0), B=(0,2,0), C=(0,0,3) -> plane x + y/2 + z/3 = 1 -> 6x + 3y + 2z = 6
  // Or pick A, B, C and s, t, u with s+t+u=1 so P = sA + tB + uC has clean integer coords!
  const configs2 = [
    { A: [1, 0, 1], B: [2, 1, 0], C: [0, 2, 1], s: 1, t: 1, u: -1 }, // P = (3, -1, 0)
    { A: [1, 1, 0], B: [0, 2, 1], C: [2, 0, 1], s: 2, t: -1, u: 0 }, // wait u!=0 better: s=1, t=-1, u=1 -> P=(3,-1,0)
    { A: [1, 2, 0], B: [2, 0, 1], C: [0, 1, 2], s: -1, t: 1, u: 1 }, // P = (1, -1, 3)
  ];
  const cfg2List = [
    { A: [1, 0, 1] as [number, number, number], B: [2, 1, 0] as [number, number, number], C: [0, 2, 1] as [number, number, number], s: 1, t: 1, u: -1 },
    { A: [1, 1, 0] as [number, number, number], B: [0, 2, 1] as [number, number, number], C: [3, 0, 1] as [number, number, number], s: 1, t: -1, u: 1 },
    { A: [1, 2, 0] as [number, number, number], B: [2, 0, 1] as [number, number, number], C: [0, 1, 2] as [number, number, number], s: -1, t: 1, u: 1 },
  ];
  void configs2;
  const c2 = cfg2List[(roundIndex + rng.int(0, 1)) % cfg2List.length];
  const P2: [number, number, number] = [
    c2.s * c2.A[0] + c2.t * c2.B[0] + c2.u * c2.C[0],
    c2.s * c2.A[1] + c2.t * c2.B[1] + c2.u * c2.C[1],
    c2.s * c2.A[2] + c2.t * c2.B[2] + c2.u * c2.C[2],
  ];
  const AB2: [number, number, number] = [c2.B[0] - c2.A[0], c2.B[1] - c2.A[1], c2.B[2] - c2.A[2]];
  const AC2: [number, number, number] = [c2.C[0] - c2.A[0], c2.C[1] - c2.A[1], c2.C[2] - c2.A[2]];
  const AP2x = P2[0] - c2.A[0];
  const AP2y = P2[1] - c2.A[1];

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 2,
    title: '共面条件（4点が同一平面上にある条件）',
    difficulty: '標準',
    points: 25,
    statement: `空間の4点 $\\mathrm{A}${vec3Latex(c2.A)},\\ \\mathrm{B}${vec3Latex(c2.B)},\\ \\mathrm{C}${vec3Latex(c2.C)},\\ \\mathrm{P}(${P2[0]},\\ ${P2[1]},\\ k)$ が同一平面上にあるとき，定数 $k$ の値を求めよ。`,
    finalAnswer: `$k = ${P2[2]}$`,
    strategy:
      '点 $\\mathrm{P}$ が3点 $\\mathrm{A, B, C}$ の定める平面上にあるための必要十分条件は，実数 $p,\\ q$ が存在して $\\overrightarrow{\\mathrm{AP}} = p\\overrightarrow{\\mathrm{AB}} + q\\overrightarrow{\\mathrm{AC}}$（共面条件）を満たすことです。$x,\\ y$ 成分から $p,\\ q$ を求め，$z$ 成分に代入すれば $k$ が求まります！',
    solutionSteps: [
      {
        heading: 'ステップ1：ベクトル $\\overrightarrow{\\mathrm{AB}},\\ \\overrightarrow{\\mathrm{AC}},\\ \\overrightarrow{\\mathrm{AP}}$ を成分表示する',
        body: `$$\\overrightarrow{\\mathrm{AB}} = ${vec3Latex(AB2)}, \\quad \\overrightarrow{\\mathrm{AC}} = ${vec3Latex(AC2)}, \\quad \\overrightarrow{\\mathrm{AP}} = (${AP2x},\\ ${AP2y},\\ k - ${c2.A[2]})$$`,
      },
      {
        heading: 'ステップ2：共面条件 $\\overrightarrow{\\mathrm{AP}} = p\\overrightarrow{\\mathrm{AB}} + q\\overrightarrow{\\mathrm{AC}}$ を成分比較する',
        body: `4点が同一平面上にあるので，実数 $p,\\ q$ を用いて $\\overrightarrow{\\mathrm{AP}} = p\\overrightarrow{\\mathrm{AB}} + q\\overrightarrow{\\mathrm{AC}}$ と表せる。\n$x,\\ y$ 成分を比較すると，\n$$\\begin{cases} ${linearComboLatex([[AB2[0], 'p'], [AC2[0], 'q']])} = ${AP2x} \\\\ ${linearComboLatex([[AB2[1], 'p'], [AC2[1], 'q']])} = ${AP2y} \\end{cases}$$\nこれを解くと，$p = ${c2.t},\\ q = ${c2.u}$。`,
      },
      {
        heading: 'ステップ3：$z$ 成分から $k$ を求める',
        body: `$z$ 成分を比較すると，\n$$k - ${c2.A[2]} = ${AB2[2]} \\cdot (${c2.t}) + ${AC2[2]} \\cdot (${c2.u}) = ${P2[2] - c2.A[2]} \\implies k = ${P2[2]}$$`,
      },
    ],
    tipsAndPitfalls: [
      '「$\\overrightarrow{\\mathrm{OP}} = s\\overrightarrow{\\mathrm{OA}} + t\\overrightarrow{\\mathrm{OB}} + u\\overrightarrow{\\mathrm{OC}}$ かつ $s+t+u=1$」でも解けますが，始点を $\\mathrm{A}$ に揃える $\\overrightarrow{\\mathrm{AP}} = p\\overrightarrow{\\mathrm{AB}} + q\\overrightarrow{\\mathrm{AC}}$ の方が未知数が2つで済むので圧倒的に速いです。',
    ],
    rubric: [
      { id: 'r1', description: '共面条件 $\\overrightarrow{\\mathrm{AP}} = p\\overrightarrow{\\mathrm{AB}} + q\\overrightarrow{\\mathrm{AC}}$ を正しく立式した', points: 8 },
      { id: 'r2', description: '$x,\\ y$ 成分の連立方程式を解き，$p = ' + c2.t + ',\\ q = ' + c2.u + '$ を求めた', points: 10 },
      { id: 'r3', description: '$z$ 成分より $k = ' + P2[2] + '$ を正確に導いた', points: 7 },
    ],
  };

  // Q3: 直線と平面の交点の位置ベクトル（四面体 OABC）
  // M divides OA in 1:m, N divides OB in 1:n, L is midpoint of OC (1:1) -> Actually classic:
  // G is centroid of ABC -> OG = (a+b+c)/3. Find intersection P of line OG with plane DEF where OD = r1 a, OE = r2 b, OF = r3 c!
  const configs3 = [
    { d: 2, e: 3, f: 6 }, // 1/d + 1/e + 1/f? Wait: OP = k(a+b+c)/3 = (k/3) a + (k/3) b + (k/3) c
    // Express in OD = a/d, OE = b/e, OF = c/f => OP = (kd/3) OD + (ke/3) OE + (kf/3) OF
    // On plane DEF <=> kd/3 + ke/3 + kf/3 = 1 <=> k = 3 / (d + e + f)!
    { d: 2, e: 2, f: 3 }, // k = 3/7 -> OP = (a+b+c)/7
    { d: 1, e: 2, f: 3 }, // k = 3/6 = 1/2 -> OP = (a+b+c)/6
    { d: 2, e: 3, f: 4 }, // k = 3/9 = 1/3 -> OP = (a+b+c)/9
  ];
  const c3 = configs3[(roundIndex + rng.int(0, 1)) % configs3.length];
  const sum3 = c3.d + c3.e + c3.f;
  const kFrac3 = frac(3, sum3);
  const coeff3 = frac(1, sum3);

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 3,
    title: '四面体における直線と平面の交点の位置ベクトル',
    difficulty: '標準',
    points: 25,
    statement: `四面体 $\\mathrm{OABC}$ において，$\\overrightarrow{\\mathrm{OA}} = \\vec{a},\\ \\overrightarrow{\\mathrm{OB}} = \\vec{b},\\ \\overrightarrow{\\mathrm{OC}} = \\vec{c}$ とする。$\\overrightarrow{\\mathrm{OD}} = \\frac{1}{${c3.d}}\\vec{a},\\ \\overrightarrow{\\mathrm{OE}} = \\frac{1}{${c3.e}}\\vec{b},\\ \\overrightarrow{\\mathrm{OF}} = \\frac{1}{${c3.f}}\\vec{c}$ と定め，$\\triangle\\mathrm{ABC}$ の重心を $\\mathrm{G}$ とするとき，直線 $\\mathrm{OG}$ と平面 $\\mathrm{DEF}$ の交点 $\\mathrm{P}$ の位置ベクトル $\\overrightarrow{\\mathrm{OP}}$ を $\\vec{a},\\ \\vec{b},\\ \\vec{c}$ で表せ。`,
    finalAnswer: `$\\overrightarrow{\\mathrm{OP}} = ${fToLatex(coeff3)}(\\vec{a} + \\vec{b} + \\vec{c})$`,
    strategy:
      '「直線 $\\mathrm{OG}$ 上にある $\\implies \\overrightarrow{\\mathrm{OP}} = k\\overrightarrow{\\mathrm{OG}}$」とおき，それを**平面 $\\mathrm{DEF}$ の基準ベクトル $\\overrightarrow{\\mathrm{OD}},\\ \\overrightarrow{\\mathrm{OE}},\\ \\overrightarrow{\\mathrm{OF}}$ で書き直して係数和 $= 1$** を使うのが空間ベクトルの黄金パターンです！',
    solutionSteps: [
      {
        heading: 'ステップ1：点 $\\mathrm{P}$ が直線 $\\mathrm{OG}$ 上にある条件で表す',
        body: `重心 $\\mathrm{G}$ について $\\overrightarrow{\\mathrm{OG}} = \\frac{1}{3}(\\vec{a} + \\vec{b} + \\vec{c})$。\n点 $\\mathrm{P}$ は直線 $\\mathrm{OG}$ 上にあるので，実数 $k$ を用いて\n$$\\overrightarrow{\\mathrm{OP}} = k\\overrightarrow{\\mathrm{OG}} = \\frac{k}{3}\\vec{a} + \\frac{k}{3}\\vec{b} + \\frac{k}{3}\\vec{c}$$`,
      },
      {
        heading: 'ステップ2：$\\overrightarrow{\\mathrm{OD}},\\ \\overrightarrow{\\mathrm{OE}},\\ \\overrightarrow{\\mathrm{OF}}$ に書き換えて係数和 $= 1$ を使う',
        body: `$\\vec{a} = ${c3.d}\\overrightarrow{\\mathrm{OD}},\\ \\vec{b} = ${c3.e}\\overrightarrow{\\mathrm{OE}},\\ \\vec{c} = ${c3.f}\\overrightarrow{\\mathrm{OF}}$ を代入すると，\n$$\\overrightarrow{\\mathrm{OP}} = \\frac{${c3.d}k}{3}\\overrightarrow{\\mathrm{OD}} + \\frac{${c3.e}k}{3}\\overrightarrow{\\mathrm{OE}} + \\frac{${c3.f}k}{3}\\overrightarrow{\\mathrm{OF}}$$\n点 $\\mathrm{P}$ が平面 $\\mathrm{DEF}$ 上にある条件より，係数の和が $1$ なので，\n$$\\frac{${c3.d}k}{3} + \\frac{${c3.e}k}{3} + \\frac{${c3.f}k}{3} = 1 \\implies \\frac{${sum3}k}{3} = 1 \\implies k = ${fToLatex(kFrac3)}$$`,
      },
      {
        heading: 'ステップ3：$\\overrightarrow{\\mathrm{OP}}$ を求める',
        body: `$$\\overrightarrow{\\mathrm{OP}} = ${fToLatex(kFrac3)} \\cdot \\frac{1}{3}(\\vec{a} + \\vec{b} + \\vec{c}) = ${fToLatex(coeff3)}(\\vec{a} + \\vec{b} + \\vec{c})$$`,
      },
    ],
    tipsAndPitfalls: [
      '「$\\vec{a}, \\vec{b}, \\vec{c}$ の係数和が $1$」ではなく，「平面 $\\mathrm{DEF}$ を張る $\\overrightarrow{\\mathrm{OD}}, \\overrightarrow{\\mathrm{OE}}, \\overrightarrow{\\mathrm{OF}}$ の係数和が $1$」である点に注意しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '$\\overrightarrow{\\mathrm{OP}} = \\frac{k}{3}(\\vec{a}+\\vec{b}+\\vec{c})$ と正しくおいた', points: 7 },
      { id: 'r2', description: '$\\overrightarrow{\\mathrm{OD}},\\ \\overrightarrow{\\mathrm{OE}},\\ \\overrightarrow{\\mathrm{OF}}$ に書き換えて係数和 $= 1$ の方程式を立てた', points: 10 },
      { id: 'r3', description: '$k = ' + fToLatex(kFrac3) + '$ を求め，$\\overrightarrow{\\mathrm{OP}} = ' + fToLatex(coeff3) + '(\\vec{a}+\\vec{b}+\\vec{c})$ を導いた', points: 8 },
    ],
  };

  // Q4: 原点から平面に下ろした垂線の足（座標空間での内積条件）
  // Choose A=(a,0,0), B=(0,b,0), C=(0,0,c) -> clean orthogonal axes!
  // Plane ABC: x/a + y/b + z/c = 1. Normal n = (1/a, 1/b, 1/c).
  // Choose (a, b, c) such that a=b=c=k (super clean!) or (2, 2, 1) -> n=(1, 1, 2), |n|^2 = 6!
  const configs4 = [
    { a: 2, b: 2, c: 1, nx: 1, ny: 1, nz: 2, d: 2 }, // x + y + 2z = 2 -> OH = t(1,1,2), 6t=2 => t=1/3, H=(1/3,1/3,2/3), |OH|=2/sqrt(6)=sqrt(6)/3
    { a: 3, b: 3, c: 3, nx: 1, ny: 1, nz: 1, d: 3 }, // x + y + z = 3 -> H=(1,1,1), |OH|=sqrt(3)
    { a: 6, b: 3, c: 2, nx: 1, ny: 2, nz: 3, d: 6 }, // x + 2y + 3z = 6 -> 14t=6 => t=3/7, H=(3/7,6/7,9/7)
  ];
  const c4 = configs4[(roundIndex + rng.int(0, 1)) % configs4.length];
  const nSq4 = c4.nx ** 2 + c4.ny ** 2 + c4.nz ** 2;
  const t4 = frac(c4.d, nSq4);
  const H4 = [fMul(t4, c4.nx), fMul(t4, c4.ny), fMul(t4, c4.nz)] as const;
  const dist4 = rationalizedSqrtFracLatex(c4.d, nSq4);

  const q4: MockTestQuestion = {
    id: `${unitId}-q4-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 4,
    title: '原点から平面 $\\mathrm{ABC}$ に下ろした垂線の足と長さ',
    difficulty: '応用',
    points: 25,
    statement: `座標空間の3点 $\\mathrm{A}(${c4.a},\\ 0,\\ 0),\\ \\mathrm{B}(0,\\ ${c4.b},\\ 0),\\ \\mathrm{C}(0,\\ 0,\\ ${c4.c})$ が定める平面 $\\mathrm{ABC}$ に，原点 $\\mathrm{O}$ から垂線 $\\mathrm{OH}$ を下ろす。点 $\\mathrm{H}$ の座標と線分 $\\mathrm{OH}$ の長さを求めよ。`,
    finalAnswer: `$\\mathrm{H}${vec3Latex(H4)}$，$\\mathrm{OH} = ${dist4}$`,
    strategy:
      '垂線の足 $\\mathrm{H}$ は「① $\\overrightarrow{\\mathrm{OH}} \\perp \\overrightarrow{\\mathrm{AB}}$ かつ $\\overrightarrow{\\mathrm{OH}} \\perp \\overrightarrow{\\mathrm{AC}}$（内積 $= 0$）」「② 点 $\\mathrm{H}$ は平面 $\\mathrm{ABC}$ 上にある（共面条件 $s+t+u=1$）」の2条件で一意に決まります！',
    solutionSteps: [
      {
        heading: 'ステップ1：垂直条件（内積 $= 0$）から $\\overrightarrow{\\mathrm{OH}}$ の方向を絞る',
        body: `$\\mathrm{H}(x,\\ y,\\ z)$ とおく。$\\overrightarrow{\\mathrm{AB}} = (-${c4.a},\\ ${c4.b},\\ 0),\\ \\overrightarrow{\\mathrm{AC}} = (-${c4.a},\\ 0,\\ ${c4.c})$。\n$\\overrightarrow{\\mathrm{OH}} \\cdot \\overrightarrow{\\mathrm{AB}} = 0$ より $-${c4.a}x + ${c4.b}y = 0 \\implies ${c4.a}x = ${c4.b}y$。\n$\\overrightarrow{\\mathrm{OH}} \\cdot \\overrightarrow{\\mathrm{AC}} = 0$ より $-${c4.a}x + ${c4.c}z = 0 \\implies ${c4.a}x = ${c4.c}z$。\nよって実数 $t$ を用いて $(x,\\ y,\\ z) = (${c4.nx}t,\\ ${c4.ny}t,\\ ${c4.nz}t)$ と表せる。`,
      },
      {
        heading: 'ステップ2：共面条件から $t$ を求める',
        body: `点 $\\mathrm{H}$ が平面 $\\mathrm{ABC}$ 上にあるとき，$\\overrightarrow{\\mathrm{OH}} = \\frac{x}{${c4.a}}\\overrightarrow{\\mathrm{OA}} + \\frac{y}{${c4.b}}\\overrightarrow{\\mathrm{OB}} + \\frac{z}{${c4.c}}\\overrightarrow{\\mathrm{OC}}$ の係数和が $1$ なので，\n$$\\frac{x}{${c4.a}} + \\frac{y}{${c4.b}} + \\frac{z}{${c4.c}} = 1 \\implies ${linearComboLatex([[c4.nx, 'x'], [c4.ny, 'y'], [c4.nz, 'z']])} = ${c4.d}$$\n$(${c4.nx}t,\\ ${c4.ny}t,\\ ${c4.nz}t)$ を代入して $${nSq4}t = ${c4.d} \\implies t = ${fToLatex(t4)}$。`,
      },
      {
        heading: 'ステップ3：点 $\\mathrm{H}$ の座標と $\\mathrm{OH}$ の長さを求める',
        body: `$$\\mathrm{H}${vec3Latex(H4)}$$\n$$\\mathrm{OH} = |t|\\sqrt{${c4.nx}^2 + ${c4.ny}^2 + ${c4.nz}^2} = ${fToLatex(t4)} \\cdot \\sqrt{${nSq4}} = ${dist4}$$`,
      },
    ],
    tipsAndPitfalls: [
      '軸上の3点 $(a,0,0), (0,b,0), (0,0,c)$ を通る平面の方程式が $\\frac{x}{a}+\\frac{y}{b}+\\frac{z}{c}=1$ になることを知っていると，検算が一瞬でできます。',
    ],
    rubric: [
      { id: 'r1', description: '$\\overrightarrow{\\mathrm{OH}} \\cdot \\overrightarrow{\\mathrm{AB}} = 0$ および $\\overrightarrow{\\mathrm{OH}} \\cdot \\overrightarrow{\\mathrm{AC}} = 0$ を立式した', points: 8 },
      { id: 'r2', description: '共面条件と連立して $\\mathrm{H}' + vec3Latex(H4) + '$ を正しく求めた', points: 10 },
      { id: 'r3', description: '長さ $\\mathrm{OH} = ' + dist4 + '$ を有理化まで正確に計算した', points: 7 },
    ],
  };

  return [q1, q2, q3, q4];
}

/* =========================================================================
 * mathC-sec10: 座標空間の図形 (4問 × 25点 = 100点)
 * ========================================================================= */
function genMathCSec10(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'mathC-sec10';
  const unitLabel = '10. 座標空間の図形';

  // Q1: 空間の分点（内分・外分）と2点間の距離
  const configs1 = [
    { A: [1, -2, 3], B: [4, 4, -3], m: 1, n: 2 }, // P=(2, 0, 1), Q=(-2, -8, 9)
    { A: [-1, 2, 1], B: [5, -4, 7], m: 2, n: 1 }, // P=(3, -2, 5), Q=(11, -10, 13)
    { A: [2, 1, -2], B: [-2, 5, 6], m: 1, n: 3 }, // P=(1, 2, 0)
  ];
  const c1 = configs1[(roundIndex + rng.int(0, 1)) % configs1.length];
  const P1: [number, number, number] = [
    (c1.n * c1.A[0] + c1.m * c1.B[0]) / (c1.m + c1.n),
    (c1.n * c1.A[1] + c1.m * c1.B[1]) / (c1.m + c1.n),
    (c1.n * c1.A[2] + c1.m * c1.B[2]) / (c1.m + c1.n),
  ];
  const distSq1 =
    (c1.B[0] - c1.A[0]) ** 2 +
    (c1.B[1] - c1.A[1]) ** 2 +
    (c1.B[2] - c1.A[2]) ** 2;
  const distAB1 = sqrtLatex(distSq1);

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 1,
    title: '空間の内分点の座標と2点間の距離',
    difficulty: '基礎',
    points: 25,
    statement: `座標空間の2点 $\\mathrm{A}${vec3Latex(c1.A as [number, number, number])},\\ \\mathrm{B}${vec3Latex(c1.B as [number, number, number])}$ について，次の値を求めよ。\n(1) 線分 $\\mathrm{AB}$ を $${c1.m}:${c1.n}$ に内分する点 $\\mathrm{P}$ の座標\n(2) 2点 $\\mathrm{A},\\ \\mathrm{B}$ 間の距離 $\\mathrm{AB}$`,
    finalAnswer: `(1) $\\mathrm{P}${vec3Latex(P1)}$　(2) $\\mathrm{AB} = ${distAB1}$`,
    strategy:
      '空間座標でも内分点の公式 $\\frac{nA + mB}{m+n}$ と距離の公式 $\\sqrt{(x_2-x_1)^2+(y_2-y_1)^2+(z_2-z_1)^2}$ は平面とまったく同じ形で $z$ 成分が増えるだけです。$m$ と $n$ のたすき掛けを間違えないように注意しましょう。',
    solutionSteps: [
      {
        heading: 'ステップ1：内分点 $\\mathrm{P}$ の座標を求める',
        body: `$$\\mathrm{P}\\left(\\frac{${c1.n}\\cdot(${c1.A[0]}) + ${c1.m}\\cdot(${c1.B[0]})}{${c1.m + c1.n}},\\ \\frac{${c1.n}\\cdot(${c1.A[1]}) + ${c1.m}\\cdot(${c1.B[1]})}{${c1.m + c1.n}},\\ \\frac{${c1.n}\\cdot(${c1.A[2]}) + ${c1.m}\\cdot(${c1.B[2]})}{${c1.m + c1.n}}\\right) = ${vec3Latex(P1)}$$`,
      },
      {
        heading: 'ステップ2：距離 $\\mathrm{AB}$ を求める',
        body: `$$\\mathrm{AB} = \\sqrt{(${c1.B[0]}-(${c1.A[0]}))^2 + (${c1.B[1]}-(${c1.A[1]}))^2 + (${c1.B[2]}-(${c1.A[2]}))^2} = \\sqrt{${distSq1}} = ${distAB1}$$`,
      },
    ],
    tipsAndPitfalls: [
      '$m:n$ に内分するとき，$\\mathrm{A}$ 側に掛けるのは **$n$**，$\\mathrm{B}$ 側に掛けるのは **$m$** です（近い方の点に大きい比が掛かるイメージで確認）。',
    ],
    rubric: [
      { id: 'r1', description: '(1) 内分点 $\\mathrm{P}' + vec3Latex(P1) + '$ の3成分をすべて正確に求めた', points: 13 },
      { id: 'r2', description: '(2) 距離 $\\mathrm{AB} = ' + distAB1 + '$ を根号の整理まで正確に求めた', points: 12 },
    ],
  };

  // Q2: 直径の両端から球面の方程式を求める
  const configs2 = [
    { A: [1, -3, 2], B: [5, 1, -2] },   // center (3, -1, 0), r^2 = 4+4+4 = 12
    { A: [-2, 1, 4], B: [4, 5, -2] },   // center (1, 3, 1), r^2 = 9+4+9 = 22
    { A: [0, -2, 1], B: [4, 2, 5] },    // center (2, 0, 3), r^2 = 4+4+4 = 12
  ];
  const c2 = configs2[(roundIndex + rng.int(0, 1)) % configs2.length];
  const center2: [number, number, number] = [
    (c2.A[0] + c2.B[0]) / 2,
    (c2.A[1] + c2.B[1]) / 2,
    (c2.A[2] + c2.B[2]) / 2,
  ];
  const rSq2 =
    (c2.A[0] - center2[0]) ** 2 +
    (c2.A[1] - center2[1]) ** 2 +
    (c2.A[2] - center2[2]) ** 2;
  const termX2 = center2[0] === 0 ? 'x^2' : `(x ${center2[0] > 0 ? '-' : '+'} ${Math.abs(center2[0])})^2`;
  const termY2 = center2[1] === 0 ? 'y^2' : `(y ${center2[1] > 0 ? '-' : '+'} ${Math.abs(center2[1])})^2`;
  const termZ2 = center2[2] === 0 ? 'z^2' : `(z ${center2[2] > 0 ? '-' : '+'} ${Math.abs(center2[2])})^2`;
  const sphereEq2 = `${termX2} + ${termY2} + ${termZ2} = ${rSq2}`;

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 2,
    title: '直径の両端が与えられた球面の方程式',
    difficulty: '基礎',
    points: 25,
    statement: `2点 $\\mathrm{A}${vec3Latex(c2.A as [number, number, number])},\\ \\mathrm{B}${vec3Latex(c2.B as [number, number, number])}$ を直径の両端とする球面の方程式を求めよ。`,
    finalAnswer: `$${sphereEq2}$`,
    strategy:
      '直径の両端が分かっているときは，「中心 $=$ 線分 $\\mathrm{AB}$ の中点」「半径 $r =$ 中心と点 $\\mathrm{A}$ の距離」で求めるのが最も確実です。',
    solutionSteps: [
      {
        heading: 'ステップ1：中心の座標（中点）を求める',
        body: `線分 $\\mathrm{AB}$ の中点 $\\mathrm{M}$ が球面の中心なので，\n$$\\mathrm{M}\\left(\\frac{${c2.A[0]}+(${c2.B[0]})}{2},\\ \\frac{${c2.A[1]}+(${c2.B[1]})}{2},\\ \\frac{${c2.A[2]}+(${c2.B[2]})}{2}\\right) = ${vec3Latex(center2)}$$`,
      },
      {
        heading: 'ステップ2：半径の2乗 $r^2$ を求めて球面の方程式を書く',
        body: `$$r^2 = \\mathrm{MA}^2 = (${c2.A[0]}-(${center2[0]}))^2 + (${c2.A[1]}-(${center2[1]}))^2 + (${c2.A[2]}-(${center2[2]}))^2 = ${rSq2}$$\nよって求める球面の方程式は，\n$$${sphereEq2}$$`,
      },
    ],
    tipsAndPitfalls: [
      '右辺は半径 $r$ ではなく **$r^2$** です！また直径 $\\mathrm{AB}$ の2乗をそのまま右辺に書かないよう注意しましょう（半径は直径の半分なので $r^2 = \\frac{1}{4}\\mathrm{AB}^2$）。',
    ],
    rubric: [
      { id: 'r1', description: '中心（中点）の座標 $' + vec3Latex(center2) + '$ を正しく求めた', points: 10 },
      { id: 'r2', description: '半径の2乗 $r^2 = ' + rSq2 + '$ を正しく計算した', points: 8 },
      { id: 'r3', description: '球面の方程式 $' + sphereEq2 + '$ を正しく記述した', points: 7 },
    ],
  };

  // Q3: 球面と座標平面（xy平面）が交わってできる円の中心と半径
  const configs3 = [
    { cx: 2, cy: -1, cz: 3, r: 5 },  // z=0 -> r_circle = sqrt(25-9) = 4
    { cx: -1, cy: 2, cz: 4, r: 5 },  // z=0 -> r_circle = 3
    { cx: 1, cy: 3, cz: -5, r: 13 }, // z=0 -> r_circle = 12 -> scale might be big; use cz=-3, r=5 -> 4, or cz=2, r=3 -> sqrt(5)
    { cx: 2, cy: 1, cz: -4, r: 5 },  // z=0 -> r_circle = 3
  ];
  const c3 = configs3[(roundIndex + rng.int(0, 1)) % configs3.length];
  const rCircleSq = c3.r * c3.r - c3.cz * c3.cz;
  const rCircleStr = sqrtLatex(rCircleSq);

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 3,
    title: '球面と座標平面が交わってできる円',
    difficulty: '標準',
    points: 25,
    statement: `球面 $(x ${c3.cx > 0 ? '-' : '+'} ${Math.abs(c3.cx)})^2 + (y ${c3.cy > 0 ? '-' : '+'} ${Math.abs(c3.cy)})^2 + (z ${c3.cz > 0 ? '-' : '+'} ${Math.abs(c3.cz)})^2 = ${c3.r * c3.r}$ と $xy$ 平面が交わってできる円の中心の座標と半径を求めよ。`,
    finalAnswer: `中心 $(${c3.cx},\\ ${c3.cy},\\ 0)$，半径 $${rCircleStr}$`,
    strategy:
      '$xy$ 平面の方程式は **$z = 0$** です。球面の方程式に $z = 0$ を代入して整理するだけで，切り口の円の方程式がそのまま出てきます！',
    solutionSteps: [
      {
        heading: 'ステップ1：$z = 0$ を球面の方程式に代入する',
        body: `$xy$ 平面上では $z = 0$ なので，球面の方程式に $z = 0$ を代入すると，\n$$(x ${c3.cx > 0 ? '-' : '+'} ${Math.abs(c3.cx)})^2 + (y ${c3.cy > 0 ? '-' : '+'} ${Math.abs(c3.cy)})^2 + (${-c3.cz})^2 = ${c3.r * c3.r}$$\n$$(x ${c3.cx > 0 ? '-' : '+'} ${Math.abs(c3.cx)})^2 + (y ${c3.cy > 0 ? '-' : '+'} ${Math.abs(c3.cy)})^2 = ${c3.r * c3.r} - ${c3.cz * c3.cz} = ${rCircleSq}$$`,
      },
      {
        heading: 'ステップ2：中心の座標と半径を読み取る',
        body: `これは $xy$ 平面（$z = 0$）上において，中心 **$(${c3.cx},\\ ${c3.cy},\\ 0)$**，半径 **$\\sqrt{${rCircleSq}} = ${rCircleStr}$** の円を表す。`,
      },
    ],
    tipsAndPitfalls: [
      '空間内の点なので，中心の座標は $(x, y)$ ではなく $z = 0$ まで含めた3成分 **$( ' + c3.cx + ', ' + c3.cy + ', 0)$** で答えるのがポイントです！',
    ],
    rubric: [
      { id: 'r1', description: '$xy$ 平面が $z=0$ であることを用いて球面の式に代入した', points: 8 },
      { id: 'r2', description: '中心の座標を3成分で $( ' + c3.cx + ', ' + c3.cy + ', 0)$ と正しく答えた', points: 9 },
      { id: 'r3', description: '半径 $' + rCircleStr + '$ を正確に計算した', points: 8 },
    ],
    interactiveVisual: {
      type: 'vector_3d',
      title: '球面と xy 平面の交わり（切り口の円）',
      showAxes: true,
      scale: 8,
      points: [
        { name: 'C', coord: [`${c3.cx}`, `${c3.cy}`, `${c3.cz}`], color: 'primary' },
        { name: 'H', coord: [`${c3.cx}`, `${c3.cy}`, '0'], color: 'danger' },
      ],
      segments: [{ from: 'C', to: 'H', dashed: true, color: 'muted' }],
      spheres: [{ center: [`${c3.cx}`, `${c3.cy}`, `${c3.cz}`], radius: `${c3.r}`, color: 'primary' }],
      circles: [
        {
          center: [`${c3.cx}`, `${c3.cy}`, '0'],
          normal: ['0', '0', '1'],
          radius: `${Math.sqrt(rCircleSq)}`,
          color: 'danger',
        },
      ],
    },
  };

  // Q4: 一般形の平方完成と球面上の点と原点との最大・最小距離
  const configs4 = [
    { cx: 1, cy: 2, cz: 2, r: 2 },   // OC = 3, max = 5, min = 1
    { cx: 2, cy: -1, cz: 2, r: 1 },  // OC = 3, max = 4, min = 2
    { cx: 2, cy: 3, cz: 6, r: 3 },   // OC = 7, max = 10, min = 4
  ];
  const c4 = configs4[(roundIndex + rng.int(0, 1)) % configs4.length];
  const oc4 = Math.round(Math.sqrt(c4.cx ** 2 + c4.cy ** 2 + c4.cz ** 2));
  const dConst4 = c4.cx ** 2 + c4.cy ** 2 + c4.cz ** 2 - c4.r ** 2;
  const genEq4 = `x^2 + y^2 + z^2 ${linearComboLatex([[-2 * c4.cx, 'x'], [-2 * c4.cy, 'y'], [-2 * c4.cz, 'z'], [dConst4, '']]).replace(/^(?!-)/, '+ ')} = 0`;

  const q4: MockTestQuestion = {
    id: `${unitId}-q4-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 4,
    title: '球面の一般形の平方完成と最大・最小距離',
    difficulty: '標準',
    points: 25,
    statement: `球面 $S : ${genEq4}$ について，次の問いに答えよ。\n(1) 球面 $S$ の中心 $\\mathrm{C}$ の座標と半径 $r$ を求めよ。\n(2) 球面 $S$ 上の点 $\\mathrm{P}$ と原点 $\\mathrm{O}$ の距離 $\\mathrm{OP}$ の最大値と最小値を求めよ。`,
    finalAnswer: `(1) 中心 $\\mathrm{C}(${c4.cx},\\ ${c4.cy},\\ ${c4.cz})$，半径 $r = ${c4.r}$　(2) 最大値 $${oc4 + c4.r}$，最小値 $${oc4 - c4.r}$`,
    strategy:
      'まず $x,\\ y,\\ z$ それぞれを平方完成して中心 $\\mathrm{C}$ と半径 $r$ を求めます。球面外の点 $\\mathrm{O}$ と球面上の点 $\\mathrm{P}$ の距離は，中心との距離 $\\mathrm{OC}$ に半径 $r$ を足し引きした $\\mathrm{OC} \\pm r$ で最大・最小をとります。',
    solutionSteps: [
      {
        heading: 'ステップ1：平方完成して中心と半径を求める',
        body: `$$(x ${c4.cx > 0 ? '-' : '+'} ${Math.abs(c4.cx)})^2 + (y ${c4.cy > 0 ? '-' : '+'} ${Math.abs(c4.cy)})^2 + (z ${c4.cz > 0 ? '-' : '+'} ${Math.abs(c4.cz)})^2 = ${c4.cx ** 2} + ${c4.cy ** 2} + ${c4.cz ** 2} - (${dConst4}) = ${c4.r * c4.r}$$\nよって，中心は $\\mathrm{C}(${c4.cx},\\ ${c4.cy},\\ ${c4.cz})$，半径は $r = ${c4.r}$。`,
      },
      {
        heading: 'ステップ2：中心との距離 $\\mathrm{OC}$ から最大値・最小値を求める',
        body: `$$\\mathrm{OC} = \\sqrt{(${c4.cx})^2 + (${c4.cy})^2 + (${c4.cz})^2} = \\sqrt{${oc4 * oc4}} = ${oc4}$$\n$\\mathrm{OC} = ${oc4} > r = ${c4.r}$ なので原点 $\\mathrm{O}$ は球面 $S$ の外部にある。\nしたがって，\n- 最大値：$\\mathrm{OC} + r = ${oc4} + ${c4.r} = ${oc4 + c4.r}$\n- 最小値：$\\mathrm{OC} - r = ${oc4} - ${c4.r} = ${oc4 - c4.r}$`,
      },
    ],
    tipsAndPitfalls: [
      '平方完成のとき，左辺で引いた定数項（$a^2+b^2+c^2$）を右辺へ移項する際の符号ミスに注意しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '(1) 平方完成により中心 $(' + c4.cx + ', ' + c4.cy + ', ' + c4.cz + ')$ と半径 $' + c4.r + '$ を正確に求めた', points: 13 },
      { id: 'r2', description: '(2) $\\mathrm{OC} = ' + oc4 + '$ を計算した', points: 6 },
      { id: 'r3', description: '(2) 最大値 $' + (oc4 + c4.r) + '$，最小値 $' + (oc4 - c4.r) + '$ を正しく求めた', points: 6 },
    ],
  };

  return [q1, q2, q3, q4];
}

/* =========================================================================
 * mathC-sec11: [発展] 平面の方程式, 直線の方程式 (4問 × 25点 = 100点)
 * ========================================================================= */
function genMathCSec11(rng: Rng, roundIndex: number): MockTestQuestion[] {
  const unitId = 'mathC-sec11';
  const unitLabel = '11. [発展] 平面の方程式, 直線の方程式';

  // Q1: 1点と法線ベクトルから平面の方程式を求める
  const configs1 = [
    { P: [1, -2, 3], n: [2, 1, -1] },
    { P: [2, 1, -1], n: [1, -3, 2] },
    { P: [-1, 3, 2], n: [3, 2, -1] },
  ];
  const c1 = configs1[(roundIndex + rng.int(0, 1)) % configs1.length];
  const d1 = -(c1.n[0] * c1.P[0] + c1.n[1] * c1.P[1] + c1.n[2] * c1.P[2]);
  const planeEq1 = `${linearComboLatex([[c1.n[0], 'x'], [c1.n[1], 'y'], [c1.n[2], 'z'], [d1, '']])} = 0`;

  const q1: MockTestQuestion = {
    id: `${unitId}-q1-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 1,
    title: '1点と法線ベクトルから平面の方程式を求める',
    difficulty: '基礎',
    points: 25,
    statement: `点 $\\mathrm{A}${vec3Latex(c1.P as [number, number, number])}$ を通り，法線ベクトルが $\\vec{n} = ${vec3Latex(c1.n as [number, number, number])}$ である平面の方程式を求めよ。`,
    finalAnswer: `$${planeEq1}$`,
    strategy:
      '平面上の任意の点を $\\mathrm{P}(x, y, z)$ とすると，$\\overrightarrow{\\mathrm{AP}} \\perp \\vec{n}$ より内積 $\\vec{n} \\cdot \\overrightarrow{\\mathrm{AP}} = 0$，すなわち $a(x-x_0)+b(y-y_0)+c(z-z_0)=0$ に代入して展開します。',
    solutionSteps: [
      {
        heading: 'ステップ1：公式 $a(x-x_0)+b(y-y_0)+c(z-z_0)=0$ に代入する',
        body: `$$${c1.n[0]}(x - (${c1.P[0]})) ${c1.n[1] >= 0 ? '+' : '-'} ${Math.abs(c1.n[1])}(y - (${c1.P[1]})) ${c1.n[2] >= 0 ? '+' : '-'} ${Math.abs(c1.n[2])}(z - (${c1.P[2]})) = 0$$`,
      },
      {
        heading: 'ステップ2：展開して整理する',
        body: `$$${planeEq1}$$`,
      },
    ],
    tipsAndPitfalls: [
      '求めた方程式に点 $\\mathrm{A}' + vec3Latex(c1.P as [number, number, number]) + '$ を代入して $0$ になるか必ず検算しましょう！',
    ],
    rubric: [
      { id: 'r1', description: '公式 $a(x-x_0)+b(y-y_0)+c(z-z_0)=0$ を正しく立式した', points: 13 },
      { id: 'r2', description: '展開・整理して $' + planeEq1 + '$ を正確に求めた', points: 12 },
    ],
  };

  // Q2: 点と平面の距離
  const configs2 = [
    { P: [3, -1, 2], n: [2, -2, 1], d: -1 }, // |6+2+2-1| / 3 = 9/3 = 3!
    { P: [1, 2, -1], n: [1, 2, 2], d: 3 },   // |1+4-2+3| / 3 = 6/3 = 2!
    { P: [2, 1, 3], n: [2, 3, 6], d: -4 },   // |4+3+18-4| / 7 = 21/7 = 3!
  ];
  const c2 = configs2[(roundIndex + rng.int(0, 1)) % configs2.length];
  const num2 = Math.abs(c2.n[0] * c2.P[0] + c2.n[1] * c2.P[1] + c2.n[2] * c2.P[2] + c2.d);
  const den2 = Math.round(Math.sqrt(c2.n[0] ** 2 + c2.n[1] ** 2 + c2.n[2] ** 2));
  const dist2 = frac(num2, den2);
  const planeEq2 = `${linearComboLatex([[c2.n[0], 'x'], [c2.n[1], 'y'], [c2.n[2], 'z'], [c2.d, '']])} = 0`;

  const q2: MockTestQuestion = {
    id: `${unitId}-q2-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 2,
    title: '点と平面の距離',
    difficulty: '基礎',
    points: 25,
    statement: `点 $\\mathrm{P}${vec3Latex(c2.P as [number, number, number])}$ と平面 $\\alpha : ${planeEq2}$ の距離 $d$ を求めよ。`,
    finalAnswer: `$d = ${fToLatex(dist2)}$`,
    strategy:
      '点 $(x_0, y_0, z_0)$ と平面 $ax+by+cz+d=0$ の距離の公式 $d = \\frac{|ax_0+by_0+cz_0+d|}{\\sqrt{a^2+b^2+c^2}}$ を適用します。',
    solutionSteps: [
      {
        heading: 'ステップ1：点と平面の距離の公式に代入する',
        body: `$$d = \\frac{|${c2.n[0]}\\cdot(${c2.P[0]}) + (${c2.n[1]})\\cdot(${c2.P[1]}) + (${c2.n[2]})\\cdot(${c2.P[2]}) ${c2.d >= 0 ? '+' : '-'} ${Math.abs(c2.d)}|}{\\sqrt{(${c2.n[0]})^2 + (${c2.n[1]})^2 + (${c2.n[2]})^2}}$$\n$$= \\frac{${num2}}{\\sqrt{${den2 * den2}}} = \\frac{${num2}}{${den2}} = ${fToLatex(dist2)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '平面の方程式が $= k$ の形になっているときは，必ず右辺を $= 0$ に移項してから公式の $d$ を使いましょう。',
    ],
    rubric: [
      { id: 'r1', description: '点と平面の距離の公式を正しく適用した', points: 12 },
      { id: 'r2', description: '分子 $' + num2 + '$・分母 $' + den2 + '$ を正確に計算し $d = ' + fToLatex(dist2) + '$ を得た', points: 13 },
    ],
  };

  // Q3: 空間の直線と平面の交点
  // Line: (x - x0)/u1 = (y - y0)/u2 = (z - z0)/u3 = t
  // Construct so intersection is at clean integer t = tHit!
  const configs3 = [
    { P0: [1, 0, -1], u: [1, 2, -1], n: [2, 1, 1], tHit: 2 },   // hit: (3, 4, -3), plane: 2x+y+z = 6+4-3 = 7
    { P0: [2, -1, 1], u: [1, -1, 2], n: [1, 2, 1], tHit: -1 },  // hit: (1, 0, -1), plane: x+2y+z = 0
    { P0: [-1, 2, 0], u: [2, -1, 1], n: [1, 1, 2], tHit: 1 },   // hit: (1, 1, 1), plane: x+y+2z = 4
  ];
  const c3 = configs3[(roundIndex + rng.int(0, 1)) % configs3.length];
  const hit3: [number, number, number] = [
    c3.P0[0] + c3.u[0] * c3.tHit,
    c3.P0[1] + c3.u[1] * c3.tHit,
    c3.P0[2] + c3.u[2] * c3.tHit,
  ];
  const dPlane3 = -(c3.n[0] * hit3[0] + c3.n[1] * hit3[1] + c3.n[2] * hit3[2]);
  const planeEq3 = `${linearComboLatex([[c3.n[0], 'x'], [c3.n[1], 'y'], [c3.n[2], 'z'], [dPlane3, '']])} = 0`;
  const coeffT3 = c3.n[0] * c3.u[0] + c3.n[1] * c3.u[1] + c3.n[2] * c3.u[2];
  const constT3 = c3.n[0] * c3.P0[0] + c3.n[1] * c3.P0[1] + c3.n[2] * c3.P0[2] + dPlane3;

  const q3: MockTestQuestion = {
    id: `${unitId}-q3-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 3,
    title: '空間の直線と平面の交点の座標',
    difficulty: '標準',
    points: 25,
    statement: `直線 $\\ell : \\frac{x ${c3.P0[0] >= 0 ? '-' : '+'} ${Math.abs(c3.P0[0])}}{${c3.u[0]}} = \\frac{y ${c3.P0[1] >= 0 ? '-' : '+'} ${Math.abs(c3.P0[1])}}{${c3.u[1]}} = \\frac{z ${c3.P0[2] >= 0 ? '-' : '+'} ${Math.abs(c3.P0[2])}}{${c3.u[2]}}$ と，平面 $\\alpha : ${planeEq3}$ の交点 $\\mathrm{Q}$ の座標を求めよ。`,
    finalAnswer: `$\\mathrm{Q}${vec3Latex(hit3)}$`,
    strategy:
      '空間の直線の方程式は **$= t$（媒介変数）とおいて $(x, y, z)$ を $t$ の1次式で表す**のが鉄則です。それを平面の方程式に代入すれば $t$ の1次方程式になり，一発で交点が求まります！',
    solutionSteps: [
      {
        heading: 'ステップ1：直線を媒介変数 $t$ で表す',
        body: `直線の式を $= t$ とおくと，直線 $\\ell$ 上の点は次のように表せる。\n$$x = ${c3.P0[0]} ${c3.u[0] >= 0 ? '+' : '-'} ${Math.abs(c3.u[0])}t, \\quad y = ${c3.P0[1]} ${c3.u[1] >= 0 ? '+' : '-'} ${Math.abs(c3.u[1])}t, \\quad z = ${c3.P0[2]} ${c3.u[2] >= 0 ? '+' : '-'} ${Math.abs(c3.u[2])}t$$`,
      },
      {
        heading: 'ステップ2：平面の方程式に代入して $t$ を求める',
        body: `平面 $\\alpha : ${planeEq3}$ に代入して整理すると，\n$$${coeffT3}t ${constT3 >= 0 ? '+' : '-'} ${Math.abs(constT3)} = 0 \\implies t = ${c3.tHit}$$`,
      },
      {
        heading: 'ステップ3：$t = ' + c3.tHit + '$ を戻して交点 $\\mathrm{Q}$ の座標を求める',
        body: `$$\\mathrm{Q}${vec3Latex(hit3)}$$`,
      },
    ],
    tipsAndPitfalls: [
      '求めた交点 $\\mathrm{Q}$ が平面の式と直線の式の両方を満たすか代入して検算しましょう。',
    ],
    rubric: [
      { id: 'r1', description: '直線の式を $=t$ とおき，$x, y, z$ を $t$ で表した', points: 9 },
      { id: 'r2', description: '平面の式に代入して $t = ' + c3.tHit + '$ を正しく求めた', points: 9 },
      { id: 'r3', description: '交点 $\\mathrm{Q}' + vec3Latex(hit3) + '$ を正確に計算した', points: 7 },
    ],
  };

  // Q4: 2平面のなす角（鋭角 theta）
  // Clean special angles: 45 deg, 60 deg, 30 deg!
  const configs4 = [
    { n1: [1, 1, 0], n2: [1, 0, 1], dot: 1, len1Sq: 2, len2Sq: 2, cosStr: '\\frac{1}{2}', deg: 60 },
    { n1: [1, -1, 0], n2: [0, 1, 1], dot: -1, len1Sq: 2, len2Sq: 2, cosStr: '\\frac{1}{2}', deg: 60 },
    { n1: [1, 1, 1], n2: [1, 1, -1], dot: 1, len1Sq: 3, len2Sq: 3, cosStr: '\\frac{1}{3}', deg: null },
    { n1: [1, 0, 0], n2: [1, 1, 0], dot: 1, len1Sq: 1, len2Sq: 2, cosStr: '\\frac{1}{\\sqrt{2}}', deg: 45 },
  ];
  const clean4 = [configs4[0], configs4[1], configs4[3]];
  const c4 = clean4[(roundIndex + rng.int(0, 1)) % clean4.length];
  const eq4a = `${linearComboLatex([[c4.n1[0], 'x'], [c4.n1[1], 'y'], [c4.n1[2], 'z'], [-2, '']])} = 0`;
  const eq4b = `${linearComboLatex([[c4.n2[0], 'x'], [c4.n2[1], 'y'], [c4.n2[2], 'z'], [3, '']])} = 0`;

  const q4: MockTestQuestion = {
    id: `${unitId}-q4-${roundIndex}`,
    unitId,
    subjectId: 'mathC',
    unitLabel,
    questionNumber: 4,
    title: '2平面のなす角',
    difficulty: '標準',
    points: 25,
    statement: `2つの平面 $${eq4a}$ と $${eq4b}$ のなす角 $\\theta$（ただし $0^\\circ \\leqq \\theta \\leqq 90^\\circ$）を求めよ。`,
    finalAnswer: `$\\theta = ${c4.deg}^\\circ$`,
    strategy:
      '2平面のなす角 $\\theta$（$0^\\circ \\leqq \\theta \\leqq 90^\\circ$）は，それぞれの**法線ベクトル $\\vec{n}_1,\\ \\vec{n}_2$ のなす角**から求められます。鋭角（$90^\\circ$ 以下）で答えるため，内積に**絶対値**を付けた $\\cos\\theta = \\frac{|\\vec{n}_1 \\cdot \\vec{n}_2|}{|\\vec{n}_1||\\vec{n}_2|}$ を使います！',
    solutionSteps: [
      {
        heading: 'ステップ1：2平面の法線ベクトルを読み取る',
        body: `法線ベクトルはそれぞれ $\\vec{n}_1 = ${vec3Latex(c4.n1 as [number, number, number])},\\ \\vec{n}_2 = ${vec3Latex(c4.n2 as [number, number, number])}$ である。\n大きさは $|\\vec{n}_1| = ${sqrtLatex(c4.len1Sq)},\\ |\\vec{n}_2| = ${sqrtLatex(c4.len2Sq)}$。\n内積は $\\vec{n}_1 \\cdot \\vec{n}_2 = ${c4.dot}$。`,
      },
      {
        heading: 'ステップ2：$\\cos\\theta$ から角度 $\\theta$ を求める',
        body: `$0^\\circ \\leqq \\theta \\leqq 90^\\circ$ より，\n$$\\cos\\theta = \\frac{|\\vec{n}_1 \\cdot \\vec{n}_2|}{|\\vec{n}_1||\\vec{n}_2|} = \\frac{|${c4.dot}|}{${sqrtLatex(c4.len1Sq)} \\cdot ${sqrtLatex(c4.len2Sq)}} = ${c4.cosStr}$$\nよって **$\\theta = ${c4.deg}^\\circ$**。`,
      },
    ],
    tipsAndPitfalls: [
      '法線ベクトルの内積が負（例：$-1$）になっても，2平面のなす角は $0^\\circ \\leqq \\theta \\leqq 90^\\circ$ で定義されるので，必ず絶対値をとって鋭角（$' + c4.deg + '^\\circ$）に直します（$120^\\circ$ と答えないよう注意！）。',
    ],
    rubric: [
      { id: 'r1', description: '2平面の法線ベクトル $\\vec{n}_1,\\ \\vec{n}_2$ を正しく読み取った', points: 8 },
      { id: 'r2', description: '内積の絶対値を用いて $\\cos\\theta = ' + c4.cosStr + '$ を正しく導いた', points: 10 },
      { id: 'r3', description: '$\\theta = ' + c4.deg + '^\\circ$ を正しく答えた', points: 7 },
    ],
  };

  return [q1, q2, q3, q4];
}

export const MATHC_GENERATORS: Record<string, UnitGenFn> = {
  'mathC-sec05': genMathCSec05,
  'mathC-sec09': genMathCSec09,
  'mathC-sec10': genMathCSec10,
  'mathC-sec11': genMathCSec11,
};
