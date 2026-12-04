import { useState, useEffect, useCallback, useRef } from 'react';
import {
  createRoom as rtdbCreateRoom,
  joinRoom as rtdbJoinRoom,
  subscribeToRoom,
  updateRoomSettings as rtdbUpdateRoomSettings,
  setRoomVisibility as rtdbSetRoomVisibility,
  sendChatMessage as rtdbSendChatMessage,
  subscribeToPublicRooms,
  type PublicRoomSummary,
  startGame as rtdbStartGame,
  attemptBuzz as rtdbAttemptBuzz,
  submitBuzzAnswer as rtdbSubmitBuzzAnswer,
  closeRoundAsUnanswered as rtdbCloseRoundAsUnanswered,
  advanceToNextRound as rtdbAdvanceToNextRound,
  returnToLobby as rtdbReturnToLobby,
  leaveRoom as rtdbLeaveRoom,
} from '../lib/onlineRoomService';
import {
  createLocalDemoRoom,
  startLocalDemoGame,
  applyLocalBuzz,
  applyLocalSubmitAnswer,
  applyLocalCloseUnanswered,
  applyLocalAdvanceRound,
  LOCAL_DEMO_BOT_ID,
} from '../lib/localDemoRoom';
import { getAnswerTimeLimitMs, getQuestionById } from '../lib/quizUtils';
import { TEXT_SPEED_MS, type RoomSettings, type RoomState } from '../types/room';

export function useOnlineRoom(playerId: string) {
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [publicRoomsDenied, setPublicRoomsDenied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Subscribe to public rooms when in the Online Hub
  useEffect(() => {
    if (roomCode) return;
    const unsubscribe = subscribeToPublicRooms((rooms, denied) => {
      setPublicRooms(rooms);
      setPublicRoomsDenied(denied);
    });
    return () => {
      unsubscribe();
    };
  }, [roomCode]);

  // Subscribe to Firebase Realtime Database when in online mode
  useEffect(() => {
    if (!roomCode || isDemoMode) return;
    setLoading(true);
    const unsubscribe = subscribeToRoom(
      roomCode,
      (nextRoom) => {
        setRoom(nextRoom);
        setLoading(false);
        if (!nextRoom) {
          setError('ルームが終了または削除されました。');
          setRoomCode(null);
        }
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => {
      unsubscribe();
    };
  }, [roomCode, isDemoMode]);

  // CPU bot behavior in local demo mode
  const botTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!isDemoMode || !room || room.status !== 'playing' || !room.round) return;
    if (botTimerRef.current) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }

    const round = room.round;
    const bot = room.players[LOCAL_DEMO_BOT_ID];
    if (!bot || bot.disqualified || bot.skipRemaining > 0) return;

    if (round.phase === 'reading' && !round.attemptedPlayerIds[LOCAL_DEMO_BOT_ID]) {
      const q = getQuestionById(round.questionId);
      if (!q) return;
      const msPerChar = TEXT_SPEED_MS[room.settings.textSpeed];
      const remainingChars = Math.max(0, q.question.length - round.revealedBaseChars);
      // Bot buzzes around 65%–95% of question text reveal
      const delayMs = Math.max(
        1800,
        Math.floor(remainingChars * msPerChar * (0.65 + Math.random() * 0.35))
      );

      botTimerRef.current = window.setTimeout(() => {
        setRoom((prev) => {
          if (!prev || !prev.round || prev.round.index !== round.index) return prev;
          const elapsed = Date.now() - prev.round.readingStartedAt;
          const revealed = Math.min(
            q.question.length,
            prev.round.revealedBaseChars + Math.floor(elapsed / msPerChar)
          );
          return applyLocalBuzz(prev, round.index, LOCAL_DEMO_BOT_ID, revealed).nextRoom;
        });
      }, delayMs);
    } else if (round.phase === 'buzzed' && round.buzzedBy === LOCAL_DEMO_BOT_ID) {
      const q = getQuestionById(round.questionId);
      if (!q) return;
      botTimerRef.current = window.setTimeout(() => {
        // CPU answers correctly ~72% of the time so endless chance & otetsuki are also exercised!
        const willBeCorrect = Math.random() < 0.72;
        const wrongChoice =
          q.choices.find((c) => c !== q.answer) ?? '（誤答）';
        const answer = willBeCorrect ? q.answer : wrongChoice;
        setRoom((prev) => {
          if (!prev) return prev;
          return applyLocalSubmitAnswer(prev, round.index, LOCAL_DEMO_BOT_ID, answer, false)
            .nextRoom;
        });
      }, 1500);
    }

    return () => {
      if (botTimerRef.current) {
        window.clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
      }
    };
  }, [isDemoMode, room?.status, room?.round?.index, room?.round?.phase, room?.round?.buzzedBy]);

  const createOnlineRoom = useCallback(
    async (nickname: string, isPublic = true) => {
      setError(null);
      setLoading(true);
      try {
        const code = await rtdbCreateRoom(playerId, nickname, isPublic);
        setIsDemoMode(false);
        setRoomCode(code);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'ルーム作成に失敗しました。');
        setLoading(false);
      }
    },
    [playerId]
  );

  const joinOnlineRoom = useCallback(
    async (code: string, nickname: string) => {
      setError(null);
      setLoading(true);
      try {
        const normalized = await rtdbJoinRoom(code, playerId, nickname);
        setIsDemoMode(false);
        setRoomCode(normalized);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'ルーム参加に失敗しました。');
        setLoading(false);
      }
    },
    [playerId]
  );

  const startDemoRoom = useCallback(
    (nickname: string) => {
      setError(null);
      setIsDemoMode(true);
      const demo = createLocalDemoRoom(playerId, nickname);
      setRoomCode(demo.code);
      setRoom(demo);
    },
    [playerId]
  );

  const updateSettings = useCallback(
    async (settings: RoomSettings) => {
      if (!roomCode) return;
      if (isDemoMode) {
        setRoom((prev) => (prev ? { ...prev, settings } : prev));
        return;
      }
      await rtdbUpdateRoomSettings(roomCode, settings);
    },
    [roomCode, isDemoMode]
  );

  const updateVisibility = useCallback(
    async (isPublic: boolean) => {
      if (!roomCode) return;
      if (isDemoMode) {
        setRoom((prev) => (prev ? { ...prev, isPublic } : prev));
        return;
      }
      await rtdbSetRoomVisibility(roomCode, isPublic);
    },
    [roomCode, isDemoMode]
  );

  const sendChat = useCallback(
    async (text: string) => {
      if (!roomCode || !room) return;
      const cleanText = text.trim().slice(0, 140);
      if (!cleanText) return;
      const myName = room.players?.[playerId]?.name ?? 'プレイヤー';

      if (isDemoMode) {
        const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        setRoom((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            chat: {
              ...(prev.chat ?? {}),
              [id]: {
                id,
                playerId,
                playerName: myName,
                text: cleanText,
                timestamp: Date.now(),
              },
            },
          };
        });
        return;
      }

      await rtdbSendChatMessage(roomCode, playerId, myName, cleanText);
    },
    [roomCode, room, playerId, isDemoMode]
  );

  const startMatch = useCallback(
    async (settings: RoomSettings) => {
      if (!roomCode) return;
      if (isDemoMode) {
        setRoom((prev) => (prev ? startLocalDemoGame(prev, settings) : prev));
        return;
      }
      await rtdbStartGame(roomCode, settings);
    },
    [roomCode, isDemoMode]
  );

  const buzz = useCallback(
    async (roundIndex: number, revealedChars: number): Promise<{ won: boolean }> => {
      if (!roomCode) return { won: false };
      if (isDemoMode) {
        let won = false;
        setRoom((prev) => {
          if (!prev) return prev;
          const res = applyLocalBuzz(prev, roundIndex, playerId, revealedChars);
          won = res.won;
          return res.nextRoom;
        });
        return { won };
      }
      const q = room?.round ? getQuestionById(room.round.questionId) : undefined;
      const limitMs = room
        ? getAnswerTimeLimitMs(q, room.settings.answerFormat)
        : undefined;
      return rtdbAttemptBuzz(roomCode, roundIndex, playerId, revealedChars, limitMs);
    },
    [roomCode, isDemoMode, playerId, room]
  );

  const submitAnswer = useCallback(
    async (
      roundIndex: number,
      answer: string,
      isTimeout = false
    ): Promise<{ isCorrect: boolean }> => {
      if (!roomCode) return { isCorrect: false };
      if (isDemoMode) {
        let isCorrect = false;
        setRoom((prev) => {
          if (!prev) return prev;
          const res = applyLocalSubmitAnswer(
            prev,
            roundIndex,
            playerId,
            answer,
            isTimeout
          );
          isCorrect = res.isCorrect;
          return res.nextRoom;
        });
        return { isCorrect };
      }
      return rtdbSubmitBuzzAnswer(roomCode, roundIndex, playerId, answer, isTimeout);
    },
    [roomCode, isDemoMode, playerId]
  );

  const closeUnanswered = useCallback(
    async (roundIndex: number) => {
      if (!roomCode) return;
      if (isDemoMode) {
        setRoom((prev) => (prev ? applyLocalCloseUnanswered(prev, roundIndex) : prev));
        return;
      }
      await rtdbCloseRoundAsUnanswered(roomCode, roundIndex);
    },
    [roomCode, isDemoMode]
  );

  const nextRound = useCallback(
    async (currentRoundIndex: number) => {
      if (!roomCode) return;
      if (isDemoMode) {
        setRoom((prev) => (prev ? applyLocalAdvanceRound(prev, currentRoundIndex) : prev));
        return;
      }
      await rtdbAdvanceToNextRound(roomCode, currentRoundIndex);
    },
    [roomCode, isDemoMode]
  );

  const backToLobby = useCallback(async () => {
    if (!roomCode) return;
    if (isDemoMode) {
      setRoom((prev) => {
        if (!prev) return prev;
        const resetPlayers = { ...prev.players };
        for (const pid of Object.keys(resetPlayers)) {
          resetPlayers[pid] = {
            ...resetPlayers[pid],
            score: 0,
            correctCount: 0,
            wrongCount: 0,
            skipRemaining: 0,
            disqualified: false,
          };
        }
        return { ...prev, status: 'lobby', players: resetPlayers, round: null };
      });
      return;
    }
    await rtdbReturnToLobby(roomCode);
  }, [roomCode, isDemoMode]);

  const leave = useCallback(async () => {
    const code = roomCode;
    const demo = isDemoMode;
    setRoomCode(null);
    setRoom(null);
    setIsDemoMode(false);
    setError(null);
    if (code && !demo) {
      try {
        await rtdbLeaveRoom(code, playerId);
      } catch {
        // Ignore cleanup failure
      }
    }
  }, [roomCode, isDemoMode, playerId]);

  const clearError = useCallback(() => setError(null), []);

  return {
    room,
    roomCode,
    publicRooms,
    publicRoomsDenied,
    isDemoMode,
    loading,
    error,
    clearError,
    createOnlineRoom,
    joinOnlineRoom,
    startDemoRoom,
    updateSettings,
    updateVisibility,
    sendChat,
    startMatch,
    buzz,
    submitAnswer,
    closeUnanswered,
    nextRound,
    backToLobby,
    leave,
  };
}
