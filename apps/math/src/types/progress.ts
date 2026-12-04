import { TrapType } from './question';
import type { MockTestAttempt } from './mockTest';

export type StudyMode = 'approach' | 'practice';

export type ApproachEvalStatus =
  | 'mastered'       // ◎ 迷わずできた
  | 'mastered_alt'   // ★ 別解で考えた
  | 'review_needed'  // △ 迷った・曖昧
  | 'struggled';     // × 方針が立たなかった

export type PracticeEvalStatus =
  | 'completed'      // ◎ 完答できた
  | 'completed_alt'  // ★ 別解で完答
  | 'calc_mistake'   // △ 方針○・計算/記述ミス
  | 'stuck';         // × 手が止まった

export interface QuestionProgress {
  questionId: string;
  bookmarked: boolean;
  approachStatus?: ApproachEvalStatus;
  practiceStatus?: PracticeEvalStatus;
  approachAttempts: number;
  approachCorrectCount: number;
  practiceAttempts: number;
  lastStudiedAt?: string;
  lastSelectedTrap?: TrapType;
  bestPracticeSeconds?: number;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  hideTitleBeforeAnswer: boolean;
  shuffleChoices: boolean;
  showPracticeTimer: boolean;
  defaultMode: StudyMode;
}

export interface StudyStoreData {
  version: number;
  progressByQuestion: Record<string, QuestionProgress>;
  trapCounts: Partial<Record<TrapType, number>>;
  studyDays: string[]; // YYYY-MM-DD list for streak calculation
  totalSessionsCompleted: number;
  mockTestHistory: MockTestAttempt[];
  settings: AppSettings;
}

export interface SessionRecordItem {
  questionId: string;
  mode: StudyMode;
  isChoiceCorrect?: boolean;
  approachEval?: ApproachEvalStatus;
  practiceEval?: PracticeEvalStatus;
  elapsedSeconds: number;
  usedAlt: boolean;
}
