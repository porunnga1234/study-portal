export type AnimalId = 'owl' | 'fox' | 'bear' | 'cat';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | '未分類';

export interface PhoneticItem {
  pos: string | null;
  ipa: string;
}

export interface CefrItem {
  pos: string | null;
  level: CefrLevel;
}

export interface MeaningItem {
  index: number;
  pos: string | null;
  isPrimary: boolean;
  text: string;
}

export interface ExpressionItem {
  meaningIndex: number | null;
  en: string;
  ja: string;
  note: string | null;
}

export interface EtymologyMorpheme {
  raw: string;
  key: string; // normalized key e.g. "ad-", "-vis-", "-pose"
  meaning: string;
  kind: 'prefix' | 'root' | 'suffix';
}

export interface EtymologyInfo {
  breakdown: string;
  note: string | null;
  morphemes: EtymologyMorpheme[];
}

export interface RelatedWordItem {
  type: string;
  word: string;
  meaning: string;
}

export interface ExampleItem {
  index: number | null;
  en: string;
  ja: string;
  highlightEn: string | null;
  highlightJa: string | null;
  note: string | null;
}

export interface WordEntry {
  id: number;
  part: string;
  section: string;
  category: string;
  word: string;
  phonetics: PhoneticItem[];
  pronunciationAlert: boolean;
  cefr: CefrItem[];
  primaryCefr: CefrLevel;
  meanings: MeaningItem[];
  coreImage: string | null;
  comparisons: string[];
  expressions: ExpressionItem[];
  notes: string[];
  etymology: EtymologyInfo | null;
  related: RelatedWordItem[];
  examples: ExampleItem[];
  sourcePages: {
    defPage: number | null;
    exPage: number | null;
  };
}

export interface EtymologyGraphNode {
  key: string;
  label: string;
  meaning: string;
  kind: 'prefix' | 'root' | 'suffix';
  wordIds: number[];
  count: number;
}

export interface EtymologyGraphEdge {
  source: string;
  target: string;
  weight: number;
  wordIds: number[];
}

export interface EtymologyGraphData {
  nodes: EtymologyGraphNode[];
  edges: EtymologyGraphEdge[];
}

export interface PublicUser {
  id: number;
  username: string;
  avatarColor: string;
  avatarInitials: string;
  masteryThreshold: number;
  soundEnabled: boolean;
  animationsEnabled: boolean;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  createdAt: string;
}

export type WordStatus = 'unstudied' | 'learning' | 'mastered' | 'review';

export interface WordProgress {
  wordId: number;
  streak: number;
  status: WordStatus;
  correctCount: number;
  wrongCount: number;
  needsReview: boolean;
  lastReviewedAt: string | null;
}

export interface OverviewStats {
  totalWords: number;
  totalUsers: number;
  onlineCount: number;
  totalAnswers: number;
}

export interface DashboardStats {
  totalWords: number;
  masteredCount: number;
  learningCount: number;
  reviewCount: number;
  unstudiedCount: number;
  totalAnswers: number;
  correctAnswers: number;
  todayAnswers: number;
  accuracy: number;
  blocks: Array<{
    startId: number;
    endId: number;
    total: number;
    mastered: number;
    learning: number;
    review: number;
  }>;
  cefrStats: Array<{
    level: CefrLevel;
    total: number;
    mastered: number;
    learning: number;
    review: number;
  }>;
  categoryStats: Array<{
    category: string;
    total: number;
    mastered: number;
  }>;
  dailyActivity: Array<{
    date: string;
    total: number;
    correct: number;
    accuracy: number;
  }>;
}

export type LeaderboardCategory = 'mastered' | 'totalAnswers' | 'todayAnswers' | 'accuracy' | 'rating';

export interface LeaderboardEntry {
  rank: number;
  userId: number;
  username: string;
  avatarColor: string;
  avatarInitials: string;
  value: number;
  secondaryValue?: number;
  rating: number;
  masteredCount: number;
  totalAnswers: number;
  todayAnswers: number;
  accuracy: number;
}

export interface LeaderboardResponse {
  category: LeaderboardCategory;
  entries: LeaderboardEntry[];
  currentUser: {
    rank: number | null;
    value: number;
    nextRankValue: number | null;
    gapToNext: number | null;
  } | null;
}

export type QuizMode = 'en_to_ja' | 'ja_to_en' | 'typing' | 'cloze_choice' | 'cloze_typing' | 'expression';
export type MeaningScope = 'primary' | 'secondary' | 'all';
export type TargetFilter = 'all' | 'unmastered' | 'review';

export type BattleRule = 'speed' | 'survival';
export type BattleQuizMode = 'en_to_ja' | 'ja_to_en' | 'cloze_choice' | 'typing';
export type AiDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface BattleSettings {
  rangeStart: number;
  rangeEnd: number;
  part: string; // 'ALL' | 'Part 1' ...
  cefr: string; // 'ALL' | 'A1' ...
  meaningScope: MeaningScope;
  quizMode: BattleQuizMode;
  rule: BattleRule;
  questionCount: 10 | 20;
}

export interface BattlePlayerPublic {
  socketId: string;
  userId: number;
  username: string;
  avatarColor: string;
  avatarInitials: string;
  rating: number;
  isHost: boolean;
  isAi: boolean;
  ready: boolean;
  score: number;
  hp: number;
  combo: number;
  maxCombo: number;
  correctCount: number;
  totalTimeMs: number;
  status: 'waiting' | 'answering' | 'answered' | 'correct' | 'wrong' | 'timeout';
  lastAnswerMs: number | null;
}

export interface BattleQuestionPayload {
  index: number;
  total: number;
  wordId: number;
  mode: BattleQuizMode;
  prompt: string;
  subPrompt: string | null;
  pronunciationWord: string | null;
  choices: Array<{
    id: string;
    label: string;
    wordId: number;
  }>;
  answerLength?: number;
  firstChar?: string;
  timeLimitMs: number;
  startedAt: number;
}

export interface BattleRoundReveal {
  index: number;
  wordId: number;
  word: string;
  correctChoiceId: string;
  correctLabel: string;
  phonetic: string | null;
  playerResults: Array<{
    userId: number;
    username: string;
    isCorrect: boolean;
    answerMs: number | null;
    scoreDelta: number;
    hpDelta: number;
    newScore: number;
    newHp: number;
    combo: number;
  }>;
  nextInMs: number;
}

export interface BattleResultPayload {
  roomCode: string;
  rule: BattleRule;
  winnerUserId: number | null; // null = draw
  players: Array<{
    userId: number;
    username: string;
    avatarColor: string;
    avatarInitials: string;
    isAi: boolean;
    score: number;
    hp: number;
    correctCount: number;
    totalQuestions: number;
    accuracy: number;
    avgTimeMs: number;
    maxCombo: number;
    ratingBefore: number;
    ratingAfter: number;
    ratingDelta: number;
    scoreHistory: number[];
    hpHistory: number[];
  }>;
  words: Array<{
    wordId: number;
    word: string;
    primaryMeaning: string;
    resultsByUser: Record<number, boolean>;
  }>;
}

export interface BattleRoomPublic {
  code: string;
  phase: 'lobby' | 'countdown' | 'playing' | 'reveal' | 'finished';
  settings: BattleSettings;
  players: BattlePlayerPublic[];
  countdownSeconds?: number;
  currentQuestion?: BattleQuestionPayload;
  lastReveal?: BattleRoundReveal;
  result?: BattleResultPayload;
}
