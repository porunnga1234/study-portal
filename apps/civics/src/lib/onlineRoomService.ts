import {
  ref,
  set,
  get,
  push,
  update,
  remove,
  onValue,
  onDisconnect,
  runTransaction,
  type Unsubscribe,
} from 'firebase/database';
import { getFirebaseDb } from './firebase';
import {
  checkAnswer,
  getAnswerTimeLimitMs,
  getQuestionById,
  getQuestionsByUnits,
  shuffleArray,
} from './quizUtils';
import {
  DEFAULT_ROOM_SETTINGS,
  type RoomPlayer,
  type RoomRoundState,
  type RoomSettings,
  type RoomState,
} from '../types/room';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Time limit (ms) for answering after winning the buzz */
export const ANSWER_TIME_LIMIT_MS = 12000;

/** Grace period (ms) after the entire question text finishes revealing */
export const READING_GRACE_MS = 5000;

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

function requireDb() {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error(
      'Firebase Realtime Database が未設定です。.env.local を設定するか、オフライン模擬対戦をご利用ください。'
    );
  }
  return db;
}

export async function createRoom(
  hostId: string,
  hostName: string,
  isPublic = true
): Promise<string> {
  const db = requireDb();
  const cleanName = hostName.trim() || 'ホスト';

  // Try up to 5 times to avoid room code collision
  let code = generateRoomCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const snap = await get(ref(db, `rooms/${code}`));
    if (!snap.exists()) break;
    code = generateRoomCode();
  }

  const hostPlayer: RoomPlayer = {
    id: hostId,
    name: cleanName,
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    skipRemaining: 0,
    disqualified: false,
    joinedAt: Date.now(),
    connected: true,
  };

  const initialRoom: RoomState = {
    code,
    hostId,
    isPublic,
    status: 'lobby',
    createdAt: Date.now(),
    settings: { ...DEFAULT_ROOM_SETTINGS },
    questionIds: [],
    players: {
      [hostId]: hostPlayer,
    },
    round: null,
  };

  await set(ref(db, `rooms/${code}`), initialRoom);
  void onDisconnect(ref(db, `rooms/${code}/players/${hostId}/connected`)).set(
    false
  );

  return code;
}

export async function joinRoom(
  rawCode: string,
  playerId: string,
  playerName: string
): Promise<string> {
  const db = requireDb();
  const code = rawCode.trim().toUpperCase();
  if (code.length < 4) {
    throw new Error('有効なルームコードを入力してください。');
  }

  const roomRef = ref(db, `rooms/${code}`);
  const snap = await get(roomRef);
  if (!snap.exists()) {
    throw new Error(`ルーム「${code}」が見つかりません。コードを確認してください。`);
  }

  const room = snap.val() as RoomState;
  const cleanName = playerName.trim() || 'プレイヤー';
  const existing = room.players?.[playerId];

  if (room.status === 'finished' && !existing) {
    throw new Error('このルームの対戦はすでに終了しています。');
  }

  const playerRef = ref(db, `rooms/${code}/players/${playerId}`);
  if (existing) {
    await update(playerRef, {
      name: cleanName,
      connected: true,
    });
  } else {
    const newPlayer: RoomPlayer = {
      id: playerId,
      name: cleanName,
      score: 0,
      correctCount: 0,
      wrongCount: 0,
      skipRemaining: 0,
      disqualified: false,
      joinedAt: Date.now(),
      connected: true,
    };
    await set(playerRef, newPlayer);
  }

  void onDisconnect(ref(db, `rooms/${code}/players/${playerId}/connected`)).set(
    false
  );

  return code;
}

export function subscribeToRoom(
  code: string,
  onRoomUpdate: (room: RoomState | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) {
    onRoomUpdate(null);
    return () => {};
  }

  const roomRef = ref(db, `rooms/${code}`);
  return onValue(
    roomRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onRoomUpdate(null);
        return;
      }
      const val = snapshot.val() as RoomState;
      const cleanPlayers: Record<string, RoomPlayer> = {};
      for (const [pid, p] of Object.entries(val.players ?? {})) {
        if (p && p.id && p.name) {
          cleanPlayers[pid] = p;
        }
      }

      // Ensure optional maps/arrays are normalized
      const normalized: RoomState = {
        ...val,
        settings: {
          ...DEFAULT_ROOM_SETTINGS,
          ...(val.settings ?? {}),
          units: Array.isArray(val.settings?.units) ? val.settings.units : [],
        },
        questionIds: Array.isArray(val.questionIds) ? val.questionIds : [],
        players: cleanPlayers,
        round: val.round
          ? {
              ...val.round,
              attemptedPlayerIds: val.round.attemptedPlayerIds ?? {},
              attempts: val.round.attempts ?? {},
            }
          : null,
        chat: val.chat ?? {},
        matchHistory: val.matchHistory ?? {},
      };
      onRoomUpdate(normalized);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function updateRoomSettings(
  code: string,
  settings: RoomSettings
): Promise<void> {
  const db = requireDb();
  await set(ref(db, `rooms/${code}/settings`), settings);
}

export async function setRoomVisibility(
  code: string,
  isPublic: boolean
): Promise<void> {
  const db = requireDb();
  await set(ref(db, `rooms/${code}/isPublic`), isPublic);
}

export async function sendChatMessage(
  code: string,
  playerId: string,
  playerName: string,
  rawText: string
): Promise<void> {
  const text = rawText.trim().slice(0, 140);
  if (!text) return;
  const db = requireDb();
  const chatListRef = ref(db, `rooms/${code}/chat`);
  const newMsgRef = push(chatListRef);
  await set(newMsgRef, {
    id: newMsgRef.key ?? `msg_${Date.now()}`,
    playerId,
    playerName: playerName.trim() || 'プレイヤー',
    text,
    timestamp: Date.now(),
  });
}

export interface PublicRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  createdAt: number;
  settings: RoomSettings;
}

export function subscribeToPublicRooms(
  onUpdate: (rooms: PublicRoomSummary[], permissionDenied: boolean) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) {
    onUpdate([], false);
    return () => {};
  }

  const roomsRef = ref(db, 'rooms');
  return onValue(
    roomsRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onUpdate([], false);
        return;
      }

      const raw = snapshot.val() as Record<string, RoomState>;
      const now = Date.now();
      const maxAgeMs = 6 * 60 * 60 * 1000; // 6 hours

      const list: PublicRoomSummary[] = [];
      for (const [key, room] of Object.entries(raw)) {
        if (!room || !room.code) {
          void remove(ref(db, `rooms/${key}`));
          continue;
        }

        const players = Object.values(room.players ?? {});
        const activePlayers = players.filter(
          (p) => p && p.id && p.name && p.connected !== false
        );
        const ageMs = now - (room.createdAt ?? 0);

        if (activePlayers.length === 0 && ageMs > 30_000) {
          void remove(ref(db, `rooms/${key}`));
          continue;
        }
        if (ageMs > maxAgeMs) {
          void remove(ref(db, `rooms/${key}`));
          continue;
        }

        if (room.isPublic === false) continue;
        if (room.status !== 'lobby') continue;
        if (activePlayers.length === 0) continue;

        const hostPlayer = room.players?.[room.hostId];
        list.push({
          code: room.code,
          hostName: hostPlayer?.name ?? activePlayers[0]?.name ?? 'ホスト',
          playerCount: activePlayers.length,
          createdAt: room.createdAt ?? 0,
          settings: {
            ...DEFAULT_ROOM_SETTINGS,
            ...(room.settings ?? {}),
            units: Array.isArray(room.settings?.units) ? room.settings.units : [],
          },
        });
      }

      list.sort((a, b) => b.createdAt - a.createdAt);
      onUpdate(list, false);
    },
    (err) => {
      const msg = err?.message ?? '';
      const denied =
        msg.toLowerCase().includes('permission') ||
        msg.toLowerCase().includes('denied');
      onUpdate([], denied);
    }
  );
}

export async function startGame(
  code: string,
  settings: RoomSettings
): Promise<void> {
  const db = requireDb();
  const pool = getQuestionsByUnits(settings.units);
  if (pool.length === 0) {
    throw new Error('選択された単元に問題がありません。単元設定を確認してください。');
  }

  const shuffled = shuffleArray(pool);
  const deckSize =
    settings.winRuleType === 'questions'
      ? Math.min(shuffled.length, settings.winTarget)
      : Math.min(shuffled.length, Math.max(settings.winTarget * 5, 30));

  const questionIds = shuffled.slice(0, deckSize).map((q) => q.id);

  await runTransaction(ref(db, `rooms/${code}`), (current: RoomState | null) => {
    if (!current) return current;

    const resetPlayers: Record<string, RoomPlayer> = {};
    for (const [pid, p] of Object.entries(current.players ?? {})) {
      resetPlayers[pid] = {
        ...p,
        score: 0,
        correctCount: 0,
        wrongCount: 0,
        skipRemaining: 0,
        disqualified: false,
      };
    }

    const firstRound: RoomRoundState = {
      index: 0,
      questionId: questionIds[0],
      phase: 'reading',
      readingStartedAt: Date.now(),
      revealedBaseChars: 0,
      buzzedBy: null,
      buzzedAt: null,
      answerDeadline: null,
      attemptedPlayerIds: {},
      winnerPlayerId: null,
      lastOutcome: null,
      lastSubmittedAnswer: null,
      lastActorId: null,
      lastActorName: null,
      attempts: {},
    };

    return {
      ...current,
      status: 'playing',
      settings,
      questionIds,
      players: resetPlayers,
      round: firstRound,
      matchHistory: {},
    };
  });
}

/**
 * Atomic exclusive buzzer acquisition using Firebase Realtime Database runTransaction.
 * Prevents concurrent buzz race conditions so only a single player can lock the question.
 */
export async function attemptBuzz(
  code: string,
  roundIndex: number,
  playerId: string,
  currentRevealedChars: number,
  answerTimeLimitMs = ANSWER_TIME_LIMIT_MS
): Promise<{ won: boolean }> {
  const db = requireDb();
  const roundRef = ref(db, `rooms/${code}/round`);

  const result = await runTransaction(
    roundRef,
    (currentRound: RoomRoundState | null) => {
      if (!currentRound) return;
      if (currentRound.index !== roundIndex) return;
      if (currentRound.phase !== 'reading') return;
      if (currentRound.buzzedBy) return;
      if (currentRound.attemptedPlayerIds?.[playerId]) return;

      const now = Date.now();
      return {
        ...currentRound,
        phase: 'buzzed',
        buzzedBy: playerId,
        buzzedAt: now,
        revealedBaseChars: Math.max(
          currentRound.revealedBaseChars ?? 0,
          currentRevealedChars
        ),
        answerDeadline: now + answerTimeLimitMs,
      };
    }
  );

  const finalRound = result.snapshot.val() as RoomRoundState | null;
  return {
    won: Boolean(result.committed && finalRound?.buzzedBy === playerId),
  };
}

export { getAnswerTimeLimitMs };

/**
 * Atomically evaluates a buzzed player's answer (or timeout), applies otetsuki penalties,
 * and handles Endless Chance continuation or round completion.
 */
export async function submitBuzzAnswer(
  code: string,
  roundIndex: number,
  playerId: string,
  submittedAnswer: string,
  isTimeout = false
): Promise<{ isCorrect: boolean }> {
  const db = requireDb();
  let evaluatedCorrect = false;

  await runTransaction(ref(db, `rooms/${code}`), (room: RoomState | null) => {
    if (!room || room.status !== 'playing' || !room.round) return;
    if (room.round.index !== roundIndex) return;
    if (room.round.phase !== 'buzzed') return;
    if (room.round.buzzedBy !== playerId) return;

    const player = room.players?.[playerId];
    if (!player) return;

    const question = getQuestionById(room.round.questionId);
    const isCorrect =
      !isTimeout && question
        ? checkAnswer(question, submittedAnswer, room.settings.answerFormat)
        : false;
    evaluatedCorrect = isCorrect;

    const now = Date.now();
    const attemptedPlayerIds: Record<string, boolean> = {
      ...(room.round.attemptedPlayerIds ?? {}),
      [playerId]: true,
    };

    const attempts = {
      ...(room.round.attempts ?? {}),
      [playerId]: {
        playerId,
        playerName: player.name,
        submittedAnswer: isTimeout ? '（時間切れ）' : submittedAnswer,
        isCorrect,
        timestamp: now,
      },
    };

    const updatedPlayers: Record<string, RoomPlayer> = {
      ...(room.players ?? {}),
    };

    const matchHistory = { ...(room.matchHistory ?? {}) };
    const existingHist = matchHistory[String(roundIndex)] ?? {
      questionId: room.round.questionId,
      winnerPlayerId: null,
      wrongPlayerIds: {},
    };

    if (isCorrect) {
      updatedPlayers[playerId] = {
        ...player,
        score: player.score + 1,
        correctCount: player.correctCount + 1,
      };

      matchHistory[String(roundIndex)] = {
        ...existingHist,
        winnerPlayerId: playerId,
      };

      return {
        ...room,
        players: updatedPlayers,
        matchHistory,
        round: {
          ...room.round,
          phase: 'result',
          buzzedBy: null,
          answerDeadline: null,
          attemptedPlayerIds,
          attempts,
          winnerPlayerId: playerId,
          lastOutcome: 'correct',
          lastSubmittedAnswer: submittedAnswer,
          lastActorId: playerId,
          lastActorName: player.name,
        },
      };
    }

    // Incorrect or timeout -> apply otetsuki penalty
    const nextWrongCount = player.wrongCount + 1;
    let nextScore = player.score;
    let nextSkipRemaining = player.skipRemaining ?? 0;
    let nextDisqualified = player.disqualified ?? false;

    switch (room.settings.otetsukiPenalty) {
      case 'minus1':
        nextScore = player.score - 1;
        break;
      case 'skip1':
        nextSkipRemaining = nextSkipRemaining + 1;
        break;
      case 'dq2':
        if (nextWrongCount >= 2) nextDisqualified = true;
        break;
      case 'dq3':
        if (nextWrongCount >= 3) nextDisqualified = true;
        break;
      case 'none':
      default:
        break;
    }

    updatedPlayers[playerId] = {
      ...player,
      score: nextScore,
      wrongCount: nextWrongCount,
      skipRemaining: nextSkipRemaining,
      disqualified: nextDisqualified,
    };

    matchHistory[String(roundIndex)] = {
      ...existingHist,
      wrongPlayerIds: {
        ...(existingHist.wrongPlayerIds ?? {}),
        [playerId]: true,
      },
    };

    // Determine if Endless Chance allows another player to buzz
    const remainingEligible = Object.values(updatedPlayers).filter(
      (p) =>
        p.connected !== false &&
        !p.disqualified &&
        (p.skipRemaining ?? 0) === 0 &&
        !attemptedPlayerIds[p.id]
    );

    const canContinueEndless =
      Boolean(room.settings.endlessChance) && remainingEligible.length > 0;

    if (canContinueEndless) {
      return {
        ...room,
        players: updatedPlayers,
        matchHistory,
        round: {
          ...room.round,
          phase: 'reading',
          readingStartedAt: now,
          buzzedBy: null,
          buzzedAt: null,
          answerDeadline: null,
          attemptedPlayerIds,
          attempts,
          winnerPlayerId: null,
          lastOutcome: isTimeout ? 'timeout' : 'wrong',
          lastSubmittedAnswer: isTimeout ? '（時間切れ）' : submittedAnswer,
          lastActorId: playerId,
          lastActorName: player.name,
        },
      };
    }

    // Round ends without a winner
    return {
      ...room,
      players: updatedPlayers,
      matchHistory,
      round: {
        ...room.round,
        phase: 'result',
        buzzedBy: null,
        answerDeadline: null,
        attemptedPlayerIds,
        attempts,
        winnerPlayerId: null,
        lastOutcome: isTimeout ? 'timeout' : 'wrong',
        lastSubmittedAnswer: isTimeout ? '（時間切れ）' : submittedAnswer,
        lastActorId: playerId,
        lastActorName: player.name,
      },
    };
  });

  return { isCorrect: evaluatedCorrect };
}

/** Close current round when reading + grace time expire without a buzz */
export async function closeRoundAsUnanswered(
  code: string,
  roundIndex: number
): Promise<void> {
  const db = requireDb();
  await runTransaction(ref(db, `rooms/${code}`), (room: RoomState | null) => {
    if (!room || room.status !== 'playing' || !room.round) return;
    if (room.round.index !== roundIndex) return;
    if (room.round.phase !== 'reading') return;

    const matchHistory = { ...(room.matchHistory ?? {}) };
    if (!matchHistory[String(roundIndex)]) {
      matchHistory[String(roundIndex)] = {
        questionId: room.round.questionId,
        winnerPlayerId: null,
        wrongPlayerIds: {},
      };
    }

    return {
      ...room,
      matchHistory,
      round: {
        ...room.round,
        phase: 'result',
        buzzedBy: null,
        answerDeadline: null,
        lastOutcome: room.round.lastOutcome ?? 'unanswered',
      },
    };
  });
}

/** Advance from result phase to next question or finish match if win condition met */
export async function advanceToNextRound(
  code: string,
  currentRoundIndex: number
): Promise<void> {
  const db = requireDb();
  await runTransaction(ref(db, `rooms/${code}`), (room: RoomState | null) => {
    if (!room || room.status !== 'playing' || !room.round) return;
    if (room.round.index !== currentRoundIndex) return;
    if (room.round.phase !== 'result') return;

    const playersList = Object.values(room.players ?? {});
    const reachedPointsGoal =
      room.settings.winRuleType === 'points' &&
      playersList.some((p) => p.score >= room.settings.winTarget);

    const nextIndex = currentRoundIndex + 1;
    const reachedQuestionsGoal =
      room.settings.winRuleType === 'questions' &&
      nextIndex >= room.settings.winTarget;

    const outOfQuestions = nextIndex >= (room.questionIds?.length ?? 0);
    const allDisqualified =
      playersList.length > 0 && playersList.every((p) => p.disqualified);

    if (
      reachedPointsGoal ||
      reachedQuestionsGoal ||
      outOfQuestions ||
      allDisqualified
    ) {
      return {
        ...room,
        status: 'finished',
      };
    }

    // Decrement skipRemaining for players who sat out this round (did not attempt this round)
    const attemptedThisRound = room.round.attemptedPlayerIds ?? {};
    const updatedPlayers: Record<string, RoomPlayer> = {};
    for (const [pid, p] of Object.entries(room.players ?? {})) {
      const satOut = !attemptedThisRound[pid] && (p.skipRemaining ?? 0) > 0;
      updatedPlayers[pid] = {
        ...p,
        skipRemaining: satOut ? Math.max(0, (p.skipRemaining ?? 0) - 1) : (p.skipRemaining ?? 0),
      };
    }

    const nextRound: RoomRoundState = {
      index: nextIndex,
      questionId: room.questionIds[nextIndex],
      phase: 'reading',
      readingStartedAt: Date.now(),
      revealedBaseChars: 0,
      buzzedBy: null,
      buzzedAt: null,
      answerDeadline: null,
      attemptedPlayerIds: {},
      winnerPlayerId: null,
      lastOutcome: null,
      lastSubmittedAnswer: null,
      lastActorId: null,
      lastActorName: null,
      attempts: {},
    };

    return {
      ...room,
      players: updatedPlayers,
      round: nextRound,
    };
  });
}

export async function returnToLobby(code: string): Promise<void> {
  const db = requireDb();
  await runTransaction(ref(db, `rooms/${code}`), (room: RoomState | null) => {
    if (!room) return;
    const resetPlayers: Record<string, RoomPlayer> = {};
    for (const [pid, p] of Object.entries(room.players ?? {})) {
      resetPlayers[pid] = {
        ...p,
        score: 0,
        correctCount: 0,
        wrongCount: 0,
        skipRemaining: 0,
        disqualified: false,
      };
    }
    return {
      ...room,
      status: 'lobby',
      players: resetPlayers,
      round: null,
    };
  });
}

export async function leaveRoom(code: string, playerId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  try {
    await onDisconnect(
      ref(db, `rooms/${code}/players/${playerId}/connected`)
    ).cancel();
  } catch {
    // Ignore cancel errors
  }

  const roomSnap = await get(ref(db, `rooms/${code}`));
  if (!roomSnap.exists()) return;
  const room = roomSnap.val() as RoomState;

  await remove(ref(db, `rooms/${code}/players/${playerId}`));

  const remaining = Object.values(room.players ?? {}).filter(
    (p) => p && p.id && p.name && p.id !== playerId && p.connected !== false
  );

  if (remaining.length === 0) {
    await remove(ref(db, `rooms/${code}`));
  } else if (room.hostId === playerId) {
    await update(ref(db, `rooms/${code}`), {
      hostId: remaining[0].id,
    });
  }
}
