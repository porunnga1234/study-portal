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

const BOT_ID = 'cpu_rival_01';

export function createLocalDemoRoom(playerId: string, playerName: string): RoomState {
  const cleanName = playerName.trim() || 'あなた';
  const now = Date.now();
  return {
    code: 'DEMO01',
    hostId: playerId,
    status: 'lobby',
    createdAt: now,
    settings: { ...DEFAULT_ROOM_SETTINGS },
    questionIds: [],
    players: {
      [playerId]: {
        id: playerId,
        name: cleanName,
        score: 0,
        correctCount: 0,
        wrongCount: 0,
        skipRemaining: 0,
        disqualified: false,
        joinedAt: now,
        connected: true,
      },
      [BOT_ID]: {
        id: BOT_ID,
        name: 'ライバルCPU',
        score: 0,
        correctCount: 0,
        wrongCount: 0,
        skipRemaining: 0,
        disqualified: false,
        joinedAt: now + 1,
        connected: true,
      },
    },
    round: null,
    matchHistory: {},
  };
}

export function startLocalDemoGame(room: RoomState, settings: RoomSettings): RoomState {
  const pool = getQuestionsByUnits(settings.units);
  if (pool.length === 0) return room;

  const shuffled = shuffleArray(pool);
  const deckSize =
    settings.winRuleType === 'questions'
      ? Math.min(shuffled.length, settings.winTarget)
      : Math.min(shuffled.length, Math.max(settings.winTarget * 5, 30));

  const questionIds = shuffled.slice(0, deckSize).map((q) => q.id);

  const resetPlayers: Record<string, RoomPlayer> = {};
  for (const [pid, p] of Object.entries(room.players)) {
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
    ...room,
    status: 'playing',
    settings,
    questionIds,
    players: resetPlayers,
    round: firstRound,
    matchHistory: {},
  };
}

export function applyLocalBuzz(
  room: RoomState,
  roundIndex: number,
  playerId: string,
  currentRevealedChars: number
): { nextRoom: RoomState; won: boolean } {
  if (!room.round || room.round.index !== roundIndex) {
    return { nextRoom: room, won: false };
  }
  if (room.round.phase !== 'reading' || room.round.buzzedBy) {
    return { nextRoom: room, won: false };
  }
  if (room.round.attemptedPlayerIds[playerId]) {
    return { nextRoom: room, won: false };
  }

  const now = Date.now();
  const q = getQuestionById(room.round.questionId);
  const limitMs = getAnswerTimeLimitMs(q, room.settings.answerFormat);
  return {
    won: true,
    nextRoom: {
      ...room,
      round: {
        ...room.round,
        phase: 'buzzed',
        buzzedBy: playerId,
        buzzedAt: now,
        revealedBaseChars: Math.max(
          room.round.revealedBaseChars,
          currentRevealedChars
        ),
        answerDeadline: now + limitMs,
      },
    },
  };
}

export function applyLocalSubmitAnswer(
  room: RoomState,
  roundIndex: number,
  playerId: string,
  submittedAnswer: string,
  isTimeout = false
): { nextRoom: RoomState; isCorrect: boolean } {
  if (
    room.status !== 'playing' ||
    !room.round ||
    room.round.index !== roundIndex ||
    room.round.phase !== 'buzzed' ||
    room.round.buzzedBy !== playerId
  ) {
    return { nextRoom: room, isCorrect: false };
  }

  const player = room.players[playerId];
  if (!player) return { nextRoom: room, isCorrect: false };

  const question = getQuestionById(room.round.questionId);
  const isCorrect =
    !isTimeout && question
      ? checkAnswer(question, submittedAnswer, room.settings.answerFormat)
      : false;

  const now = Date.now();
  const attemptedPlayerIds = {
    ...room.round.attemptedPlayerIds,
    [playerId]: true,
  };
  const attempts = {
    ...room.round.attempts,
    [playerId]: {
      playerId,
      playerName: player.name,
      submittedAnswer: isTimeout ? '（時間切れ）' : submittedAnswer,
      isCorrect,
      timestamp: now,
    },
  };

  const updatedPlayers = { ...room.players };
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
      isCorrect: true,
      nextRoom: {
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
      },
    };
  }

  const nextWrongCount = player.wrongCount + 1;
  let nextScore = player.score;
  let nextSkipRemaining = player.skipRemaining;
  let nextDisqualified = player.disqualified;

  switch (room.settings.otetsukiPenalty) {
    case 'minus1':
      nextScore -= 1;
      break;
    case 'skip1':
      nextSkipRemaining += 1;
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

  const remainingEligible = Object.values(updatedPlayers).filter(
    (p) =>
      p.connected &&
      !p.disqualified &&
      p.skipRemaining === 0 &&
      !attemptedPlayerIds[p.id]
  );

  if (room.settings.endlessChance && remainingEligible.length > 0) {
    return {
      isCorrect: false,
      nextRoom: {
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
      },
    };
  }

  return {
    isCorrect: false,
    nextRoom: {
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
    },
  };
}

export function applyLocalCloseUnanswered(
  room: RoomState,
  roundIndex: number
): RoomState {
  if (!room.round || room.round.index !== roundIndex || room.round.phase !== 'reading') {
    return room;
  }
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
}

export function applyLocalAdvanceRound(
  room: RoomState,
  currentRoundIndex: number
): RoomState {
  if (!room.round || room.round.index !== currentRoundIndex || room.round.phase !== 'result') {
    return room;
  }

  const playersList = Object.values(room.players);
  const reachedPointsGoal =
    room.settings.winRuleType === 'points' &&
    playersList.some((p) => p.score >= room.settings.winTarget);
  const nextIndex = currentRoundIndex + 1;
  const reachedQuestionsGoal =
    room.settings.winRuleType === 'questions' &&
    nextIndex >= room.settings.winTarget;
  const outOfQuestions = nextIndex >= room.questionIds.length;
  const allDisqualified =
    playersList.length > 0 && playersList.every((p) => p.disqualified);

  if (reachedPointsGoal || reachedQuestionsGoal || outOfQuestions || allDisqualified) {
    return { ...room, status: 'finished' };
  }

  const attemptedThisRound = room.round.attemptedPlayerIds;
  const updatedPlayers: Record<string, RoomPlayer> = {};
  for (const [pid, p] of Object.entries(room.players)) {
    const satOut = !attemptedThisRound[pid] && p.skipRemaining > 0;
    updatedPlayers[pid] = {
      ...p,
      skipRemaining: satOut ? Math.max(0, p.skipRemaining - 1) : p.skipRemaining,
    };
  }

  return {
    ...room,
    players: updatedPlayers,
    round: {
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
    },
  };
}

export const LOCAL_DEMO_BOT_ID = BOT_ID;
