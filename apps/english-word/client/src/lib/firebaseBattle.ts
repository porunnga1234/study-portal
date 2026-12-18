import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getDatabase,
  onDisconnect,
  onValue,
  ref,
  remove,
  set,
  update,
  get,
  type Database,
  type Unsubscribe,
} from 'firebase/database';
import type {
  AiDifficulty,
  BattlePlayerPublic,
  BattleQuestionPayload,
  BattleQuizMode,
  BattleResultPayload,
  BattleRoomPublic,
  BattleRoundReveal,
  BattleRule,
  BattleSettings,
  PublicUser,
  WordEntry,
} from '@shared/types';
import { api } from './api';

export interface FirebaseConfig {
  apiKey: string;
  authDomain?: string;
  databaseURL: string;
  projectId: string;
  appId?: string;
}

const FB_CONFIG_KEY = 'leap_firebase_config_v1';
const BATTLE_PLAYER_ID_KEY = 'leap_battle_player_id_v1';

/**
 * オンライン対戦専用の永続プレイヤーID。
 * ローカルユーザーIDは端末内localStorageの連番採番のため、別端末同士で
 * 同じID（例: 両方1）になり、RTDBのplayers/answersキーが衝突する。
 * 対戦ではこのランダムIDを使い、ローカルの進捗データには触れない。
 */
export function getBattlePlayerId(): number {
  try {
    const saved = Number(localStorage.getItem(BATTLE_PLAYER_ID_KEY));
    if (Number.isInteger(saved) && saved >= 100000000) return saved;
  } catch {
    // ignore
  }
  let id = 0;
  try {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    id = 100000000 + (buf[0] % 1900000000);
  } catch {
    id = 100000000 + Math.floor(Math.random() * 1900000000);
  }
  try {
    localStorage.setItem(BATTLE_PLAYER_ID_KEY, String(id));
  } catch {
    // ignore
  }
  return id;
}
const RTDB_NS = 'rooms/_leap_vocab_v1';

// Study Portal 共通の Firebase Realtime Database（地理・英文法・化学と共通）
const DEFAULT_FIREBASE_CONFIG: FirebaseConfig = {
  apiKey: 'AIzaSyB1jtYewZmcvmQsWToC38qyf4IbPGZCIbg',
  authDomain: 'chirimaster-8170e.firebaseapp.com',
  databaseURL: 'https://chirimaster-8170e-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'chirimaster-8170e',
  appId: '1:503602349557:web:f96446cd52e88a4aa0ccbc',
};

export function getFirebaseConfig(): FirebaseConfig | null {
  const envUrl = import.meta.env.VITE_FIREBASE_DATABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_FIREBASE_API_KEY as string | undefined;
  const envProj = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;
  if (envUrl && envKey && envProj) {
    return {
      apiKey: envKey,
      authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined) || `${envProj}.firebaseapp.com`,
      databaseURL: envUrl,
      projectId: envProj,
      appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
    };
  }
  try {
    const raw = localStorage.getItem(FB_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FirebaseConfig;
      if (parsed.databaseURL && parsed.apiKey && parsed.projectId) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_FIREBASE_CONFIG;
}

export function saveFirebaseConfig(cfg: FirebaseConfig): void {
  localStorage.setItem(FB_CONFIG_KEY, JSON.stringify(cfg));
  cachedApp = null;
  cachedDb = null;
}

export function clearFirebaseConfig(): void {
  localStorage.removeItem(FB_CONFIG_KEY);
  cachedApp = null;
  cachedDb = null;
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Database | null = null;

function getRtdb(): Database | null {
  const cfg = getFirebaseConfig();
  if (!cfg) return null;
  if (!cachedApp) {
    const existing = getApps().find((a) => a.name === 'leap-battle');
    cachedApp = existing ?? initializeApp(cfg, 'leap-battle');
  }
  if (!cachedDb) {
    cachedDb = getDatabase(cachedApp);
  }
  return cachedDb;
}

const DEFAULT_SETTINGS: BattleSettings = {
  rangeStart: 1,
  rangeEnd: 400,
  part: 'ALL',
  cefr: 'ALL',
  meaningScope: 'primary',
  quizMode: 'en_to_ja',
  rule: 'speed',
  questionCount: 10,
};

const AI_PROFILES: Record<
  AiDifficulty,
  { name: string; rating: number; color: string; accuracy: number; minMs: number; maxMs: number }
> = {
  beginner: { name: 'AI Rival (初級)', rating: 1300, color: '#0e7490', accuracy: 0.58, minMs: 3600, maxMs: 7800 },
  intermediate: { name: 'AI Rival (中級)', rating: 1520, color: '#0f766e', accuracy: 0.78, minMs: 2200, maxMs: 5600 },
  advanced: { name: 'AI Rival (上級)', rating: 1760, color: '#be123c', accuracy: 0.92, minMs: 1300, maxMs: 3600 },
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function getMeaningText(word: WordEntry, scope: BattleSettings['meaningScope']): string {
  if (scope === 'primary') {
    const p = word.meanings.find((m) => m.isPrimary) ?? word.meanings[0];
    return p?.text ?? '';
  }
  if (scope === 'secondary') {
    const secs = word.meanings.filter((m) => !m.isPrimary && m.index > 1);
    if (secs.length > 0) return secs[Math.floor(Math.random() * secs.length)].text;
    return word.meanings[word.meanings.length - 1]?.text ?? '';
  }
  return word.meanings[Math.floor(Math.random() * word.meanings.length)]?.text ?? '';
}

function blankSentence(sentence: string, target: string): string {
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(escaped, 'i');
  return re.test(sentence) ? sentence.replace(re, '______') : sentence;
}

interface GeneratedQ {
  payload: BattleQuestionPayload;
  correctChoiceId: string;
  correctText: string;
  word: WordEntry;
}

function buildQuestions(words: WordEntry[], settings: BattleSettings): GeneratedQ[] {
  let pool = words.filter((w) => {
    if (w.id < settings.rangeStart || w.id > settings.rangeEnd) return false;
    if (settings.part !== 'ALL' && w.part !== settings.part) return false;
    if (settings.cefr !== 'ALL' && w.primaryCefr !== settings.cefr) return false;
    if (settings.meaningScope === 'secondary' && w.meanings.length < 2) return false;
    if (settings.quizMode === 'cloze_choice') {
      return w.examples.some((ex) => Boolean(ex.highlightEn || ex.en.toLowerCase().includes(w.word.toLowerCase())));
    }
    return true;
  });

  if (pool.length < 4) {
    pool = words.filter((w) => (settings.quizMode === 'cloze_choice' ? w.examples.length > 0 : true));
  }

  const selected = shuffle(pool).slice(0, settings.questionCount);
  const distractorPool = pool.length >= 20 ? pool : words;
  const timeLimitMs = settings.quizMode === 'typing' ? 15000 : 10000;

  return selected.map((word, idx) => {
    const meaning = getMeaningText(word, settings.meaningScope);
    const distractors = shuffle(distractorPool.filter((w) => w.id !== word.id)).slice(0, 3);

    if (settings.quizMode === 'en_to_ja') {
      const correctId = `c_${word.id}`;
      return {
        word,
        correctChoiceId: correctId,
        correctText: meaning,
        payload: {
          index: idx,
          total: selected.length,
          wordId: word.id,
          mode: 'en_to_ja',
          prompt: word.word,
          subPrompt: word.phonetics[0]?.ipa ?? null,
          pronunciationWord: word.word,
          choices: shuffle([
            { id: correctId, label: meaning, wordId: word.id },
            ...distractors.map((d) => ({ id: `c_${d.id}`, label: getMeaningText(d, settings.meaningScope), wordId: d.id })),
          ]),
          timeLimitMs,
          startedAt: 0,
        },
      };
    }

    if (settings.quizMode === 'ja_to_en') {
      const correctId = `c_${word.id}`;
      return {
        word,
        correctChoiceId: correctId,
        correctText: word.word.toLowerCase(),
        payload: {
          index: idx,
          total: selected.length,
          wordId: word.id,
          mode: 'ja_to_en',
          prompt: meaning,
          subPrompt: word.meanings[0]?.pos ? `品詞: ${word.meanings[0].pos}` : null,
          pronunciationWord: null,
          choices: shuffle([
            { id: correctId, label: word.word, wordId: word.id },
            ...distractors.map((d) => ({ id: `c_${d.id}`, label: d.word, wordId: d.id })),
          ]),
          timeLimitMs,
          startedAt: 0,
        },
      };
    }

    if (settings.quizMode === 'cloze_choice') {
      const ex = word.examples.find((e) => e.highlightEn) ?? word.examples[0] ?? { en: `Use ${word.word}.`, ja: meaning, highlightEn: word.word };
      const target = ex.highlightEn || word.word;
      const correctId = `c_${word.id}`;
      return {
        word,
        correctChoiceId: correctId,
        correctText: target.toLowerCase(),
        payload: {
          index: idx,
          total: selected.length,
          wordId: word.id,
          mode: 'cloze_choice',
          prompt: blankSentence(ex.en, target),
          subPrompt: ex.ja || meaning,
          pronunciationWord: null,
          choices: shuffle([
            { id: correctId, label: target, wordId: word.id },
            ...distractors.map((d) => ({ id: `c_${d.id}`, label: d.word, wordId: d.id })),
          ]),
          timeLimitMs,
          startedAt: 0,
        },
      };
    }

    return {
      word,
      correctChoiceId: word.word.toLowerCase(),
      correctText: word.word.toLowerCase(),
      payload: {
        index: idx,
        total: selected.length,
        wordId: word.id,
        mode: 'typing',
        prompt: meaning,
        subPrompt: word.meanings[0]?.pos ? `品詞: ${word.meanings[0].pos}` : null,
        pronunciationWord: null,
        choices: [],
        answerLength: word.word.length,
        firstChar: word.word[0] ?? '',
        timeLimitMs,
        startedAt: 0,
      },
    };
  });
}

function calcEloDelta(myRating: number, oppRating: number, score: number, kFactor: number): number {
  const expected = 1 / (1 + Math.pow(10, (oppRating - myRating) / 400));
  return Math.round(kFactor * (score - expected));
}

function makePlayer(user: PublicUser, isHost: boolean): BattlePlayerPublic {
  return {
    socketId: `fb_${user.id}`,
    userId: user.id,
    username: user.username,
    avatarColor: user.avatarColor,
    avatarInitials: user.avatarInitials,
    rating: user.rating,
    isHost,
    isAi: false,
    ready: false,
    score: 0,
    hp: 100,
    combo: 0,
    maxCombo: 0,
    correctCount: 0,
    totalTimeMs: 0,
    status: 'waiting',
    lastAnswerMs: null,
  };
}

interface RtdbAnswer {
  userId: number;
  choiceId?: string;
  typedText?: string;
  answeredAt: number;
}

interface RtdbRoomDoc {
  code: string;
  phase: BattleRoomPublic['phase'];
  settings: BattleSettings;
  players: Record<string, BattlePlayerPublic>;
  countdownSeconds?: number;
  currentIndex?: number;
  currentQuestion?: BattleQuestionPayload;
  lastReveal?: BattleRoundReveal;
  result?: BattleResultPayload;
  answers?: Record<string, Record<string, RtdbAnswer>>;
}

export class FirebaseBattleClient {
  private user: PublicUser;
  private words: WordEntry[];
  private onRoom: (room: BattleRoomPublic | null) => void;
  private onQuickWaiting: (waiting: boolean) => void;

  private roomUnsub: Unsubscribe | null = null;
  private queueUnsub: Unsubscribe | null = null;
  private currentCode: string | null = null;
  private isHost = false;
  private timers: number[] = [];

  // Host-only match state
  private questions: GeneratedQ[] = [];
  private currentIndex = 0;
  private questionStartedAt = 0;
  private resolvingRound = false;
  private graceTimer: number | null = null;
  private graceRound = -1;
  private pendingNext: { someoneDead: boolean; isLast: boolean } | null = null;
  private advancing = false;
  private scoreHistoryMap = new Map<number, number[]>();
  private hpHistoryMap = new Map<number, number[]>();
  private ratingBeforeMap = new Map<number, number>();
  private wordResults: Array<{ wordId: number; word: string; primaryMeaning: string; resultsByUser: Record<number, boolean> }> = [];
  private latestDoc: RtdbRoomDoc | null = null;

  constructor(
    user: PublicUser,
    words: WordEntry[],
    onRoom: (room: BattleRoomPublic | null) => void,
    onQuickWaiting: (waiting: boolean) => void
  ) {
    this.user = user;
    this.words = words;
    this.onRoom = onRoom;
    this.onQuickWaiting = onQuickWaiting;
  }

  private clearTimers() {
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers = [];
  }

  private clearGrace() {
    if (this.graceTimer !== null) window.clearTimeout(this.graceTimer);
    this.graceTimer = null;
    this.graceRound = -1;
  }

  /** ユーザー情報・単語データの再読み込みでルームを退出しないよう、参照だけ更新する */
  updateIdentity(user: PublicUser, words: WordEntry[]) {
    this.user = user;
    this.words = words;
  }

  private subscribeRoom(code: string) {
    const db = getRtdb();
    if (!db) return;
    if (this.roomUnsub) this.roomUnsub();
    this.currentCode = code;
    const roomRef = ref(db, `${RTDB_NS}/rooms/${code}`);

    this.roomUnsub = onValue(roomRef, (snap) => {
      const doc = snap.val() as RtdbRoomDoc | null;
      if (!doc) {
        this.latestDoc = null;
        this.onRoom(null);
        return;
      }
      this.latestDoc = doc;
      const players = Object.values(doc.players || {}).sort((a, b) => (a.isHost ? -1 : 1));
      const publicRoom: BattleRoomPublic = {
        code: doc.code,
        phase: doc.phase,
        settings: doc.settings,
        players,
        countdownSeconds: doc.countdownSeconds,
        currentQuestion: doc.currentQuestion,
        lastReveal: doc.lastReveal,
        result: doc.result,
      };
      this.onRoom(publicRoom);

      // Host orchestration checks
      if (this.isHost) {
        if (doc.phase === 'lobby' && players.length === 2 && players.every((p) => p.ready)) {
          this.hostStartMatch(doc);
        } else if (doc.phase === 'playing' && !this.resolvingRound) {
          const roundKey = String(this.currentIndex);
          const roundAnswers = doc.answers?.[roundKey] || {};
          if (players.length > 0 && players.every((p) => Boolean(roundAnswers[String(p.userId)]))) {
            // 全員回答後も3秒間は選択変更を受け付けてから判定する
            if (this.graceRound !== this.currentIndex) {
              this.clearGrace();
              this.graceRound = this.currentIndex;
              const roundAtSchedule = this.currentIndex;
              this.graceTimer = window.setTimeout(() => {
                this.graceTimer = null;
                const latest = this.latestDoc;
                if (
                  latest &&
                  latest.phase === 'playing' &&
                  this.currentIndex === roundAtSchedule &&
                  !this.resolvingRound
                ) {
                  this.hostResolveRound(latest);
                }
              }, 3000);
            }
          }
        } else if (doc.phase === 'finished' && players.length === 2 && players.every((p) => p.ready)) {
          this.hostStartMatch(doc);
        }
      }
    });
  }

  async createRoom(customSettings?: Partial<BattleSettings>): Promise<{ ok: boolean; code?: string; error?: string }> {
    const db = getRtdb();
    if (!db) return { ok: false, error: 'Firebase設定が未構成です。' };
    await this.leave();

    const code = generateRoomCode();
    this.isHost = true;
    const settings: BattleSettings = { ...DEFAULT_SETTINGS, ...(customSettings || {}) };
    const doc: RtdbRoomDoc = {
      code,
      phase: 'lobby',
      settings,
      players: {
        [String(this.user.id)]: makePlayer(this.user, true),
      },
    };

    const roomRef = ref(db, `${RTDB_NS}/rooms/${code}`);
    await set(roomRef, doc);
    this.subscribeRoom(code);
    return { ok: true, code };
  }

  async joinRoom(rawCode: string): Promise<{ ok: boolean; error?: string }> {
    const db = getRtdb();
    if (!db) return { ok: false, error: 'Firebase設定が未構成です。' };
    const code = rawCode.trim().toUpperCase();
    const roomRef = ref(db, `${RTDB_NS}/rooms/${code}`);
    const snap = await get(roomRef);
    const doc = snap.val() as RtdbRoomDoc | null;
    if (!doc) return { ok: false, error: 'ルームが見つかりません。コードを確認してください。' };
    if (doc.phase !== 'lobby') return { ok: false, error: 'このルームはすでに対戦中です。' };
    const players = Object.values(doc.players || {});
    if (players.length >= 2 && !players.some((p) => p.userId === this.user.id))
      return { ok: false, error: 'このルームは満員です（最大2名）。' };

    await this.leave();
    this.isHost = false;
    const pRef = ref(db, `${RTDB_NS}/rooms/${code}/players/${this.user.id}`);
    await set(pRef, makePlayer(this.user, false));
    this.subscribeRoom(code);
    return { ok: true };
  }

  async updateSettings(partial: Partial<BattleSettings>) {
    const db = getRtdb();
    if (!db || !this.currentCode || !this.isHost) return;
    await update(ref(db, `${RTDB_NS}/rooms/${this.currentCode}/settings`), partial);
  }

  async toggleReady() {
    const db = getRtdb();
    if (!db || !this.currentCode || !this.latestDoc) return;
    const me = this.latestDoc.players?.[String(this.user.id)];
    if (!me) return;
    await update(ref(db, `${RTDB_NS}/rooms/${this.currentCode}/players/${this.user.id}`), { ready: !me.ready });
  }

  async forceStart() {
    if (!this.isHost || !this.latestDoc) return;
    const players = Object.values(this.latestDoc.players || {});
    if (players.length < 2) return;
    this.hostStartMatch(this.latestDoc);
  }

  async submitAnswer(payload: { choiceId?: string; typedText?: string }) {
    const db = getRtdb();
    if (!db || !this.currentCode || !this.latestDoc || this.latestDoc.phase !== 'playing') return;
    const roundKey = String(this.latestDoc.currentIndex ?? 0);
    const ansRef = ref(db, `${RTDB_NS}/rooms/${this.currentCode}/answers/${roundKey}/${this.user.id}`);
    await set(ansRef, {
      userId: this.user.id,
      ...payload,
      answeredAt: Date.now(),
    });
    await update(ref(db, `${RTDB_NS}/rooms/${this.currentCode}/players/${this.user.id}`), { status: 'answered' });
  }

  async rematch() {
    const db = getRtdb();
    if (!db || !this.currentCode) return;
    await update(ref(db, `${RTDB_NS}/rooms/${this.currentCode}/players/${this.user.id}`), { ready: true });
  }

  async abortToLobby() {
    const db = getRtdb();
    if (!db || !this.currentCode) return;
    this.clearTimers();
    this.clearGrace();
    this.resolvingRound = false;
    this.pendingNext = null;
    this.advancing = false;
    this.currentIndex = 0;
    const snap = await get(ref(db, `${RTDB_NS}/rooms/${this.currentCode}`));
    const doc = snap.val() as { players?: Record<string, BattlePlayerPublic> } | null;
    if (!doc) return;
    const resetPlayers: Record<string, BattlePlayerPublic> = {};
    for (const [k, p] of Object.entries(doc.players || {})) {
      resetPlayers[k] = {
        ...p,
        ready: false,
        score: 0,
        hp: 100,
        combo: 0,
        maxCombo: 0,
        correctCount: 0,
        totalTimeMs: 0,
        status: 'waiting',
        lastAnswerMs: null,
      };
    }
    await update(ref(db, `${RTDB_NS}/rooms/${this.currentCode}`), {
      // LEAPのphaseに'waiting'は無い（ロビーは'lobby'）。'waiting'だと
      // どの画面にも一致せず空の対戦画面になり、再戦も再参加もできない
      phase: 'lobby',
      countdownSeconds: null,
      currentIndex: 0,
      currentQuestion: null,
      players: resetPlayers,
      answers: null,
      lastReveal: null,
      result: null,
    });
  }

  async quickJoin(rule: BattleRule, quizMode: BattleQuizMode) {
    const db = getRtdb();
    if (!db) return;
    await this.leave();
    this.onQuickWaiting(true);

    const queueRef = ref(db, `${RTDB_NS}/quickQueue`);
    const snap = await get(queueRef);
    const entries = (snap.val() || {}) as Record<string, { user: PublicUser; rule: BattleRule; quizMode: BattleQuizMode; createdAt: number }>;
    const match = Object.values(entries).find((e) => e.user.id !== this.user.id);

    if (match) {
      await remove(ref(db, `${RTDB_NS}/quickQueue/${match.user.id}`));
      const res = await this.createRoom({ rule: match.rule, quizMode: match.quizMode });
      if (res.ok && res.code) {
        await set(ref(db, `${RTDB_NS}/quickMatches/${match.user.id}`), res.code);
        await update(ref(db, `${RTDB_NS}/rooms/${res.code}/players/${this.user.id}`), { ready: true });
      }
      this.onQuickWaiting(false);
      return;
    }

    const myQRef = ref(db, `${RTDB_NS}/quickQueue/${this.user.id}`);
    await set(myQRef, { user: this.user, rule, quizMode, createdAt: Date.now() });
    onDisconnect(myQRef).remove().catch(() => {});

    const matchRef = ref(db, `${RTDB_NS}/quickMatches/${this.user.id}`);
    this.queueUnsub = onValue(matchRef, async (s) => {
      const code = s.val() as string | null;
      if (code) {
        await remove(matchRef);
        this.queueUnsub?.();
        this.queueUnsub = null;
        this.onQuickWaiting(false);
        await this.joinRoom(code);
        await update(ref(db, `${RTDB_NS}/rooms/${code}/players/${this.user.id}`), { ready: true });
      }
    });
  }

  async cancelQuick() {
    const db = getRtdb();
    if (this.queueUnsub) {
      this.queueUnsub();
      this.queueUnsub = null;
    }
    if (db) {
      await remove(ref(db, `${RTDB_NS}/quickQueue/${this.user.id}`)).catch(() => {});
    }
    this.onQuickWaiting(false);
  }

  async leave() {
    this.clearTimers();
    this.clearGrace();
    this.pendingNext = null;
    await this.cancelQuick();
    if (this.roomUnsub) {
      this.roomUnsub();
      this.roomUnsub = null;
    }
    const db = getRtdb();
    if (db && this.currentCode) {
      if (this.isHost) {
        await remove(ref(db, `${RTDB_NS}/rooms/${this.currentCode}`)).catch(() => {});
      } else {
        await remove(ref(db, `${RTDB_NS}/rooms/${this.currentCode}/players/${this.user.id}`)).catch(() => {});
      }
    }
    this.currentCode = null;
    this.isHost = false;
    this.latestDoc = null;
    this.onRoom(null);
  }

  // ==================== HOST ORCHESTRATION ====================
  private async hostStartMatch(doc: RtdbRoomDoc) {
    const db = getRtdb();
    if (!db || !this.currentCode) return;
    this.clearTimers();
    this.clearGrace();
    this.pendingNext = null;
    this.advancing = false;
    this.resolvingRound = false;
    this.questions = buildQuestions(this.words, doc.settings);
    this.currentIndex = 0;
    this.wordResults = [];
    this.scoreHistoryMap.clear();
    this.hpHistoryMap.clear();
    this.ratingBeforeMap.clear();

    const resetPlayers: Record<string, BattlePlayerPublic> = {};
    for (const [k, p] of Object.entries(doc.players)) {
      this.scoreHistoryMap.set(p.userId, [0]);
      this.hpHistoryMap.set(p.userId, [100]);
      this.ratingBeforeMap.set(p.userId, p.rating);
      resetPlayers[k] = {
        ...p,
        ready: false,
        score: 0,
        hp: 100,
        combo: 0,
        maxCombo: 0,
        correctCount: 0,
        totalTimeMs: 0,
        status: 'waiting',
        lastAnswerMs: null,
      };
    }

    await update(ref(db, `${RTDB_NS}/rooms/${this.currentCode}`), {
      phase: 'countdown',
      countdownSeconds: 3,
      players: resetPlayers,
      answers: null,
      lastReveal: null,
      result: null,
    });

    this.timers.push(
      window.setTimeout(() => {
        update(ref(db, `${RTDB_NS}/rooms/${this.currentCode}`), { countdownSeconds: 2 });
      }, 900),
      window.setTimeout(() => {
        update(ref(db, `${RTDB_NS}/rooms/${this.currentCode}`), { countdownSeconds: 1 });
      }, 1800),
      window.setTimeout(() => {
        this.hostStartRound();
      }, 2700)
    );
  }

  private async hostStartRound() {
    const db = getRtdb();
    if (!db || !this.currentCode) return;
    this.clearTimers();
    this.clearGrace();
    this.pendingNext = null;
    this.advancing = false;
    this.resolvingRound = false;

    const q = this.questions[this.currentIndex];
    if (!q) {
      await this.hostFinishMatch();
      return;
    }

    this.questionStartedAt = Date.now();
    const payload = { ...q.payload, startedAt: this.questionStartedAt };
    const playersUpdate: Record<string, unknown> = {};
    for (const k of Object.keys(this.latestDoc?.players || {})) {
      playersUpdate[`players/${k}/status`] = 'answering';
    }

    await update(ref(db, `${RTDB_NS}/rooms/${this.currentCode}`), {
      phase: 'playing',
      currentIndex: this.currentIndex,
      currentQuestion: payload,
      lastReveal: null,
      ...playersUpdate,
    });

    this.timers.push(
      window.setTimeout(() => {
        if (!this.resolvingRound && this.latestDoc?.phase === 'playing') {
          this.hostResolveRound(this.latestDoc);
        }
      }, payload.timeLimitMs + 250)
    );
  }

  private async hostResolveRound(doc: RtdbRoomDoc) {
    const db = getRtdb();
    if (!db || !this.currentCode || this.resolvingRound) return;
    this.resolvingRound = true;
    this.clearTimers();
    this.clearGrace();

    const q = this.questions[this.currentIndex];
    if (!q) return;
    const timeLimit = q.payload.timeLimitMs;
    const roundAnswers = doc.answers?.[String(this.currentIndex)] || {};
    const players = Object.values(doc.players || {});

    const roundInfo = new Map<number, { isCorrect: boolean; answerMs: number; scoreDelta: number; hpDelta: number }>();

    for (const p of players) {
      const ans = roundAnswers[String(p.userId)];
      let isCorrect = false;
      let answerMs = timeLimit;
      if (ans) {
        answerMs = Math.min(timeLimit, Math.max(60, ans.answeredAt - this.questionStartedAt));
        if (q.payload.mode === 'typing') {
          isCorrect = String(ans.typedText || '').trim().toLowerCase() === q.correctText;
        } else {
          isCorrect = ans.choiceId === q.correctChoiceId;
        }
      }

      let scoreDelta = 0;
      if (isCorrect) {
        p.combo += 1;
        p.maxCombo = Math.max(p.maxCombo, p.combo);
        p.correctCount += 1;
        p.totalTimeMs += answerMs;
        p.status = 'correct';
        const remaining = Math.max(0, timeLimit - answerMs);
        const base = 100 + (remaining / timeLimit) * 100;
        const mult = 1 + Math.min(p.combo - 1, 5) * 0.15;
        scoreDelta = Math.round(base * mult);
        p.score += scoreDelta;
      } else {
        p.combo = 0;
        p.status = ans ? 'wrong' : 'timeout';
        p.totalTimeMs += answerMs;
      }
      p.lastAnswerMs = answerMs;
      roundInfo.set(p.userId, { isCorrect, answerMs, scoreDelta, hpDelta: 0 });
    }

    if (doc.settings.rule === 'survival' && players.length === 2) {
      const [a, b] = players;
      const ra = roundInfo.get(a.userId)!;
      const rb = roundInfo.get(b.userId)!;
      const calcAtk = (p: BattlePlayerPublic, ms: number) => {
        const remaining = Math.max(0, timeLimit - ms);
        const raw = 14 + (remaining / timeLimit) * 10;
        const mult = 1 + Math.min(Math.max(0, p.combo - 1), 4) * 0.12;
        return Math.round(raw * mult);
      };

      if (ra.isCorrect && rb.isCorrect) {
        if (ra.answerMs <= rb.answerMs) rb.hpDelta = -calcAtk(a, ra.answerMs);
        else ra.hpDelta = -calcAtk(b, rb.answerMs);
      } else if (ra.isCorrect && !rb.isCorrect) {
        rb.hpDelta = -(calcAtk(a, ra.answerMs) + 8);
      } else if (!ra.isCorrect && rb.isCorrect) {
        ra.hpDelta = -(calcAtk(b, rb.answerMs) + 8);
      } else {
        ra.hpDelta = -10;
        rb.hpDelta = -10;
      }

      for (const p of players) {
        const inf = roundInfo.get(p.userId)!;
        p.hp = Math.max(0, Math.min(100, p.hp + inf.hpDelta));
      }
    }

    const resultsByUser: Record<number, boolean> = {};
    const updatedPlayers: Record<string, BattlePlayerPublic> = {};
    for (const p of players) {
      const inf = roundInfo.get(p.userId)!;
      resultsByUser[p.userId] = inf.isCorrect;
      this.scoreHistoryMap.get(p.userId)?.push(p.score);
      this.hpHistoryMap.get(p.userId)?.push(p.hp);
      updatedPlayers[String(p.userId)] = p;
    }

    this.wordResults.push({
      wordId: q.word.id,
      word: q.word.word,
      primaryMeaning: q.word.meanings.find((m) => m.isPrimary)?.text ?? q.word.meanings[0]?.text ?? '',
      resultsByUser,
    });

    const correctChoice = q.payload.choices.find((c) => c.id === q.correctChoiceId);
    const revealMs = 0; // 自動進行しない。ホストの「次へ」で進む
    const reveal: BattleRoundReveal = {
      index: this.currentIndex,
      wordId: q.word.id,
      word: q.word.word,
      correctChoiceId: q.correctChoiceId,
      correctLabel: correctChoice?.label ?? q.word.word,
      phonetic: q.word.phonetics[0]?.ipa ?? null,
      playerResults: players.map((p) => {
        const inf = roundInfo.get(p.userId)!;
        return {
          userId: p.userId,
          username: p.username,
          isCorrect: inf.isCorrect,
          answerMs: inf.answerMs,
          scoreDelta: inf.scoreDelta,
          hpDelta: inf.hpDelta,
          newScore: p.score,
          newHp: p.hp,
          combo: p.combo,
        };
      }),
      nextInMs: revealMs,
    };

    await update(ref(db, `${RTDB_NS}/rooms/${this.currentCode}`), {
      phase: 'reveal',
      players: updatedPlayers,
      lastReveal: reveal,
    });

    const someoneDead = doc.settings.rule === 'survival' && players.some((p) => p.hp <= 0);
    const isLast = this.currentIndex + 1 >= this.questions.length;
    this.pendingNext = { someoneDead, isLast };
  }

  /** ホストが「次へ」を押したときだけ次の問題（または結果）へ進む */
  async nextRound() {
    if (!this.isHost || this.advancing || !this.pendingNext) return;
    if (this.latestDoc?.phase !== 'reveal') return;
    this.advancing = true;
    const { someoneDead, isLast } = this.pendingNext;
    this.pendingNext = null;
    if (someoneDead || isLast) {
      await this.hostFinishMatch();
    } else {
      this.currentIndex += 1;
      await this.hostStartRound();
    }
    this.advancing = false;
  }

  private async hostFinishMatch() {
    const db = getRtdb();
    if (!db || !this.currentCode || !this.latestDoc) return;
    const doc = this.latestDoc;
    const players = Object.values(doc.players || {});
    const rounds = Math.max(1, this.wordResults.length);

    let winnerUserId: number | null = null;
    if (players.length >= 2) {
      const sorted = [...players].sort((a, b) =>
        doc.settings.rule === 'survival' ? b.hp - a.hp || b.score - a.score : b.score - a.score || a.totalTimeMs - b.totalTimeMs
      );
      const m = (p: BattlePlayerPublic) => (doc.settings.rule === 'survival' ? p.hp : p.score);
      if (m(sorted[0]) > m(sorted[1])) winnerUserId = sorted[0].userId;
    }

    const deltas = new Map<number, number>();
    if (players.length === 2) {
      const [p1, p2] = players;
      const r1 = this.ratingBeforeMap.get(p1.userId) ?? p1.rating;
      const r2 = this.ratingBeforeMap.get(p2.userId) ?? p2.rating;
      const s1 = winnerUserId === null ? 0.5 : winnerUserId === p1.userId ? 1 : 0;
      deltas.set(p1.userId, calcEloDelta(r1, r2, s1, 32));
      deltas.set(p2.userId, calcEloDelta(r2, r1, 1 - s1, 32));
    }

    const result: BattleResultPayload = {
      roomCode: doc.code,
      rule: doc.settings.rule,
      winnerUserId,
      players: players.map((p) => {
        const before = this.ratingBeforeMap.get(p.userId) ?? p.rating;
        const delta = deltas.get(p.userId) ?? 0;
        return {
          userId: p.userId,
          username: p.username,
          avatarColor: p.avatarColor,
          avatarInitials: p.avatarInitials,
          isAi: false,
          score: p.score,
          hp: p.hp,
          correctCount: p.correctCount,
          totalQuestions: rounds,
          accuracy: Math.round((p.correctCount / rounds) * 1000) / 10,
          avgTimeMs: Math.round(p.totalTimeMs / rounds),
          maxCombo: p.maxCombo,
          ratingBefore: before,
          ratingAfter: Math.max(800, before + delta),
          ratingDelta: delta,
          scoreHistory: this.scoreHistoryMap.get(p.userId) ?? [0],
          hpHistory: this.hpHistoryMap.get(p.userId) ?? [100],
        };
      }),
      words: this.wordResults,
    };

    const nextPlayers: Record<string, BattlePlayerPublic> = {};
    for (const p of players) {
      const delta = deltas.get(p.userId) ?? 0;
      nextPlayers[String(p.userId)] = {
        ...p,
        ready: false,
        rating: Math.max(800, (this.ratingBeforeMap.get(p.userId) ?? p.rating) + delta),
      };
    }

    await update(ref(db, `${RTDB_NS}/rooms/${this.currentCode}`), {
      phase: 'finished',
      players: nextPlayers,
      result,
    });
  }
}

// ==================== SERVERLESS BROWSER AI BATTLE ====================
export class LocalAiBattleSession {
  private user: PublicUser;
  private words: WordEntry[];
  private onRoom: (room: BattleRoomPublic | null) => void;
  private timers: number[] = [];
  private room: BattleRoomPublic | null = null;
  private questions: GeneratedQ[] = [];
  private currentIndex = 0;
  private questionStartedAt = 0;
  private aiDifficulty: AiDifficulty = 'intermediate';
  private answeredMap = new Map<number, { isCorrect: boolean; ms: number }>();
  private graceTimer: number | null = null;
  private pendingNext: { dead: boolean; last: boolean } | null = null;
  private scoreHist = new Map<number, number[]>();
  private hpHist = new Map<number, number[]>();
  private wordResults: Array<{ wordId: number; word: string; primaryMeaning: string; resultsByUser: Record<number, boolean> }> = [];

  constructor(user: PublicUser, words: WordEntry[], onRoom: (room: BattleRoomPublic | null) => void) {
    this.user = user;
    this.words = words;
    this.onRoom = onRoom;
  }

  private clearTimers() {
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers = [];
  }

  private clearGrace() {
    if (this.graceTimer !== null) window.clearTimeout(this.graceTimer);
    this.graceTimer = null;
  }

  updateIdentity(user: PublicUser, words: WordEntry[]) {
    this.user = user;
    this.words = words;
  }

  private emit() {
    this.onRoom(this.room ? { ...this.room, players: this.room.players.map((p) => ({ ...p })) } : null);
  }

  start(difficulty: AiDifficulty, customSettings?: Partial<BattleSettings>) {
    this.clearTimers();
    this.clearGrace();
    this.pendingNext = null;
    this.aiDifficulty = difficulty;
    const settings: BattleSettings = { ...DEFAULT_SETTINGS, ...(customSettings || {}) };
    const prof = AI_PROFILES[difficulty];
    const me = makePlayer(this.user, true);
    me.ready = true;
    const ai: BattlePlayerPublic = {
      socketId: 'local_ai',
      userId: -100,
      username: prof.name,
      avatarColor: prof.color,
      avatarInitials: 'AI',
      rating: prof.rating,
      isHost: false,
      isAi: true,
      ready: true,
      score: 0,
      hp: 100,
      combo: 0,
      maxCombo: 0,
      correctCount: 0,
      totalTimeMs: 0,
      status: 'waiting',
      lastAnswerMs: null,
    };

    this.questions = buildQuestions(this.words, settings);
    this.currentIndex = 0;
    this.wordResults = [];
    this.scoreHist.set(me.userId, [0]);
    this.scoreHist.set(ai.userId, [0]);
    this.hpHist.set(me.userId, [100]);
    this.hpHist.set(ai.userId, [100]);

    this.room = {
      code: 'AI-SOLO',
      phase: 'countdown',
      settings,
      players: [me, ai],
      countdownSeconds: 3,
    };
    this.emit();

    this.timers.push(
      window.setTimeout(() => {
        if (this.room) {
          this.room.countdownSeconds = 2;
          this.emit();
        }
      }, 900),
      window.setTimeout(() => {
        if (this.room) {
          this.room.countdownSeconds = 1;
          this.emit();
        }
      }, 1800),
      window.setTimeout(() => this.startRound(), 2700)
    );
  }

  private startRound() {
    if (!this.room) return;
    this.clearTimers();
    this.clearGrace();
    this.pendingNext = null;
    const q = this.questions[this.currentIndex];
    if (!q) {
      this.finish();
      return;
    }

    this.answeredMap.clear();
    this.questionStartedAt = Date.now();
    this.room.phase = 'playing';
    this.room.currentQuestion = { ...q.payload, startedAt: this.questionStartedAt };
    this.room.lastReveal = undefined;
    this.room.players.forEach((p) => (p.status = 'answering'));
    this.emit();

    const prof = AI_PROFILES[this.aiDifficulty];
    const aiDelay = Math.min(
      q.payload.timeLimitMs - 500,
      Math.floor(prof.minMs + Math.random() * (prof.maxMs - prof.minMs))
    );

    this.timers.push(
      window.setTimeout(() => {
        if (this.room?.phase !== 'playing') return;
        this.answeredMap.set(-100, { isCorrect: Math.random() < prof.accuracy, ms: aiDelay });
        const aiP = this.room.players.find((p) => p.isAi);
        if (aiP) aiP.status = 'answered';
        if (this.answeredMap.size >= 2) this.scheduleGraceResolve();
        else this.emit();
      }, aiDelay),
      window.setTimeout(() => {
        if (this.room?.phase === 'playing') this.resolveRound();
      }, q.payload.timeLimitMs + 150)
    );
  }

  private scheduleGraceResolve() {
    if (this.graceTimer !== null) return;
    // 全員回答後も2.5秒間は選択変更を受け付けてから判定する
    this.graceTimer = window.setTimeout(() => {
      this.graceTimer = null;
      if (this.room?.phase === 'playing') this.resolveRound();
    }, 2500);
  }

  submitAnswer(payload: { choiceId?: string; typedText?: string }) {
    if (!this.room || this.room.phase !== 'playing') return;
    const q = this.questions[this.currentIndex];
    if (!q) return;
    const ms = Math.min(q.payload.timeLimitMs, Math.max(50, Date.now() - this.questionStartedAt));
    const isCorrect =
      q.payload.mode === 'typing'
        ? String(payload.typedText || '').trim().toLowerCase() === q.correctText
        : payload.choiceId === q.correctChoiceId;

    this.answeredMap.set(this.user.id, { isCorrect, ms });
    const me = this.room.players.find((p) => p.userId === this.user.id);
    if (me) me.status = 'answered';
    if (this.answeredMap.size >= 2) this.scheduleGraceResolve();
    else this.emit();
  }

  private resolveRound() {
    if (!this.room || this.room.phase !== 'playing') return;
    this.clearTimers();
    this.clearGrace();
    const q = this.questions[this.currentIndex];
    if (!q) return;
    const timeLimit = q.payload.timeLimitMs;
    this.room.phase = 'reveal';

    const scoreDeltas = new Map<number, number>();
    const hpDeltas = new Map<number, number>();

    for (const p of this.room.players) {
      const ans = this.answeredMap.get(p.userId);
      const ok = Boolean(ans?.isCorrect);
      const ms = ans?.ms ?? timeLimit;
      if (ok) {
        p.combo += 1;
        p.maxCombo = Math.max(p.maxCombo, p.combo);
        p.correctCount += 1;
        p.totalTimeMs += ms;
        p.status = 'correct';
        const d = Math.round((100 + ((timeLimit - ms) / timeLimit) * 100) * (1 + Math.min(p.combo - 1, 5) * 0.15));
        p.score += d;
        scoreDeltas.set(p.userId, d);
      } else {
        p.combo = 0;
        p.status = ans ? 'wrong' : 'timeout';
        p.totalTimeMs += ms;
        scoreDeltas.set(p.userId, 0);
      }
      p.lastAnswerMs = ms;
      hpDeltas.set(p.userId, 0);
      if (!p.isAi) {
        api.recordAnswer(q.word.id, `battle_${this.room.settings.quizMode}`, ok, ms).catch(() => {});
      }
    }

    if (this.room.settings.rule === 'survival') {
      const [a, b] = this.room.players;
      const okA = Boolean(this.answeredMap.get(a.userId)?.isCorrect);
      const okB = Boolean(this.answeredMap.get(b.userId)?.isCorrect);
      const msA = a.lastAnswerMs ?? timeLimit;
      const msB = b.lastAnswerMs ?? timeLimit;
      const atk = (p: BattlePlayerPublic, ms: number) =>
        Math.round((14 + ((timeLimit - ms) / timeLimit) * 10) * (1 + Math.min(Math.max(0, p.combo - 1), 4) * 0.12));

      if (okA && okB) {
        if (msA <= msB) hpDeltas.set(b.userId, -atk(a, msA));
        else hpDeltas.set(a.userId, -atk(b, msB));
      } else if (okA && !okB) hpDeltas.set(b.userId, -(atk(a, msA) + 8));
      else if (!okA && okB) hpDeltas.set(a.userId, -(atk(b, msB) + 8));
      else {
        hpDeltas.set(a.userId, -10);
        hpDeltas.set(b.userId, -10);
      }

      for (const p of this.room.players) {
        p.hp = Math.max(0, Math.min(100, p.hp + (hpDeltas.get(p.userId) ?? 0)));
      }
    }

    const resultsByUser: Record<number, boolean> = {};
    for (const p of this.room.players) {
      resultsByUser[p.userId] = Boolean(this.answeredMap.get(p.userId)?.isCorrect);
      this.scoreHist.get(p.userId)?.push(p.score);
      this.hpHist.get(p.userId)?.push(p.hp);
    }

    this.wordResults.push({
      wordId: q.word.id,
      word: q.word.word,
      primaryMeaning: q.word.meanings.find((m) => m.isPrimary)?.text ?? q.word.meanings[0]?.text ?? '',
      resultsByUser,
    });

    const correctChoice = q.payload.choices.find((c) => c.id === q.correctChoiceId);
    this.room.lastReveal = {
      index: this.currentIndex,
      wordId: q.word.id,
      word: q.word.word,
      correctChoiceId: q.correctChoiceId,
      correctLabel: correctChoice?.label ?? q.word.word,
      phonetic: q.word.phonetics[0]?.ipa ?? null,
      playerResults: this.room.players.map((p) => ({
        userId: p.userId,
        username: p.username,
        isCorrect: resultsByUser[p.userId],
        answerMs: p.lastAnswerMs,
        scoreDelta: scoreDeltas.get(p.userId) ?? 0,
        hpDelta: hpDeltas.get(p.userId) ?? 0,
        newScore: p.score,
        newHp: p.hp,
        combo: p.combo,
      })),
      nextInMs: 0, // 自動進行しない。「次へ」で進む
    };
    this.emit();

    const dead = this.room.settings.rule === 'survival' && this.room.players.some((p) => p.hp <= 0);
    const last = this.currentIndex + 1 >= this.questions.length;
    this.pendingNext = { dead, last };
  }

  nextRound() {
    if (!this.room || this.room.phase !== 'reveal' || !this.pendingNext) return;
    const { dead, last } = this.pendingNext;
    this.pendingNext = null;
    if (dead || last) this.finish();
    else {
      this.currentIndex += 1;
      this.startRound();
    }
  }

  private finish() {
    if (!this.room) return;
    this.clearTimers();
    this.room.phase = 'finished';
    const rounds = Math.max(1, this.wordResults.length);
    const [p1, p2] = this.room.players;
    const metric = (p: BattlePlayerPublic) => (this.room!.settings.rule === 'survival' ? p.hp : p.score);
    const winnerUserId = metric(p1) === metric(p2) ? null : metric(p1) > metric(p2) ? p1.userId : p2.userId;

    this.room.result = {
      roomCode: 'AI-SOLO',
      rule: this.room.settings.rule,
      winnerUserId,
      players: this.room.players.map((p) => ({
        userId: p.userId,
        username: p.username,
        avatarColor: p.avatarColor,
        avatarInitials: p.avatarInitials,
        isAi: p.isAi,
        score: p.score,
        hp: p.hp,
        correctCount: p.correctCount,
        totalQuestions: rounds,
        accuracy: Math.round((p.correctCount / rounds) * 1000) / 10,
        avgTimeMs: Math.round(p.totalTimeMs / rounds),
        maxCombo: p.maxCombo,
        ratingBefore: p.rating,
        ratingAfter: p.rating,
        ratingDelta: 0,
        scoreHistory: this.scoreHist.get(p.userId) ?? [0],
        hpHistory: this.hpHist.get(p.userId) ?? [100],
      })),
      words: this.wordResults,
    };
    this.emit();
  }

  rematch() {
    if (!this.room) return;
    this.start(this.aiDifficulty, this.room.settings);
  }

  abortToLobby() {
    this.leave();
  }

  leave() {
    this.clearTimers();
    this.clearGrace();
    this.pendingNext = null;
    this.room = null;
    this.onRoom(null);
  }
}
