interface StudyPortalTrackerApi {
  record: (
    subjectId: string,
    options?: { count?: number; correct?: boolean; correctCount?: number }
  ) => unknown;
  loadAccount?: () => { username?: string } | null;
}

declare global {
  interface Window {
    StudyPortalTracker?: StudyPortalTrackerApi;
  }
}

export function recordPortalStudy(isCorrect: boolean): void {
  try {
    window.StudyPortalTracker?.record('chemistry', {
      count: 1,
      correct: isCorrect,
    });
  } catch {
    // ignore if tracker is unavailable
  }
}

export function getPortalAccountName(): string | null {
  try {
    const acc = window.StudyPortalTracker?.loadAccount?.();
    return acc?.username ? String(acc.username) : null;
  } catch {
    return null;
  }
}
