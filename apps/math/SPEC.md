# SPEC.md — Math ChartMaster（青チャート「アプローチ＆実践演習」学習Webアプリ）設計仕様書

## 1. コンセプト・目的

**Math ChartMaster** は、青チャート（数学II・B・C）の例題を題材に、**「① 問題文から最初の一手（解法の方針）を即断するアプローチ力」**と**「② 実際に紙とペンで最後まで答案を仕上げる実践完答力」**の両輪を鍛える高機能Webアプリケーションです。

### コアバリュー
1. **学習シーンに応じた「2つの演習モード」**:
   - **アプローチ特化モード（4択・スキマ時間向け）**: スマホ片手・ペン不要で「最初の一手」を4択から即断。ハズレ選択肢には「なぜその方針だと詰まるか・どんな罠か」の解説を付与。
   - **実践演習モード（自力記述・机での本格演習向け）**: 選択肢を隠して問題文のみを提示し、段階的ヒント（着眼点 ➔ 指針）のチラ見機能、記述レベルの完全解答・採点急所チェック、経過タイマーを備えた実戦モード。
2. **別解への完全対応**: 解説で別解を折りたたみ表示し、自己評価でも**「別解で考えた / 別解で完答」**を選択可能。別ルートの発想を正当に評価・記録する。
3. **CHARTマスター図鑑＆スマート復習**: 収録問題の「着眼点シグナル ➔ CHART（定石）」を横断検索・総復習できる図鑑機能や、苦手・計算ミス・曖昧な問題だけを自動抽出する復習キューを搭載。
4. **拡張性の高いデータ分離設計**: アプリ本体と単元別JSON（全15節）を完全分離。現在未収録の例題（数C 例題75, 76, 86等）や他科目も、後からJSONに追記するだけで既存履歴を壊さず自動反映される。

---

## 2. 技術スタック・UIデザイン方針

プログラム知識がなくても保守・運用しやすく、見た目・操作感ともにプロダクト品質に仕上げる構成を採用します。

| レイヤー | 採用技術 | 選定理由 |
| :--- | :--- | :--- |
| **リポジトリ** | GitHub: `Math_chartmaster` | GitHub Pages / Vercel 等への自動デプロイにも対応しやすい構成で管理。 |
| **フレームワーク** | **Vite + React 19 + TypeScript** | 高速な画面遷移と、単元別JSON追加時の厳格な型チェック・ミス防止を両立。 |
| **スタイリング** | **Vanilla CSS（デザイントークン + CSS Modules）** | ライト／ダークテーマ切替、繊細なカード階層、マイクロアニメーション、スマホでの数式レイアウトを精密に作り込むため。 |
| **数式レンダリング** | **KaTeX**（カスタム `<MathText />` ラッパー） | 高速描画かつ、スマホ幅でも横揺れしない局所スクロール保護・美しい和欧数式混植を実現。 |
| **学習データ保存** | **`localStorage` + JSONバックアップ（書出/読込）** | ログイン不要で即利用でき、アプローチ習得度と実践完答度の両方を永続記録。 |
| **品質保証ツール** | **データ自動検証スクリプト（`validate-data.ts`）** | 問題追加時にJSON形式・正解数・KaTeX数式エラーを一括チェック。 |

### UI/UX クオリティ基準
- **エディトリアル×アカデミックな洗練デザイン**: 長時間学習しても目が疲れない配色設計（ライトモード：上質な紙面のようなウォームアイボリー基調＋ネイビー/クリムゾン/ティールの科目アクセント、ダークモード：高コントラストすぎないディープスレート基調）。
- **マルチデバイス最適化**:
  - **スマホ**: 親指が届きやすいボトム操作領域、十分なタップ高さ（48px以上）、数式はみ出しゼロ保証。
  - **PC / タブレット**: キーボードショートカット対応（`1`〜`4` で選択肢回答、`H` でヒント開閉、`Space` / `Enter` で次へ進行）。

---

## 3. 画面構成とユーザーフロー

```mermaid
flowchart TD
    Home["1. ホーム画面 (進捗サマリー・単元選択・クイック復習)"]
    Home -->|"モード選択: アプローチ4択"| ApproachQuiz["2A. アプローチ演習 (問題 + 最初の一手4択)"]
    Home -->|"モード選択: 実践演習"| PracticeQuiz["2B. 実践演習 (問題のみ + タイマー + 段階ヒント)"]
    Home -->|"図鑑タブ"| ChartBook["5. CHARTマスター図鑑 (定石一覧・検索・ブックマーク)"]

    ApproachQuiz -->|"4択をタップ"| ApproachExp["3A. アプローチ解説 (なぜ詰まるか・CHART・別解)"]
    PracticeQuiz -->|"段階ヒントを開く (任意)"| Hint["ヒント1: 着眼点 / ヒント2: 指針"]
    Hint --> PracticeQuiz
    PracticeQuiz -->|"解答を確認する"| PracticeExp["3B. 実践解答照合 (完全解答・採点急所チェック・別解)"]

    ApproachExp -->|"自己評価 (◎ / ★別解 / △迷った / ×詰まった)"| Next{"次の問題へ"}
    PracticeExp -->|"自己評価 (◎完答 / ★別解完答 / △計算・記述ミス / ×手が止まった)"| Next

    Next -->|"残りあり"| ApproachQuiz
    Next -->|"残りあり (実践)"| PracticeQuiz
    Next -->|"セッション終了"| Summary["4. 結果サマリー＆弱点再演習"]
    Summary --> Home
```

### 主要機能ディテール

1. **ホーム＆スマート出題ランチャー**:
   - 科目別（すべて / 数学II / 数学B / 数学C）および単元（全15節）の進捗リング・習得バー表示。
   - ワンタップ復習デッキ（「要復習・ミス問題」「方針は合ったが計算ミスした問題」「ブックマーク問題」「重要・演習例題のみ」）。
2. **アプローチ演習モード（4択）**:
   - 例題タイトルのネタバレ防止マスク（回答後にタイトル解禁）。
   - 選択肢のランダムシャッフル表示と、選択直後の「なぜその方針だと詰まるか（`trapType` タグ付き）」解説、CHART核心ボックス、別解アコーディオン。
3. **実践演習モード（自力解答）**:
   - 選択肢を表示せず、本番同様に問題文のみを提示（経過時間タイマー付き、非表示切替可）。
   - いきなり答えを見ずに粘れる**2段階ヒントボタン**（「💡 ヒント1：着眼点を見る」➔「🧭 ヒント2：最初の一手を見る」）。
   - 「解答・解説を開く」で**記述式の完全解答ステップ・最終答・記述の採点チェックポイント（減点されやすい断り書き等）・別解**を表示。
4. **CHARTマスター図鑑**:
   - 全問題の「問題シグナル（どんな条件を見たら）➔ CHART（どう動くか）」をカード形式で一覧・キーワード検索・タグ絞り込みできる総整理ビュー。

---

## 4. 単元別JSONのデータスキーマ設計（両モード＆後日追加対応）

アプローチ4択と実践演習の両モードを1つの単元JSONで賄える統合スキーマです。後日、未収録例題（数Cの75, 76, 86など）を配列に追加するだけで、`exampleNumber` 順に自動整列してアプリに組み込まれます。

### 型定義（TypeScript表現）

```typescript
export type SubjectId = "math2" | "mathB" | "mathC";
export type ExampleCategory = "basic" | "important" | "exercise";
export type TrapType =
  | "common_mistake"      // よくあるミス・思い込み
  | "missing_condition"   // 必要十分条件・定義域・断り書きの見落とし
  | "calculation_swamp"   // 計算沼・遠回りになる方針
  | "wrong_formula";      // 公式・定理の誤用

export interface UnitDataset {
  unitId: string;                 // 例: "mathC-sec10"
  subjectId: SubjectId;
  chapterNumber: number;
  chapterTitle: string;
  sectionNumber: number;
  sectionTitle: string;
  questions: QuestionItem[];
}

export interface QuestionItem {
  id: string;                     // 科目プレフィックス付き一意ID（例: "mathC-ex069"）
  exampleNumber: number;          // 例題番号（後日追加時も番号順ソートに利用）
  category: ExampleCategory;      // 基本 / 重要 / 演習
  title: string;                  // 例題タイトル（演習中はマスク、解説時に表示）
  difficulty: 1 | 2 | 3 | 4 | 5;  // 青チャート難易度（1〜5）
  sourcePages: {
    bookPages: number[];
    pdfPages: number[];
  };

  // --- 共通：問題提示パート ---
  problemStatement: string;       // 問題文（Markdown + KaTeX）
  problemSupplement?: {           // 数表やSVG図形が必要な場合のみ
    markdownTable?: string;
    svgDiagram?: string;
  };
  focusPrompt: string;            // アプローチ4択モードでの問いかけ文

  // --- モードA用：最初の一手4択（isCorrect: true は必ず1つ） ---
  choices: [ChoiceItem, ChoiceItem, ChoiceItem, ChoiceItem];

  // --- 共通解説：指針・CHARTパート（実践モードの段階ヒントにも活用） ---
  approachCore: {
    originalChart?: string | null; // 紙面の赤CHART原文（ない場合は null）
    chartSummary: string;          // 定石フレーズ要約（図鑑・ヒント2でも表示）
    triggerSignals: string[];      // 問題文の着眼点シグナル（ヒント1で表示）
    pointerDetail: string;         // 「指針」の詳しい解説
  };

  // --- モードB用：実践演習・完全解答パート ---
  practiceSolution: {
    finalAnswer: string;           // 最終的な答え（KaTeX）
    solutionSteps: string[];       // 記述答案の論理ステップ（途中式・解説）
    scoringCheckpoints: string[];  // 自己採点時の減点防止チェックポイント（例: "1次独立の断り書きを書いたか"）
    reviewNotes?: string;          // 「検討」欄の補足知識・よくある失点ポイント
  };

  // --- 別解パート（アプローチ解説・実践解説の双方で折りたたみ表示） ---
  alternativeApproaches: AlternativeApproach[];

  tags: string[];
}

export interface ChoiceItem {
  id: "a" | "b" | "c" | "d";
  text: string;
  isCorrect: boolean;
  trapType?: TrapType;
  feedback: string;
}

export interface AlternativeApproach {
  id: string;
  title: string;
  firstStep: string;              // 別解の最初の一手
  fullSteps?: string[];           // 実践モード向けの別解計算ステップ
  explanation: string;            // 本解との比較・使い分けのポイント
}
```

---

## 5. リポジトリ（`Math_chartmaster`）構成案

```text
Math_chartmaster/
├── SPEC.md                             # 本設計仕様書
├── README.md                           # 使い方・問題データ追加手順ガイド
├── package.json
├── tsconfig.json
├── vite.config.ts
├── index.html
│
├── public/
│   └── data/                           # 【問題データ層】単元別JSON（全15ファイル）
│       ├── catalog.json                # 科目・単元マスターインデックス
│       ├── math2/                      # 数II: sec36〜sec41（計53題）
│       ├── mathB/                      # 数B: sec08〜sec12（計19題）
│       └── mathC/                      # 数C: sec05, sec09〜sec11（計24題＋後日追加分）
│
├── src/                                # 【アプリケーション層】
│   ├── main.tsx
│   ├── App.tsx
│   ├── styles/                         # デザイントークン・ライト/ダークテーマ・KaTeX制御
│   ├── types/                          # 問題データ・学習履歴・モード設定の型定義
│   ├── services/                       # JSONローダー・localStorage管理・バックアップ機能
│   ├── components/
│   │   ├── common/                     # MathText, Header, ThemeToggle, Modal 等
│   │   ├── home/                       # 進捗ダッシュボード・単元カード・復習デッキ
│   │   ├── quiz/                       # アプローチ4択UI・実践演習UI・段階ヒント・自己評価バー
│   │   └── chartbook/                  # CHARTマスター図鑑・検索フィルタ
│   └── pages/
│       ├── HomePage.tsx
│       ├── StudySessionPage.tsx        # アプローチモード / 実践演習モード対応
│       ├── ChartBookPage.tsx           # CHARTマスター図鑑画面
│       └── SessionSummaryPage.tsx
│
└── scripts/
    ├── validate-data.ts                # 問題JSON・数式構文の自動チェッカー
    └── extract-pdf-pages.py            # PDFから対象例題ページを切り出す開発補助スクリプト
```
