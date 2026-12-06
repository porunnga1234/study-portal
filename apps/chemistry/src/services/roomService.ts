import { initializeApp, getApps } from 'firebase/app';
import {
  getDatabase,
  ref,
  set,
  update,
  push,
  onValue,
  get,
  type Database,
} from 'firebase/database';
import type {
  BattlePlayer,
  BattleRoom,
  BattleRules,
  ChatMessage,
  ChatMessageType,
  PlayerAnswer,
} from '../types/chemistry';

export const DEFAULT_RULES: BattleRules = {
  unit: 'all',
  source: 'all',
  mode: 'mix',
  questionCount: 5,
  timeLimitSec: 15,
  lifeMode: false,
};

// 既定値は地理・英文法と共通の Realtime Database（chirimaster-8170e）。
// 環境変数が設定されていればそちらを優先する。
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyB1jtYewZmcvmQsWToC38qyf4IbPGZCIbg',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'chirimaster-8170e.firebaseapp.com',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || 'https://chirimaster-8170e-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'chirimaster-8170e',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:503602349557:web:f96446cd52e88a4aa0ccbc',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.databaseURL &&
    firebaseConfig.projectId
);

let db: Database | null = null;
if (isFirebaseConfigured) {
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  db = getDatabase(app);
}

export function generateRoomCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function getOrCreateLocalUserId(): string {
  const key = 'chemlab_user_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = 'u_' + Math.random().toString(36).slice(2, 10);
    localStorage.setItem(key, id);
  }
  return id;
}

export function calculatePoints(
  isCorrect: boolean,
  timeMs: number,
  timeLimitSec: number,
  nextCombo: number
): { points: number; timeBonus: number; multiplier: number } {
  if (!isCorrect) {
    return { points: 0, timeBonus: 0, multiplier: 1 };
  }
  const totalMs = timeLimitSec * 1000;
  const remainingRatio = Math.max(0, Math.min(1, (totalMs - timeMs) / totalMs));
  const timeBonus = Math.round(remainingRatio * 80);
  const multiplier = Number((1 + Math.min(Math.max(nextCombo - 1, 0), 5) * 0.15).toFixed(2));
  const points = Math.round((100 + timeBonus) * multiplier);
  return { points, timeBonus, multiplier };
}

// ==========================================
// Local Simulated Store (Fallback Mode)
// ==========================================

const localRooms: Record<string, BattleRoom> = {};
const localListeners: Record<string, Set<(room: BattleRoom | null) => void>> = {};

function notifyLocalRoom(roomId: string) {
  const room = localRooms[roomId] ? structuredClone(localRooms[roomId]) : null;
  localListeners[roomId]?.forEach((cb) => cb(room));
}

function createBotPlayer(): BattlePlayer {
  return {
    id: 'bot_rival_01',
    name: 'AIラボ先輩 (Bot)',
    isBot: true,
    ready: true,
    score: 0,
    combo: 0,
    maxCombo: 0,
    life: 3,
    answers: {},
  };
}

function appendLocalSystemChat(
  roomId: string,
  userId: string,
  userName: string,
  type: ChatMessageType,
  text: string,
  questionId?: string
) {
  const room = localRooms[roomId];
  if (!room) return;
  const msgId = 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  room.chat[msgId] = {
    id: msgId,
    userId,
    userName,
    type,
    text,
    questionId,
    timestamp: Date.now(),
  };
  notifyLocalRoom(roomId);
}

function scheduleBotReply(roomId: string, userText: string) {
  const room = localRooms[roomId];
  if (!room) return;
  const bot = Object.values(room.players).find((p) => p.isBot);
  if (!bot) return;

  let reply = '了解！いつでも準備OKだよ。';
  if (userText.includes('電気分解')) {
    reply = 'いいね、電気分解の電極反応ノックで勝負しよう！';
  } else if (userText.includes('範囲変えよう')) {
    reply = 'OK！ホストのルール設定で単元やソースを変えてみて。';
  } else if (userText.includes('もう1戦')) {
    reply = '受けて立つ！次は負けないよ🔥';
  } else if (userText.includes('準備OK')) {
    reply = 'こっちも準備完了！いつでもスタートして！';
  } else if (userText.includes('解説見よう')) {
    reply = '問題カードをタップすると、選んでない選択肢の解説も全部見れるよ！';
  } else if (userText.includes('むず') || userText.includes('難')) {
    reply = 'この問題、引っかかりやすいよね。赤シートで反応優先順位を確認しよう！';
  }

  setTimeout(() => {
    if (!localRooms[roomId]) return;
    appendLocalSystemChat(roomId, bot.id, bot.name, 'text', reply);
  }, 650);
}

// ==========================================
// Unified Room Service API
// ==========================================

export async function createRoom(
  hostId: string,
  hostName: string
): Promise<string> {
  const roomId = generateRoomCode();
  const initialPlayer: BattlePlayer = {
    id: hostId,
    name: hostName || 'ラボ生',
    ready: false,
    score: 0,
    combo: 0,
    maxCombo: 0,
    life: 3,
    answers: {},
  };

  const newRoom: BattleRoom = {
    roomId,
    meta: {
      hostId,
      status: 'waiting',
      rules: { ...DEFAULT_RULES },
      createdAt: Date.now(),
    },
    players: {
      [hostId]: initialPlayer,
    },
    questionIds: [],
    currentQIndex: 0,
    chat: {},
  };

  if (db) {
    await set(ref(db, `rooms/${roomId}`), newRoom);
    return roomId;
  }

  // Local fallback: include CPU bot opponent automatically
  const bot = createBotPlayer();
  newRoom.players[bot.id] = bot;
  const welcomeId = 'msg_welcome_' + Date.now();
  newRoom.chat[welcomeId] = {
    id: welcomeId,
    userId: bot.id,
    userName: bot.name,
    type: 'text',
    text: `ルーム ${roomId} へようこそ！（ローカル疑似対戦モード：準備完了にしてスタートしよう）`,
    timestamp: Date.now(),
  };
  localRooms[roomId] = newRoom;
  notifyLocalRoom(roomId);
  return roomId;
}

export async function joinRoom(
  roomId: string,
  userId: string,
  userName: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanCode = roomId.trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    return { ok: false, error: '6桁のルームコードを入力してください。' };
  }

  const player: BattlePlayer = {
    id: userId,
    name: userName || 'チャレンジャー',
    ready: false,
    score: 0,
    combo: 0,
    maxCombo: 0,
    life: 3,
    answers: {},
  };

  if (db) {
    const snap = await get(ref(db, `rooms/${cleanCode}`));
    if (!snap.exists()) {
      return { ok: false, error: '指定されたルームが見つかりませんでした。' };
    }
    await set(ref(db, `rooms/${cleanCode}/players/${userId}`), player);
    return { ok: true };
  }

  // Local fallback: join existing local room or create a simulated host room for that 6-digit code
  if (!localRooms[cleanCode]) {
    const bot = createBotPlayer();
    localRooms[cleanCode] = {
      roomId: cleanCode,
      meta: {
        hostId: userId, // allow user to also configure rules in local demo
        status: 'waiting',
        rules: { ...DEFAULT_RULES },
        createdAt: Date.now(),
      },
      players: {
        [bot.id]: bot,
        [userId]: player,
      },
      questionIds: [],
      currentQIndex: 0,
      chat: {
        msg_init: {
          id: 'msg_init',
          userId: bot.id,
          userName: bot.name,
          type: 'text',
          text: `ルーム ${cleanCode} に参加しました！（ローカル疑似対戦モード）`,
          timestamp: Date.now(),
        },
      },
    };
  } else {
    localRooms[cleanCode].players[userId] = player;
  }
  notifyLocalRoom(cleanCode);
  return { ok: true };
}

export function subscribeRoom(
  roomId: string,
  callback: (room: BattleRoom | null) => void
): () => void {
  if (db) {
    const roomRef = ref(db, `rooms/${roomId}`);
    const unsub = onValue(roomRef, (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      const val = snap.val();
      callback({
        roomId,
        meta: val.meta,
        players: val.players || {},
        questionIds: val.questionIds || [],
        currentQIndex: val.currentQIndex ?? 0,
        chat: val.chat || {},
      });
    });
    return () => unsub();
  }

  if (!localListeners[roomId]) {
    localListeners[roomId] = new Set();
  }
  localListeners[roomId].add(callback);
  callback(localRooms[roomId] ? structuredClone(localRooms[roomId]) : null);

  return () => {
    localListeners[roomId]?.delete(callback);
  };
}

export async function togglePlayerReady(
  roomId: string,
  userId: string,
  ready: boolean
): Promise<void> {
  if (db) {
    await update(ref(db, `rooms/${roomId}/players/${userId}`), { ready });
    return;
  }
  const room = localRooms[roomId];
  if (room?.players[userId]) {
    room.players[userId].ready = ready;
    notifyLocalRoom(roomId);
  }
}

export async function updateRoomRules(
  roomId: string,
  rules: BattleRules
): Promise<void> {
  if (db) {
    await update(ref(db, `rooms/${roomId}/meta`), { rules });
    return;
  }
  const room = localRooms[roomId];
  if (room) {
    room.meta.rules = { ...rules };
    notifyLocalRoom(roomId);
  }
}

export async function sendChatMessage(
  roomId: string,
  userId: string,
  userName: string,
  type: ChatMessageType,
  text: string,
  questionId?: string
): Promise<void> {
  const payload: Omit<ChatMessage, 'id'> = {
    userId,
    userName,
    type,
    text,
    ...(questionId ? { questionId } : {}),
    timestamp: Date.now(),
  };

  if (db) {
    const chatRef = ref(db, `rooms/${roomId}/chat`);
    const newRef = push(chatRef);
    await set(newRef, { ...payload, id: newRef.key });
    return;
  }

  appendLocalSystemChat(roomId, userId, userName, type, text, questionId);
  scheduleBotReply(roomId, text);
}

export async function startBattleGame(
  roomId: string,
  questionIds: string[]
): Promise<void> {
  if (db) {
    const snap = await get(ref(db, `rooms/${roomId}/players`));
    const players = snap.val() || {};
    const updates: Record<string, unknown> = {
      'meta/status': 'playing',
      questionIds,
      currentQIndex: 0,
    };
    for (const pid of Object.keys(players)) {
      updates[`players/${pid}/score`] = 0;
      updates[`players/${pid}/combo`] = 0;
      updates[`players/${pid}/maxCombo`] = 0;
      updates[`players/${pid}/life`] = 3;
      updates[`players/${pid}/answers`] = null;
    }
    await update(ref(db, `rooms/${roomId}`), updates);
    return;
  }

  const room = localRooms[roomId];
  if (!room) return;
  room.meta.status = 'playing';
  room.questionIds = questionIds;
  room.currentQIndex = 0;
  for (const p of Object.values(room.players)) {
    p.score = 0;
    p.combo = 0;
    p.maxCombo = 0;
    p.life = 3;
    p.answers = {};
  }
  notifyLocalRoom(roomId);
}

export async function submitBattleAnswer(
  roomId: string,
  userId: string,
  qIndex: number,
  answer: PlayerAnswer,
  newScore: number,
  newCombo: number,
  newMaxCombo: number,
  newLife: number
): Promise<void> {
  if (db) {
    await update(ref(db, `rooms/${roomId}/players/${userId}`), {
      score: newScore,
      combo: newCombo,
      maxCombo: newMaxCombo,
      life: newLife,
      [`answers/${qIndex}`]: answer,
    });
    return;
  }

  const room = localRooms[roomId];
  if (!room || !room.players[userId]) return;
  const p = room.players[userId];
  p.score = newScore;
  p.combo = newCombo;
  p.maxCombo = newMaxCombo;
  p.life = newLife;
  p.answers[qIndex] = answer;
  notifyLocalRoom(roomId);
}

export async function advanceBattleQuestion(
  roomId: string,
  nextQIndex: number,
  finish: boolean
): Promise<void> {
  if (db) {
    if (finish) {
      await update(ref(db, `rooms/${roomId}/meta`), { status: 'finished' });
    } else {
      await update(ref(db, `rooms/${roomId}`), { currentQIndex: nextQIndex });
    }
    return;
  }

  const room = localRooms[roomId];
  if (!room) return;
  if (finish) {
    room.meta.status = 'finished';
  } else {
    room.currentQIndex = nextQIndex;
  }
  notifyLocalRoom(roomId);
}

export async function resetRoomToWaiting(roomId: string): Promise<void> {
  if (db) {
    const snap = await get(ref(db, `rooms/${roomId}/players`));
    const players = snap.val() || {};
    const updates: Record<string, unknown> = {
      'meta/status': 'waiting',
      currentQIndex: 0,
    };
    for (const pid of Object.keys(players)) {
      updates[`players/${pid}/ready`] = players[pid].isBot ? true : false;
    }
    await update(ref(db, `rooms/${roomId}`), updates);
    return;
  }

  const room = localRooms[roomId];
  if (!room) return;
  room.meta.status = 'waiting';
  room.currentQIndex = 0;
  for (const p of Object.values(room.players)) {
    p.ready = Boolean(p.isBot);
  }
  notifyLocalRoom(roomId);
}
