import type { UserStorageState } from '../types/storage';

const STORAGE_KEY = 'kokyo_quiz_arena_v1';

function generatePlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `p_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `p_${Math.random().toString(36).slice(2, 14)}`;
}

export function getDefaultStorageState(): UserStorageState {
  return {
    playerId: generatePlayerId(),
    nickname: '',
    soundEnabled: true,
    theme: 'light',
    reviewList: [],
    mastery: {},
  };
}

export function loadStorageState(): UserStorageState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getDefaultStorageState();
      saveStorageState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<UserStorageState>;
    const merged: UserStorageState = {
      playerId:
        typeof parsed.playerId === 'string' && parsed.playerId.length > 0
          ? parsed.playerId
          : generatePlayerId(),
      nickname: typeof parsed.nickname === 'string' ? parsed.nickname : '',
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      reviewList: Array.isArray(parsed.reviewList)
        ? Array.from(
            new Set(parsed.reviewList.filter((x): x is string => typeof x === 'string'))
          )
        : [],
      mastery:
        parsed.mastery && typeof parsed.mastery === 'object'
          ? Object.fromEntries(
              Object.entries(parsed.mastery).map(([qid, m]) => [
                qid,
                {
                  correct: typeof m?.correct === 'number' ? m.correct : 0,
                  wrong: typeof m?.wrong === 'number' ? m.wrong : 0,
                  streak:
                    typeof m?.streak === 'number'
                      ? m.streak
                      : (m?.correct ?? 0) >= 2 && (m?.correct ?? 0) > (m?.wrong ?? 0)
                        ? 2
                        : 0,
                  lastAnsweredAt:
                    typeof m?.lastAnsweredAt === 'number' ? m.lastAnsweredAt : 0,
                },
              ])
            )
          : {},
    };
    return merged;
  } catch {
    return getDefaultStorageState();
  }
}

export function saveStorageState(state: UserStorageState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in private browsing
  }
}

/** Encode user progress into a Base64 transfer code (UTF-8 safe) */
export function exportTransferCode(state: UserStorageState): string {
  const payload = {
    v: 1,
    nickname: state.nickname,
    reviewList: state.reviewList,
    mastery: state.mastery,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary);
}

/** Decode and validate a Base64 transfer code */
export function importTransferCode(
  code: string,
  current: UserStorageState
): UserStorageState {
  const trimmed = code.trim();
  if (!trimmed) {
    throw new Error('引き継ぎコードが空です。');
  }
  const binary = atob(trimmed);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  const parsed = JSON.parse(json) as {
    v?: number;
    nickname?: string;
    reviewList?: string[];
    mastery?: UserStorageState['mastery'];
  };

  if (parsed.v !== 1 || !Array.isArray(parsed.reviewList)) {
    throw new Error('引き継ぎコードの形式が正しくありません。');
  }

  return {
    ...current,
    nickname:
      typeof parsed.nickname === 'string' && parsed.nickname.trim()
        ? parsed.nickname.trim()
        : current.nickname,
    reviewList: Array.from(
      new Set([
        ...current.reviewList,
        ...parsed.reviewList.filter((x): x is string => typeof x === 'string'),
      ])
    ),
    mastery: {
      ...current.mastery,
      ...(parsed.mastery && typeof parsed.mastery === 'object'
        ? parsed.mastery
        : {}),
    },
  };
}
