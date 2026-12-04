export type AnswerFormat = 'choice4' | 'panel' | 'text';

export type WinRuleType = 'points' | 'questions';

export type TextSpeed = 'slow' | 'normal' | 'fast' | 'ultra';

export type OtetsukiPenalty = 'none' | 'minus1' | 'skip1' | 'dq2' | 'dq3';

export interface RoomSettings {
  answerFormat: AnswerFormat;
  units: string[]; // empty array means ALL units
  winRuleType: WinRuleType;
  winTarget: number; // points (e.g. 5, 7, 10) or question count (e.g. 5, 10, 15, 20)
  textSpeed: TextSpeed;
  otetsukiPenalty: OtetsukiPenalty;
  endlessChance: boolean;
}

export interface RoomPlayer {
  id: string;
  name: string;
  score: number;
  correctCount: number;
  wrongCount: number;
  skipRemaining: number; // number of upcoming questions to skip (for skip1 penalty)
  disqualified: boolean;
  joinedAt: number;
  connected: boolean;
}

export type RoundPhase = 'reading' | 'buzzed' | 'result';

export interface RoundAttemptRecord {
  playerId: string;
  playerName: string;
  submittedAnswer: string;
  isCorrect: boolean;
  timestamp: number;
}

export interface RoomRoundState {
  index: number; // 0-based index into questionIds
  questionId: string;
  phase: RoundPhase;
  readingStartedAt: number; // timestamp when current reading segment began
  revealedBaseChars: number; // chars already revealed before latest resume
  buzzedBy: string | null;
  buzzedAt: number | null;
  answerDeadline: number | null;
  attemptedPlayerIds: Record<string, boolean>;
  winnerPlayerId: string | null;
  lastOutcome: 'correct' | 'wrong' | 'timeout' | 'unanswered' | null;
  lastSubmittedAnswer: string | null;
  lastActorId: string | null;
  lastActorName: string | null;
  attempts: Record<string, RoundAttemptRecord>;
}

export type RoomStatus = 'lobby' | 'playing' | 'finished';

export interface RoomChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  text: string;
  timestamp: number;
}

export interface RoomState {
  code: string;
  hostId: string;
  isPublic?: boolean;
  status: RoomStatus;
  createdAt: number;
  settings: RoomSettings;
  questionIds: string[];
  players: Record<string, RoomPlayer>;
  round: RoomRoundState | null;
  chat?: Record<string, RoomChatMessage>;
  matchHistory?: Record<string, {
    questionId: string;
    winnerPlayerId: string | null;
    wrongPlayerIds: Record<string, boolean>;
  }>;
}

export interface BattleWrongItem {
  questionId: string;
  reason: 'wrong' | 'missed';
  submittedAnswer?: string;
}

export const TEXT_SPEED_MS: Record<TextSpeed, number> = {
  slow: 120,
  normal: 75,
  fast: 45,
  ultra: 25,
};

export const TEXT_SPEED_LABELS: Record<TextSpeed, string> = {
  slow: 'ゆっくり (120ms)',
  normal: '標準 (75ms)',
  fast: '速い (45ms)',
  ultra: '超速 (25ms)',
};

export const ANSWER_FORMAT_LABELS: Record<AnswerFormat, string> = {
  choice4: '4択',
  panel: '文字パネル',
  text: '記述入力',
};

export const OTETSUKI_LABELS: Record<OtetsukiPenalty, string> = {
  none: 'ペナルティなし',
  minus1: '減点 (-1pt)',
  skip1: '1問休み',
  dq2: '2回お手つき失格',
  dq3: '3回お手つき失格',
};

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  answerFormat: 'choice4',
  units: [],
  winRuleType: 'points',
  winTarget: 5,
  textSpeed: 'normal',
  otetsukiPenalty: 'minus1',
  endlessChance: true,
};
