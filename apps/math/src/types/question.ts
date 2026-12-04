export type SubjectId = 'math2' | 'mathB' | 'mathC';
export type ExampleCategory = 'basic' | 'important' | 'exercise';

export type TrapType =
  | 'common_mistake'
  | 'missing_condition'
  | 'calculation_swamp'
  | 'wrong_formula';

export interface SubjectMeta {
  id: SubjectId;
  label: string;
  shortLabel: string;
  accentVar: string;
  description: string;
}

export interface UnitCatalogEntry {
  unitId: string;
  subjectId: SubjectId;
  chapterNumber: number;
  chapterTitle: string;
  sectionNumber: number;
  sectionTitle: string;
  file: string | null;
  plannedQuestionCount: number;
  exampleRange: string;
  available: boolean;
  note?: string;
}

export interface CatalogManifest {
  version: string;
  updatedAt: string;
  subjects: SubjectMeta[];
  units: UnitCatalogEntry[];
}

export interface UnitDataset {
  unitId: string;
  subjectId: SubjectId;
  chapterNumber: number;
  chapterTitle: string;
  sectionNumber: number;
  sectionTitle: string;
  questions: QuestionItem[];
}

export interface QuestionItem {
  id: string;
  unitId?: string;
  subjectId?: SubjectId;
  sectionTitle?: string;
  exampleNumber: number;
  category: ExampleCategory;
  title: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  sourcePages: {
    bookPages: number[];
    pdfPages: number[];
  };
  problemStatement: string;
  problemSupplement?: {
    markdownTable?: string;
    svgDiagram?: string;
  };
  focusPrompt: string;
  choices: [ChoiceItem, ChoiceItem, ChoiceItem, ChoiceItem];
  approachCore: {
    originalChart?: string | null;
    chartSummary: string;
    triggerSignals: string[];
    pointerDetail: string;
  };
  practiceSolution: {
    finalAnswer: string;
    solutionSteps: string[];
    scoringCheckpoints: string[];
    reviewNotes?: string;
  };
  alternativeApproaches: AlternativeApproach[];
  tags: string[];
  /** 解説画面で表示する「動かせる図」（任意） */
  interactiveVisual?: InteractiveVisual;
}

/* =====================================================================
 * Interactive visuals（動かせるグラフ・ベクトル）
 * ---------------------------------------------------------------------
 * 式 (Expr) はすべて「JS風の数式文字列」で記述する。
 *   使える演算子: + - * / ^ ( ) 、 比較 < > <= >= （真=1, 偽=0）
 *   使える関数  : sqrt abs sin cos tan exp ln log min max floor sign
 *   定数        : pi e
 *   変数        : x（グラフの横軸）と params / vars で定義した名前
 *   例: "x^3 - 3*a*x + 1", "sqrt(1 - t^2)", "(x-a)*(x-a-1)"
 * ===================================================================== */
export type Expr = string;

export interface VisualParam {
  /** 変数名（英字で始まる） */
  name: string;
  /** スライダーの表示ラベル（KaTeX 可, 例 "$a$"） */
  label?: string;
  min: number;
  max: number;
  step: number;
  value: number;
}

export interface VisualVar {
  name: string;
  expr: Expr;
}

export interface VisualReadout {
  /** 表示ラベル（KaTeX 可） */
  label: string;
  expr: Expr;
  digits?: number;
}

export type VisualColor = 'primary' | 'secondary' | 'accent' | 'success' | 'danger' | 'muted';

interface VisualBase {
  title: string;
  /** 図の下に表示する「動かして観察するポイント」（KaTeX 可） */
  description?: string;
  params?: VisualParam[];
  /** params から順に計算される補助変数 */
  vars?: VisualVar[];
  readouts?: VisualReadout[];
}

/** 数学II：関数のグラフ・接線・面積 */
export interface FunctionGraphVisual extends VisualBase {
  type: 'function_graph';
  xRange: [number, number];
  yRange: [number, number];
  curves: {
    expr: Expr;
    label: string;
    color?: VisualColor;
    dashed?: boolean;
    /** 定義域の制限（省略時は xRange 全体） */
    domain?: [Expr, Expr];
  }[];
  /** lower ≦ y ≦ upper（または逆）を from〜to で塗る。面積を自動表示 */
  shades?: {
    upper: Expr;
    lower: Expr;
    from: Expr;
    to: Expr;
    label?: string;
    color?: VisualColor;
  }[];
  points?: { x: Expr; y: Expr; label?: string; color?: VisualColor }[];
  verticalLines?: { x: Expr; label?: string; color?: VisualColor }[];
}

/** 数学B：正規分布・二項分布・検定・推定 */
export interface NormalDistVisual extends VisualBase {
  type: 'normal_dist';
  mean: Expr;
  sd: Expr;
  /** 塗る範囲 between: [lo,hi] / tails: 両側の外 / upper: hi 以上 / lower: lo 以下 */
  region: 'between' | 'tails' | 'upper' | 'lower';
  lower: Expr;
  upper: Expr;
  xLabel?: string;
  /** 二項分布 B(n,p) の棒グラフを重ねる */
  binomial?: { n: Expr; p: Expr };
  /** 横軸に Z 目盛りも表示 */
  showZAxis?: boolean;
  /** 観測値（検定統計量など）のマーカー */
  marker?: { x: Expr; label?: string };
}

/** 数学C：平面ベクトル（終点の存在範囲など） */
export interface Vector2DVisual extends VisualBase {
  type: 'vector_2d';
  /** O は原点固定。A, B はドラッグ可能な初期位置 */
  a: [number, number];
  b: [number, number];
  labels?: { o?: string; a?: string; b?: string };
  /** 点 P = alpha·OA + beta·OB （係数を式で） */
  point?: { alpha: Expr; beta: Expr; label?: string };
  /** (alpha, beta) 座標系で与えた領域 → 実際の図に写して表示 */
  regions?: {
    kind: 'polygon' | 'segment' | 'line';
    coords: [number, number][];
    label?: string;
    color?: VisualColor;
  }[];
  /** 斜交座標の格子を表示 */
  showGrid?: boolean;
  /** 追加の点（係数指定） */
  extraPoints?: { alpha: Expr; beta: Expr; label: string }[];
}

/** 数学C：空間ベクトル・空間図形（ドラッグで回転） */
export interface Vector3DVisual extends VisualBase {
  type: 'vector_3d';
  points: { name: string; coord: [Expr, Expr, Expr]; color?: VisualColor; hidden?: boolean }[];
  segments?: { from: string; to: string; dashed?: boolean; color?: VisualColor }[];
  polygons?: { vertices: string[]; color?: VisualColor; opacity?: number }[];
  spheres?: { center: [Expr, Expr, Expr]; radius: Expr; color?: VisualColor }[];
  /** 空間内の円（中心・法線・半径） */
  circles?: { center: [Expr, Expr, Expr]; normal: [Expr, Expr, Expr]; radius: Expr; color?: VisualColor }[];
  showAxes?: boolean;
  /** 表示範囲の目安（半径） */
  scale?: number;
}

export type InteractiveVisual =
  | FunctionGraphVisual
  | NormalDistVisual
  | Vector2DVisual
  | Vector3DVisual;

export interface ChoiceItem {
  id: 'a' | 'b' | 'c' | 'd';
  text: string;
  isCorrect: boolean;
  trapType?: TrapType;
  feedback: string;
}

export interface AlternativeApproach {
  id: string;
  title: string;
  firstStep: string;
  fullSteps?: string[];
  explanation: string;
}
