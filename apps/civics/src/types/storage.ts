export interface QuestionMastery {
  correct: number;
  wrong: number;
  /** Consecutive correct answers; >= 2 counts as mastered */
  streak: number;
  lastAnsweredAt: number;
}

export type ThemeMode = 'light' | 'dark';

export interface UserStorageState {
  playerId: string;
  nickname: string;
  soundEnabled: boolean;
  theme: ThemeMode;
  reviewList: string[]; // question IDs registered for solo review
  mastery: Record<string, QuestionMastery>;
}
