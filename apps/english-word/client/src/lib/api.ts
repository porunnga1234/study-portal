import { io, type Socket } from 'socket.io-client';
import type {
  AnimalId,
  CefrLevel,
  DashboardStats,
  EtymologyGraphData,
  LeaderboardCategory,
  LeaderboardResponse,
  OverviewStats,
  PublicUser,
  WordEntry,
  WordProgress,
  WordStatus,
} from '@shared/types';

export const IS_STATIC_MODE = true;

const TOKEN_KEY = 'leap_auth_token';
const LOCAL_USERS_KEY = 'leap_static_users_v1';
const LOCAL_LOGS_KEY = 'leap_static_logs_v1';
const LOCAL_PROG_KEY = 'leap_static_progress_v1';

const AVATAR_PALETTE = [
  '#0f766e', '#0369a1', '#1d4ed8', '#047857', '#b45309',
  '#be123c', '#4338ca', '#0e7490', '#c2410c', '#3f6212',
];

function computeColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_PALETTE[h % AVATAR_PALETTE.length];
}

function computeInitials(name: string): string {
  return Array.from(name.trim()).slice(0, 2).join('').toUpperCase() || 'U';
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

interface StoredLocalUser extends PublicUser {
  animalId: AnimalId;
}

interface StoredAnswerLog {
  userId: number;
  wordId: number;
  mode: string;
  isCorrect: boolean;
  responseMs: number;
  createdAt: string;
}

import { loadVaultDataset } from './localVault';

let cachedVault: {
  words: WordEntry[];
  parts: string[];
  categories: string[];
  etymologyGraph: EtymologyGraphData;
} | null = null;

export function invalidateVaultCache() {
  cachedVault = null;
}

function readLocalUsers(): StoredLocalUser[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]') as StoredLocalUser[];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: StoredLocalUser[]): void {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

function toPublic(u: StoredLocalUser): PublicUser {
  const { animalId: _hidden, ...pub } = u;
  return pub;
}

interface PortalAccount {
  userKey?: string;
  username?: string;
  animal?: string;
}

interface PortalTrackerApi {
  loadAccount?: () => PortalAccount | null;
  record?: (subjectId: string, opts: { count?: number; correct?: boolean }) => void;
}

function getPortalTracker(): PortalTrackerApi | undefined {
  return (window as unknown as { StudyPortalTracker?: PortalTrackerApi }).StudyPortalTracker;
}

function generateUniqueUserId(existingIds: Set<number>): number {
  for (let tries = 0; tries < 10; tries++) {
    let id = 0;
    try {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      id = 100000000 + (buf[0] % 1900000000);
    } catch {
      id = 100000000 + Math.floor(Math.random() * 1900000000);
    }
    if (!existingIds.has(id)) return id;
  }
  return Date.now() % 2000000000;
}

function migrateUserIdIfNeeded(user: StoredLocalUser, users: StoredLocalUser[]): StoredLocalUser {
  if (user.id >= 100000000) return user;
  const oldId = user.id;
  const newId = generateUniqueUserId(new Set(users.map((u) => u.id)));
  const updated: StoredLocalUser = { ...user, id: newId };
  const idx = users.findIndex((u) => u.id === oldId);
  if (idx >= 0) {
    users[idx] = updated;
    writeLocalUsers(users);
  }
  // Migrate local progress & answer logs seamlessly
  const allProg = readAllProgress();
  if (allProg[oldId] && !allProg[newId]) {
    allProg[newId] = allProg[oldId];
    delete allProg[oldId];
    writeAllProgress(allProg);
  }
  const logs = readLocalLogs();
  let logsChanged = false;
  for (const l of logs) {
    if (l.userId === oldId) {
      l.userId = newId;
      logsChanged = true;
    }
  }
  if (logsChanged) writeLocalLogs(logs);
  setStoredToken(`local_${newId}`);
  return updated;
}

function ensureLocalUserForName(rawName: string): StoredLocalUser {
  const name = rawName.trim() || 'ゲスト';
  const users = readLocalUsers();
  const existing = users.find((u) => u.username.toLowerCase() === name.toLowerCase());
  if (existing) {
    const migrated = migrateUserIdIfNeeded(existing, users);
    setStoredToken(`local_${migrated.id}`);
    return migrated;
  }
  const newId = generateUniqueUserId(new Set(users.map((u) => u.id)));
  const created: StoredLocalUser = {
    id: newId,
    username: name,
    animalId: 'owl',
    avatarColor: computeColor(name),
    avatarInitials: computeInitials(name),
    masteryThreshold: 2,
    soundEnabled: true,
    animationsEnabled: true,
    rating: 1500,
    wins: 0,
    losses: 0,
    draws: 0,
    createdAt: new Date().toISOString(),
  };
  users.push(created);
  writeLocalUsers(users);
  setStoredToken(`local_${created.id}`);
  return created;
}

function getLocalCurrentUser(): StoredLocalUser | null {
  const portalAcc = getPortalTracker()?.loadAccount?.();
  if (portalAcc && portalAcc.username) {
    return ensureLocalUserForName(portalAcc.username);
  }
  const token = getStoredToken();
  if (token) {
    const uid = Number(token.replace('local_', ''));
    const users = readLocalUsers();
    const found = users.find((u) => u.id === uid);
    if (found) return migrateUserIdIfNeeded(found, users);
  }
  return ensureLocalUserForName('ゲスト');
}

function readAllProgress(): Record<number, Record<number, WordProgress>> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_PROG_KEY) || '{}') as Record<number, Record<number, WordProgress>>;
  } catch {
    return {};
  }
}

function writeAllProgress(map: Record<number, Record<number, WordProgress>>): void {
  localStorage.setItem(LOCAL_PROG_KEY, JSON.stringify(map));
}

function readLocalLogs(): StoredAnswerLog[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_LOGS_KEY) || '[]') as StoredAnswerLog[];
  } catch {
    return [];
  }
}

function writeLocalLogs(logs: StoredAnswerLog[]): void {
  localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(logs.slice(-5000)));
}

async function fetchStaticWords() {
  if (cachedVault) return { words: cachedVault.words, parts: cachedVault.parts, categories: cachedVault.categories };
  const loaded = await loadVaultDataset();
  if (!loaded) return { words: [], parts: [], categories: [] };
  cachedVault = loaded;
  return { words: loaded.words, parts: loaded.parts, categories: loaded.categories };
}

async function fetchStaticEtymology(): Promise<EtymologyGraphData> {
  if (cachedVault) return cachedVault.etymologyGraph;
  const loaded = await loadVaultDataset();
  if (!loaded) return { nodes: [], edges: [] };
  cachedVault = loaded;
  return loaded.etymologyGraph;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`/api${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getOverview: async (): Promise<OverviewStats> => {
    if (!IS_STATIC_MODE) return request<OverviewStats>('/overview');
    const w = await fetchStaticWords();
    return {
      totalWords: w.words.length,
      totalUsers: Math.max(1, readLocalUsers().length),
      onlineCount: 1,
      totalAnswers: readLocalLogs().length,
    };
  },

  login: async (username: string, animalId: AnimalId): Promise<{ token: string; user: PublicUser; isNewUser: boolean }> => {
    if (!IS_STATIC_MODE) {
      return request<{ token: string; user: PublicUser; isNewUser: boolean }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, animalId }),
      });
    }
    const name = username.trim();
    if (name.length < 2 || name.length > 16) {
      throw new Error('ユーザー名は2〜16文字で入力してください。');
    }
    const users = readLocalUsers();
    const existing = users.find((u) => u.username.toLowerCase() === name.toLowerCase());
    if (existing) {
      if (existing.animalId !== animalId) {
        throw new Error('このユーザー名は登録済みです。登録時に選んだ動物イラストを選択してください。');
      }
      return { token: `local_${existing.id}`, user: toPublic(existing), isNewUser: false };
    }
    const newId = generateUniqueUserId(new Set(users.map((u) => u.id)));
    const created: StoredLocalUser = {
      id: newId,
      username: name,
      animalId,
      avatarColor: computeColor(name),
      avatarInitials: computeInitials(name),
      masteryThreshold: 2,
      soundEnabled: true,
      animationsEnabled: true,
      rating: 1500,
      wins: 0,
      losses: 0,
      draws: 0,
      createdAt: new Date().toISOString(),
    };
    users.push(created);
    writeLocalUsers(users);
    return { token: `local_${created.id}`, user: toPublic(created), isNewUser: true };
  },

  getMe: async (): Promise<{ user: PublicUser }> => {
    if (!IS_STATIC_MODE) return request<{ user: PublicUser }>('/auth/me');
    const u = getLocalCurrentUser();
    if (!u) throw new Error('Unauthorized');
    return { user: toPublic(u) };
  },

  logout: async (): Promise<{ ok: boolean }> => {
    if (!IS_STATIC_MODE) return request<{ ok: boolean }>('/auth/logout', { method: 'POST' });
    return { ok: true };
  },

  updateSettings: async (
    settings: Partial<{ masteryThreshold: number; soundEnabled: boolean; animationsEnabled: boolean }>
  ): Promise<{ user: PublicUser }> => {
    if (!IS_STATIC_MODE) {
      return request<{ user: PublicUser }>('/auth/settings', {
        method: 'PATCH',
        body: JSON.stringify(settings),
      });
    }
    const u = getLocalCurrentUser();
    if (!u) throw new Error('Unauthorized');
    const users = readLocalUsers();
    const idx = users.findIndex((x) => x.id === u.id);
    if (idx >= 0) {
      users[idx] = { ...users[idx], ...settings };
      writeLocalUsers(users);
      return { user: toPublic(users[idx]) };
    }
    throw new Error('User not found');
  },

  getWords: async (): Promise<{ words: WordEntry[]; parts: string[]; categories: string[] }> => {
    if (!IS_STATIC_MODE) return request<{ words: WordEntry[]; parts: string[]; categories: string[] }>('/words');
    return fetchStaticWords();
  },

  getEtymologyGraph: async (): Promise<EtymologyGraphData> => {
    if (!IS_STATIC_MODE) return request<EtymologyGraphData>('/etymology/graph');
    return fetchStaticEtymology();
  },

  getProgress: async (): Promise<{ progress: Record<number, WordProgress> }> => {
    if (!IS_STATIC_MODE) return request<{ progress: Record<number, WordProgress> }>('/progress');
    const u = getLocalCurrentUser();
    if (!u) return { progress: {} };
    return { progress: readAllProgress()[u.id] || {} };
  },

  recordAnswer: async (wordId: number, mode: string, isCorrect: boolean, responseMs: number): Promise<{ progress: WordProgress }> => {
    if (!IS_STATIC_MODE) {
      return request<{ progress: WordProgress }>('/progress/answer', {
        method: 'POST',
        body: JSON.stringify({ wordId, mode, isCorrect, responseMs }),
      });
    }
    const u = getLocalCurrentUser();
    if (!u) throw new Error('Unauthorized');
    const all = readAllProgress();
    const userMap = all[u.id] || {};
    const prev = userMap[wordId];
    const now = new Date().toISOString();
    let streak = prev?.streak ?? 0;
    let correctCount = prev?.correctCount ?? 0;
    let wrongCount = prev?.wrongCount ?? 0;
    let status: WordStatus = prev?.status ?? 'unstudied';
    let needsReview = prev?.needsReview ?? false;

    if (isCorrect) {
      streak += 1;
      correctCount += 1;
      status = streak >= u.masteryThreshold ? 'mastered' : 'learning';
      needsReview = false;
    } else {
      streak = 0;
      wrongCount += 1;
      status = 'review';
      needsReview = true;
    }

    const updated: WordProgress = { wordId, streak, status, correctCount, wrongCount, needsReview, lastReviewedAt: now };
    userMap[wordId] = updated;
    all[u.id] = userMap;
    writeAllProgress(all);

    const logs = readLocalLogs();
    logs.push({ userId: u.id, wordId, mode, isCorrect, responseMs, createdAt: now });
    writeLocalLogs(logs);
    try {
      getPortalTracker()?.record?.('english-word', { count: 1, correct: isCorrect });
    } catch {
      // ignore
    }
    return { progress: updated };
  },

  markReviewBatch: async (wordIds: number[]): Promise<{ ok: boolean; count: number; progress: Record<number, WordProgress> }> => {
    if (!IS_STATIC_MODE) {
      return request<{ ok: boolean; count: number; progress: Record<number, WordProgress> }>('/progress/review-batch', {
        method: 'POST',
        body: JSON.stringify({ wordIds }),
      });
    }
    const u = getLocalCurrentUser();
    if (!u) throw new Error('Unauthorized');
    const all = readAllProgress();
    const userMap = all[u.id] || {};
    const now = new Date().toISOString();
    for (const id of wordIds) {
      const prev = userMap[id];
      userMap[id] = {
        wordId: id,
        streak: 0,
        status: 'review',
        correctCount: prev?.correctCount ?? 0,
        wrongCount: (prev?.wrongCount ?? 0) + 1,
        needsReview: true,
        lastReviewedAt: now,
      };
    }
    all[u.id] = userMap;
    writeAllProgress(all);
    return { ok: true, count: wordIds.length, progress: userMap };
  },

  exportProgress: async () => {
    if (!IS_STATIC_MODE) {
      return request<{ exportedAt: string; username: string; version: number; records: WordProgress[] }>('/progress/export');
    }
    const u = getLocalCurrentUser();
    if (!u) throw new Error('Unauthorized');
    const userMap = readAllProgress()[u.id] || {};
    return {
      exportedAt: new Date().toISOString(),
      username: u.username,
      version: 1,
      records: Object.values(userMap),
    };
  },

  importProgress: async (records: WordProgress[]) => {
    if (!IS_STATIC_MODE) {
      return request<{ ok: boolean; importedCount: number; progress: Record<number, WordProgress> }>('/progress/import', {
        method: 'POST',
        body: JSON.stringify({ records }),
      });
    }
    const u = getLocalCurrentUser();
    if (!u) throw new Error('Unauthorized');
    const all = readAllProgress();
    const userMap = all[u.id] || {};
    let count = 0;
    for (const r of records) {
      if (typeof r.wordId === 'number') {
        userMap[r.wordId] = r;
        count++;
      }
    }
    all[u.id] = userMap;
    writeAllProgress(all);
    return { ok: true, importedCount: count, progress: userMap };
  },

  resetProgress: async (): Promise<{ ok: boolean }> => {
    if (!IS_STATIC_MODE) return request<{ ok: boolean }>('/progress/reset', { method: 'POST' });
    const u = getLocalCurrentUser();
    if (!u) return { ok: true };
    const all = readAllProgress();
    delete all[u.id];
    writeAllProgress(all);
    writeLocalLogs(readLocalLogs().filter((l) => l.userId !== u.id));
    return { ok: true };
  },

  getDashboardStats: async (): Promise<DashboardStats> => {
    if (!IS_STATIC_MODE) return request<DashboardStats>('/stats/dashboard');
    const u = getLocalCurrentUser();
    const { words } = await fetchStaticWords();
    const userMap = u ? readAllProgress()[u.id] || {} : {};
    const logs = u ? readLocalLogs().filter((l) => l.userId === u.id) : [];

    let masteredCount = 0;
    let learningCount = 0;
    let reviewCount = 0;
    const blocksMap = new Map<number, DashboardStats['blocks'][number]>();
    const cefrOrder: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', '未分類'];
    const cefrMap = new Map(cefrOrder.map((level) => [level, { level, total: 0, mastered: 0, learning: 0, review: 0 }]));
    const catMap = new Map<string, { category: string; total: number; mastered: number }>();

    for (const w of words) {
      const st: WordStatus = userMap[w.id]?.status ?? 'unstudied';
      if (st === 'mastered') masteredCount++;
      else if (st === 'learning') learningCount++;
      else if (st === 'review') reviewCount++;

      const idx = Math.floor((w.id - 1) / 100);
      const startId = idx * 100 + 1;
      const endId = Math.min(startId + 99, words.length);
      const blk = blocksMap.get(idx) ?? { startId, endId, total: 0, mastered: 0, learning: 0, review: 0 };
      blk.total++;
      if (st === 'mastered') blk.mastered++;
      else if (st === 'learning') blk.learning++;
      else if (st === 'review') blk.review++;
      blocksMap.set(idx, blk);

      const cf = cefrMap.get(w.primaryCefr)!;
      cf.total++;
      if (st === 'mastered') cf.mastered++;
      else if (st === 'learning') cf.learning++;
      else if (st === 'review') cf.review++;

      const cat = catMap.get(w.category) ?? { category: w.category, total: 0, mastered: 0 };
      cat.total++;
      if (st === 'mastered') cat.mastered++;
      catMap.set(w.category, cat);
    }

    const correctAnswers = logs.filter((l) => l.isCorrect).length;
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayAnswers = logs.filter((l) => l.createdAt.slice(0, 10) === todayStr).length;

    const dailyMap = new Map<string, { total: number; correct: number }>();
    for (const l of logs) {
      const d = l.createdAt.slice(0, 10);
      const cur = dailyMap.get(d) ?? { total: 0, correct: 0 };
      cur.total++;
      if (l.isCorrect) cur.correct++;
      dailyMap.set(d, cur);
    }

    const dailyActivity: DashboardStats['dailyActivity'] = [];
    const now = new Date();
    for (let i = 89; i >= 0; i--) {
      const ds = new Date(now.getTime() - i * 86400000).toISOString().slice(0, 10);
      const v = dailyMap.get(ds);
      const total = v?.total ?? 0;
      const correct = v?.correct ?? 0;
      dailyActivity.push({ date: ds, total, correct, accuracy: total > 0 ? Math.round((correct / total) * 100) : 0 });
    }

    return {
      totalWords: words.length,
      masteredCount,
      learningCount,
      reviewCount,
      unstudiedCount: Math.max(0, words.length - masteredCount - learningCount - reviewCount),
      totalAnswers: logs.length,
      correctAnswers,
      todayAnswers,
      accuracy: logs.length > 0 ? Math.round((correctAnswers / logs.length) * 1000) / 10 : 0,
      blocks: Array.from(blocksMap.values()).sort((a, b) => a.startId - b.startId),
      cefrStats: cefrOrder.map((l) => cefrMap.get(l)!),
      categoryStats: Array.from(catMap.values()).sort((a, b) => b.total - a.total).slice(0, 16),
      dailyActivity,
    };
  },

  getLeaderboard: async (category: LeaderboardCategory): Promise<LeaderboardResponse> => {
    if (!IS_STATIC_MODE) {
      return request<LeaderboardResponse>(`/leaderboard?category=${encodeURIComponent(category)}`);
    }
    const users = readLocalUsers();
    const allProg = readAllProgress();
    const allLogs = readLocalLogs();
    const todayStr = new Date().toISOString().slice(0, 10);
    const me = getLocalCurrentUser();

    const entries = users
      .map((u) => {
        const pm = allProg[u.id] || {};
        const masteredCount = Object.values(pm).filter((p) => p.status === 'mastered').length;
        const uLogs = allLogs.filter((l) => l.userId === u.id);
        const totalAnswers = uLogs.length;
        const correct = uLogs.filter((l) => l.isCorrect).length;
        const todayAnswers = uLogs.filter((l) => l.createdAt.slice(0, 10) === todayStr).length;
        const accuracy = totalAnswers > 0 ? Math.round((correct / totalAnswers) * 1000) / 10 : 0;
        const value =
          category === 'mastered'
            ? masteredCount
            : category === 'totalAnswers'
            ? totalAnswers
            : category === 'todayAnswers'
            ? todayAnswers
            : category === 'accuracy'
            ? accuracy
            : u.rating;
        return {
          rank: 0,
          userId: u.id,
          username: u.username,
          avatarColor: u.avatarColor,
          avatarInitials: u.avatarInitials,
          value,
          rating: u.rating,
          masteredCount,
          totalAnswers,
          todayAnswers,
          accuracy,
        };
      })
      .filter((e) => (category === 'accuracy' ? e.totalAnswers >= 10 : true))
      .sort((a, b) => b.value - a.value)
      .map((e, i) => ({ ...e, rank: i + 1 }));

    const myIdx = me ? entries.findIndex((e) => e.userId === me.id) : -1;
    const currentUser =
      me && myIdx >= 0
        ? {
            rank: entries[myIdx].rank,
            value: entries[myIdx].value,
            nextRankValue: myIdx > 0 ? entries[myIdx - 1].value : null,
            gapToNext: myIdx > 0 ? Math.max(0, entries[myIdx - 1].value - entries[myIdx].value) : null,
          }
        : null;

    return { category, entries, currentUser };
  },
};

export function createSocketConnection(token: string | null): Socket | null {
  if (IS_STATIC_MODE) return null;
  return io({
    autoConnect: true,
    transports: ['websocket', 'polling'],
    auth: { token: token ?? '' },
  });
}
