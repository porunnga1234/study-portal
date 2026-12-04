import type {
  ApproachEvalStatus,
  AppSettings,
  PracticeEvalStatus,
  QuestionProgress,
  StudyStoreData,
} from '../types/progress';
import type { TrapType } from '../types/question';
import type { MockTestAttempt } from '../types/mockTest';

const STORAGE_KEY = 'math_chartmaster_store_v1';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  hideTitleBeforeAnswer: true,
  shuffleChoices: true,
  showPracticeTimer: true,
  defaultMode: 'approach',
};

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialStore(): StudyStoreData {
  return {
    version: 1,
    progressByQuestion: {},
    trapCounts: {},
    studyDays: [],
    totalSessionsCompleted: 0,
    mockTestHistory: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadStore(): StudyStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialStore();
    const parsed = JSON.parse(raw) as Partial<StudyStoreData>;
    return {
      version: 1,
      progressByQuestion: parsed.progressByQuestion ?? {},
      trapCounts: parsed.trapCounts ?? {},
      studyDays: Array.isArray(parsed.studyDays) ? parsed.studyDays : [],
      totalSessionsCompleted: parsed.totalSessionsCompleted ?? 0,
      mockTestHistory: Array.isArray(parsed.mockTestHistory) ? parsed.mockTestHistory : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return createInitialStore();
  }
}

export function saveStore(store: StudyStoreData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.error('Failed to persist study store:', err);
  }
}

function ensureQuestionProgress(
  store: StudyStoreData,
  questionId: string
): QuestionProgress {
  return (
    store.progressByQuestion[questionId] ?? {
      questionId,
      bookmarked: false,
      approachAttempts: 0,
      approachCorrectCount: 0,
      practiceAttempts: 0,
    }
  );
}

function recordToday(days: string[]): string[] {
  const today = getTodayKey();
  if (days.includes(today)) return days;
  return [...days, today].sort();
}

export function recordApproachResult(
  store: StudyStoreData,
  params: {
    questionId: string;
    isChoiceCorrect: boolean;
    evalStatus: ApproachEvalStatus;
    selectedTrap?: TrapType;
  }
): StudyStoreData {
  const prev = ensureQuestionProgress(store, params.questionId);
  const nextTrapCounts = { ...store.trapCounts };
  if (!params.isChoiceCorrect && params.selectedTrap) {
    nextTrapCounts[params.selectedTrap] = (nextTrapCounts[params.selectedTrap] ?? 0) + 1;
  }

  const updated: QuestionProgress = {
    ...prev,
    approachStatus: params.evalStatus,
    approachAttempts: prev.approachAttempts + 1,
    approachCorrectCount: prev.approachCorrectCount + (params.isChoiceCorrect ? 1 : 0),
    lastStudiedAt: new Date().toISOString(),
    lastSelectedTrap: !params.isChoiceCorrect ? params.selectedTrap : prev.lastSelectedTrap,
  };

  const next: StudyStoreData = {
    ...store,
    progressByQuestion: {
      ...store.progressByQuestion,
      [params.questionId]: updated,
    },
    trapCounts: nextTrapCounts,
    studyDays: recordToday(store.studyDays),
  };
  saveStore(next);
  (window as unknown as { StudyPortalTracker?: { record: (id: string, opts: { count?: number; correct?: boolean }) => void } }).StudyPortalTracker?.record('math', {
    count: 1,
    correct: params.isChoiceCorrect,
  });
  return next;
}

export function recordPracticeResult(
  store: StudyStoreData,
  params: {
    questionId: string;
    evalStatus: PracticeEvalStatus;
    elapsedSeconds: number;
  }
): StudyStoreData {
  const prev = ensureQuestionProgress(store, params.questionId);
  const isSuccess =
    params.evalStatus === 'completed' || params.evalStatus === 'completed_alt';
  const prevBest = prev.bestPracticeSeconds;
  const nextBest =
    isSuccess && params.elapsedSeconds > 0
      ? prevBest
        ? Math.min(prevBest, params.elapsedSeconds)
        : params.elapsedSeconds
      : prevBest;

  const updated: QuestionProgress = {
    ...prev,
    practiceStatus: params.evalStatus,
    practiceAttempts: prev.practiceAttempts + 1,
    lastStudiedAt: new Date().toISOString(),
    bestPracticeSeconds: nextBest,
  };

  const next: StudyStoreData = {
    ...store,
    progressByQuestion: {
      ...store.progressByQuestion,
      [params.questionId]: updated,
    },
    studyDays: recordToday(store.studyDays),
  };
  saveStore(next);
  (window as unknown as { StudyPortalTracker?: { record: (id: string, opts: { count?: number; correct?: boolean }) => void } }).StudyPortalTracker?.record('math', {
    count: 1,
    correct: isSuccess,
  });
  return next;
}

export function toggleQuestionBookmark(
  store: StudyStoreData,
  questionId: string
): StudyStoreData {
  const prev = ensureQuestionProgress(store, questionId);
  const next: StudyStoreData = {
    ...store,
    progressByQuestion: {
      ...store.progressByQuestion,
      [questionId]: { ...prev, bookmarked: !prev.bookmarked },
    },
  };
  saveStore(next);
  return next;
}

export function incrementCompletedSessions(store: StudyStoreData): StudyStoreData {
  const next: StudyStoreData = {
    ...store,
    totalSessionsCompleted: store.totalSessionsCompleted + 1,
  };
  saveStore(next);
  return next;
}

export function updateAppSettings(
  store: StudyStoreData,
  patch: Partial<AppSettings>
): StudyStoreData {
  const next: StudyStoreData = {
    ...store,
    settings: { ...store.settings, ...patch },
  };
  saveStore(next);
  return next;
}

export function calculateStreakDays(studyDays: string[]): number {
  if (studyDays.length === 0) return 0;
  const set = new Set(studyDays);
  const cursor = new Date();
  const todayStr = getTodayKey();

  if (!set.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
    const yStr = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (!set.has(yStr)) return 0;
  }

  let streak = 0;
  while (true) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (set.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function isApproachMastered(p?: QuestionProgress): boolean {
  return p?.approachStatus === 'mastered' || p?.approachStatus === 'mastered_alt';
}

export function isPracticeCompleted(p?: QuestionProgress): boolean {
  return p?.practiceStatus === 'completed' || p?.practiceStatus === 'completed_alt';
}

export function needsReview(p?: QuestionProgress): boolean {
  if (!p) return false;
  return (
    p.approachStatus === 'review_needed' ||
    p.approachStatus === 'struggled' ||
    p.practiceStatus === 'calc_mistake' ||
    p.practiceStatus === 'stuck'
  );
}

export function recordMockTestAttempt(
  store: StudyStoreData,
  attempt: MockTestAttempt
): StudyStoreData {
  const next: StudyStoreData = {
    ...store,
    mockTestHistory: [attempt, ...(store.mockTestHistory ?? [])].slice(0, 200),
    studyDays: recordToday(store.studyDays),
    totalSessionsCompleted: store.totalSessionsCompleted + 1,
  };
  saveStore(next);
  return next;
}

export function exportStoreJson(store: StudyStoreData): string {
  return JSON.stringify(store, null, 2);
}

export function importStoreJson(rawJson: string): StudyStoreData {
  const parsed = JSON.parse(rawJson) as StudyStoreData;
  if (!parsed || typeof parsed !== 'object' || !parsed.progressByQuestion) {
    throw new Error('有効なバックアップファイルではありません。');
  }
  const merged: StudyStoreData = {
    version: 1,
    progressByQuestion: parsed.progressByQuestion,
    trapCounts: parsed.trapCounts ?? {},
    studyDays: Array.isArray(parsed.studyDays) ? parsed.studyDays : [],
    totalSessionsCompleted: parsed.totalSessionsCompleted ?? 0,
    mockTestHistory: Array.isArray(parsed.mockTestHistory) ? parsed.mockTestHistory : [],
    settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
  };
  saveStore(merged);
  return merged;
}
