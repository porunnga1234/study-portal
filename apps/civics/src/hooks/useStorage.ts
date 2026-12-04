import { useState, useCallback, useEffect } from 'react';
import {
  loadStorageState,
  saveStorageState,
  exportTransferCode,
  importTransferCode,
} from '../lib/storage';
import { audioEngine } from '../lib/audio';
import type { UserStorageState } from '../types/storage';

export function useStorage() {
  const [state, setState] = useState<UserStorageState>(() => loadStorageState());

  useEffect(() => {
    audioEngine.setEnabled(state.soundEnabled);
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
    saveStorageState(state);
  }, [state]);

  const setNickname = useCallback((nickname: string) => {
    setState((prev) => ({ ...prev, nickname }));
  }, []);

  const toggleSound = useCallback(() => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const addToReviewList = useCallback((questionIds: string[]) => {
    setState((prev) => {
      const nextSet = new Set(prev.reviewList);
      for (const id of questionIds) {
        if (id) nextSet.add(id);
      }
      return { ...prev, reviewList: Array.from(nextSet) };
    });
  }, []);

  const removeFromReviewList = useCallback((questionId: string) => {
    setState((prev) => ({
      ...prev,
      reviewList: prev.reviewList.filter((id) => id !== questionId),
    }));
  }, []);

  const clearReviewList = useCallback(() => {
    setState((prev) => ({ ...prev, reviewList: [] }));
  }, []);

  const recordAnswerResult = useCallback(
    (questionId: string, outcome: 'correct' | 'fuzzy' | 'wrong') => {
      (window as unknown as { StudyPortalTracker?: { record: (id: string, opts: { count?: number; correct?: boolean }) => void } }).StudyPortalTracker?.record('civics', {
        count: 1,
        correct: outcome === 'correct',
      });
      setState((prev) => {
        const current = prev.mastery[questionId] ?? {
          correct: 0,
          wrong: 0,
          streak: 0,
          lastAnsweredAt: 0,
        };
        const nextStreak =
          outcome === 'correct' ? (current.streak ?? 0) + 1 : 0;
        return {
          ...prev,
          mastery: {
            ...prev.mastery,
            [questionId]: {
              correct: current.correct + (outcome === 'correct' ? 1 : 0),
              wrong: current.wrong + (outcome === 'wrong' ? 1 : 0),
              streak: nextStreak,
              lastAnsweredAt: Date.now(),
            },
          },
        };
      });
    },
    []
  );

  const getExportCode = useCallback(() => exportTransferCode(state), [state]);

  const applyImportCode = useCallback((code: string) => {
    setState((prev) => importTransferCode(code, prev));
  }, []);

  return {
    storage: state,
    setNickname,
    toggleSound,
    toggleTheme,
    addToReviewList,
    removeFromReviewList,
    clearReviewList,
    recordAnswerResult,
    getExportCode,
    applyImportCode,
  };
}
