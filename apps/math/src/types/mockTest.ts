import type { InteractiveVisual, SubjectId } from './question';

export type MockTestRound = 1 | 2 | 3 | 'random';

export type MockTestScope = 'unit' | 'subject' | 'all';

export type MockDifficulty = '基礎' | '標準' | '応用';

export interface MockRubricItem {
  id: string;
  description: string;
  points: number;
}

export interface MockSolutionStep {
  heading: string;
  body: string;
}

export interface MockTestQuestion {
  id: string;
  unitId: string;
  subjectId: SubjectId;
  unitLabel: string;
  questionNumber: number;
  title: string;
  difficulty: MockDifficulty;
  points: number;
  statement: string;
  supplementNote?: string;
  finalAnswer: string;
  strategy: string;
  solutionSteps: MockSolutionStep[];
  tipsAndPitfalls: string[];
  rubric: MockRubricItem[];
  interactiveVisual?: InteractiveVisual;
}

export interface MockTestPaper {
  testId: string;
  scope: MockTestScope;
  unitId?: string;
  subjectId?: SubjectId;
  round: MockTestRound;
  seed: number;
  title: string;
  subtitle: string;
  timeLimitMinutes: number;
  totalPoints: number;
  questions: MockTestQuestion[];
}

export interface MockQuestionScoreRecord {
  questionNumber: number;
  unitId: string;
  title: string;
  earned: number;
  max: number;
}

export interface MockTestAttempt {
  attemptId: string;
  testId: string;
  scope: MockTestScope;
  unitId?: string;
  subjectId?: SubjectId;
  round: MockTestRound;
  title: string;
  score: number;
  totalPoints: number;
  elapsedSeconds: number;
  completedAt: string;
  questionScores: MockQuestionScoreRecord[];
}
