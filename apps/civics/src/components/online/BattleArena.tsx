import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Zap,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  LogOut,
  ShieldAlert,
  RefreshCw,
  BookOpen,
  Ban,
  PauseCircle,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { getAnswerTimeLimitMs, getQuestionById } from '../../lib/quizUtils';
import { audioEngine } from '../../lib/audio';
import { READING_GRACE_MS } from '../../lib/onlineRoomService';
import { AnswerInputArea } from '../AnswerInputArea';
import { WrongChoicesExplanation } from '../WrongChoicesExplanation';
import { RoomChat } from './RoomChat';
import {
  ANSWER_FORMAT_LABELS,
  OTETSUKI_LABELS,
  TEXT_SPEED_MS,
  type RoomState,
} from '../../types/room';

interface BattleArenaProps {
  room: RoomState;
  playerId: string;
  onBuzz: (roundIndex: number, revealedChars: number) => Promise<{ won: boolean }>;
  onSubmitAnswer: (
    roundIndex: number,
    answer: string,
    isTimeout?: boolean
  ) => Promise<{ isCorrect: boolean }>;
  onCloseUnanswered: (roundIndex: number) => Promise<void>;
  onNextRound: (currentRoundIndex: number) => Promise<void>;
  onSendChat: (text: string) => Promise<void>;
  onBackToLobby?: () => Promise<void>;
  onLeave: () => Promise<void>;
}

export function BattleArena({
  room,
  playerId,
  onBuzz,
  onSubmitAnswer,
  onCloseUnanswered,
  onNextRound,
  onSendChat,
  onBackToLobby,
  onLeave,
}: BattleArenaProps) {
  const round = room.round;
  const question = round ? getQuestionById(round.questionId) : undefined;
  const answerLimitMs = getAnswerTimeLimitMs(question, room.settings.answerFormat);
  const isHost = room.hostId === playerId;
  const me = room.players[playerId];

  const [revealedChars, setRevealedChars] = useState(0);
  const [graceRemainingMs, setGraceRemainingMs] = useState(READING_GRACE_MS);
  const [answerRemainingMs, setAnswerRemainingMs] = useState(answerLimitMs);
  const [buzzing, setBuzzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [flashTone, setFlashTone] = useState<'cyan' | 'emerald' | 'rose' | null>(null);

  const timeoutSentRef = useRef<string | null>(null);
  const unansweredSentRef = useRef<number | null>(null);
  const prevRanksRef = useRef<Record<string, number>>({});
  const [rankDeltas, setRankDeltas] = useState<Record<string, number>>({});

  const sortedPlayers = useMemo(() => {
    return Object.values(room.players).sort((a, b) => {
      if (a.disqualified !== b.disqualified) return a.disqualified ? 1 : -1;
      if (b.score !== a.score) return b.score - a.score;
      if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
      return a.joinedAt - b.joinedAt;
    });
  }, [room.players]);

  useEffect(() => {
    const nextRanks: Record<string, number> = {};
    const deltas: Record<string, number> = {};
    sortedPlayers.forEach((p, idx) => {
      nextRanks[p.id] = idx;
      const prev = prevRanksRef.current[p.id];
      if (prev !== undefined && prev !== idx) {
        deltas[p.id] = prev - idx;
      }
    });
    if (Object.keys(deltas).length > 0) {
      setRankDeltas(deltas);
      const timer = window.setTimeout(() => setRankDeltas({}), 2200);
      prevRanksRef.current = nextRanks;
      return () => window.clearTimeout(timer);
    }
    prevRanksRef.current = nextRanks;
  }, [sortedPlayers]);

  const lastFeedbackKeyRef = useRef<string>('');
  useEffect(() => {
    if (!round) return;
    if (round.phase === 'buzzed' && round.buzzedBy) {
      const key = `buzz-${round.index}-${round.buzzedAt}`;
      if (lastFeedbackKeyRef.current !== key) {
        lastFeedbackKeyRef.current = key;
        audioEngine.playBuzz();
        setFlashTone('cyan');
        const t = window.setTimeout(() => setFlashTone(null), 420);
        return () => window.clearTimeout(t);
      }
    } else if (round.lastOutcome) {
      const key = `out-${round.index}-${round.phase}-${round.lastActorId}-${round.lastOutcome}-${Object.keys(round.attemptedPlayerIds).length}`;
      if (lastFeedbackKeyRef.current !== key) {
        lastFeedbackKeyRef.current = key;
        if (round.lastOutcome === 'correct') {
          audioEngine.playCorrect();
          setFlashTone('emerald');
        } else if (round.lastOutcome === 'wrong' || round.lastOutcome === 'timeout') {
          audioEngine.playWrong();
          setFlashTone('rose');
        }
        const t = window.setTimeout(() => setFlashTone(null), 420);
        return () => window.clearTimeout(t);
      }
    }
  }, [
    round?.index,
    round?.phase,
    round?.buzzedBy,
    round?.buzzedAt,
    round?.lastOutcome,
    round?.lastActorId,
    round?.attemptedPlayerIds,
  ]);

  useEffect(() => {
    if (!round || !question) return;

    if (round.phase === 'result') {
      setRevealedChars(question.question.length);
      return;
    }

    if (round.phase === 'buzzed') {
      setRevealedChars(round.revealedBaseChars);
      return;
    }

    const msPerChar = TEXT_SPEED_MS[room.settings.textSpeed];
    const totalLen = question.question.length;
    let rafId = 0;

    const tick = () => {
      const elapsed = Math.max(0, Date.now() - round.readingStartedAt);
      const addedChars = Math.floor(elapsed / msPerChar);
      const currentRevealed = Math.min(totalLen, round.revealedBaseChars + addedChars);
      setRevealedChars(currentRevealed);

      if (currentRevealed >= totalLen) {
        const charsRemainingAtStart = Math.max(0, totalLen - round.revealedBaseChars);
        const readingDoneAt =
          round.readingStartedAt + charsRemainingAtStart * msPerChar;
        const graceElapsed = Math.max(0, Date.now() - readingDoneAt);
        const remaining = Math.max(0, READING_GRACE_MS - graceElapsed);
        setGraceRemainingMs(remaining);

        if (
          remaining <= 0 &&
          isHost &&
          unansweredSentRef.current !== round.index
        ) {
          unansweredSentRef.current = round.index;
          void onCloseUnanswered(round.index);
          return;
        }
      } else {
        setGraceRemainingMs(READING_GRACE_MS);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    round?.index,
    round?.phase,
    round?.readingStartedAt,
    round?.revealedBaseChars,
    question,
    room.settings.textSpeed,
    isHost,
    onCloseUnanswered,
  ]);

  useEffect(() => {
    if (!round) return;
    setSubmitting(false);
    setBuzzing(false);
    unansweredSentRef.current = null;
  }, [round?.index]);

  useEffect(() => {
    if (!round || round.phase !== 'buzzed' || !round.answerDeadline) {
      setAnswerRemainingMs(answerLimitMs);
      return;
    }

    const deadline = round.answerDeadline;
    const interval = window.setInterval(() => {
      const left = Math.max(0, deadline - Date.now());
      setAnswerRemainingMs(left);

      if (left <= 0 && round.buzzedBy === playerId) {
        const key = `${round.index}-${round.buzzedAt}`;
        if (timeoutSentRef.current !== key) {
          timeoutSentRef.current = key;
          void onSubmitAnswer(round.index, '', true);
        }
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [
    round?.index,
    round?.phase,
    round?.answerDeadline,
    round?.buzzedBy,
    round?.buzzedAt,
    playerId,
    onSubmitAnswer,
    answerLimitMs,
  ]);

  const alreadyAttempted = Boolean(round?.attemptedPlayerIds?.[playerId]);
  const isSkipping = (me?.skipRemaining ?? 0) > 0;
  const isDisqualified = Boolean(me?.disqualified);
  const canBuzz = Boolean(
    round &&
      round.phase === 'reading' &&
      !round.buzzedBy &&
      !alreadyAttempted &&
      !isSkipping &&
      !isDisqualified &&
      !buzzing
  );

  const handleBuzzClick = useCallback(async () => {
    if (!round || !canBuzz) return;
    setBuzzing(true);
    try {
      await onBuzz(round.index, revealedChars);
    } finally {
      setBuzzing(false);
    }
  }, [round, canBuzz, onBuzz, revealedChars]);

  const handleSubmit = useCallback(
    async (answer: string) => {
      if (!round || submitting) return;
      setSubmitting(true);
      try {
        await onSubmitAnswer(round.index, answer, false);
      } finally {
        setSubmitting(false);
      }
    },
    [round, submitting, onSubmitAnswer]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229 || e.repeat) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space' && canBuzz) {
        e.preventDefault();
        void handleBuzzClick();
      } else if (
        e.key === 'Enter' &&
        isHost &&
        round?.phase === 'result'
      ) {
        e.preventDefault();
        void onNextRound(round.index);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canBuzz, handleBuzzClick, isHost, round?.phase, round?.index, onNextRound]);

  if (!round || !question) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:shadow-none dark:ring-slate-800">
        問題データを読み込んでいます...
      </div>
    );
  }

  const isMyBuzz = round.phase === 'buzzed' && round.buzzedBy === playerId;
  const buzzedPlayer = round.buzzedBy ? room.players[round.buzzedBy] : null;
  const displayedText =
    round.phase === 'result'
      ? question.question
      : question.question.slice(0, revealedChars);
  const isReadingComplete = revealedChars >= question.question.length;

  const answerProgressPct = Math.max(
    0,
    Math.min(100, (answerRemainingMs / answerLimitMs) * 100)
  );
  const graceProgressPct = Math.max(
    0,
    Math.min(100, (graceRemainingMs / READING_GRACE_MS) * 100)
  );

  return (
    <div className="relative mx-auto max-w-4xl space-y-4 pb-36 sm:pb-8">
      {/* Full-screen buzz / feedback flash */}
      {flashTone && (
        <div
          className={`animate-buzz-flash pointer-events-none fixed inset-0 z-50 ${
            flashTone === 'cyan'
              ? 'bg-sky-400/25 dark:bg-cyan-400/25'
              : flashTone === 'emerald'
                ? 'bg-emerald-400/25'
                : 'bg-rose-500/25'
          }`}
        />
      )}

      {/* Top Match Info Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-2.5 text-xs shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-sky-50 px-2 py-0.5 font-mono font-bold text-sky-700 ring-1 ring-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-0">
            Q{round.index + 1}
            {room.settings.winRuleType === 'questions'
              ? ` / ${room.settings.winTarget}`
              : ''}
          </span>
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {room.settings.winRuleType === 'points'
              ? `${room.settings.winTarget}pt 先取`
              : `${room.settings.winTarget}問勝負`}
          </span>
          <span className="hidden text-slate-300 sm:inline dark:text-slate-600">|</span>
          <span className="hidden text-slate-500 sm:inline dark:text-slate-400">
            {ANSWER_FORMAT_LABELS[room.settings.answerFormat]}
          </span>
          <span className="hidden text-slate-300 sm:inline dark:text-slate-600">|</span>
          <span className="hidden text-slate-500 sm:inline dark:text-slate-400">
            お手つき: {OTETSUKI_LABELS[room.settings.otetsukiPenalty]}
          </span>
          {room.settings.endlessChance && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-0">
              <RefreshCw className="h-3 w-3" />
              エンドレス
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => void (onBackToLobby ? onBackToLobby() : onLeave())}
          className="inline-flex items-center gap-1 font-medium text-slate-500 transition hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{onBackToLobby ? 'ロビーへ戻る' : '退出'}</span>
        </button>
      </div>

      {/* Live Scoreboard */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {sortedPlayers.map((p, idx) => {
          const isMe = p.id === playerId;
          const isActiveBuzzer = round.buzzedBy === p.id;
          const hasAttempted = Boolean(round.attemptedPlayerIds[p.id]);
          const delta = rankDeltas[p.id] ?? 0;

          return (
            <div
              key={p.id}
              className={`rank-row flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 ring-1 ${
                isActiveBuzzer
                  ? 'bg-sky-50 ring-2 ring-sky-500 dark:bg-cyan-500/20 dark:ring-cyan-400'
                  : p.disqualified
                    ? 'bg-slate-100 opacity-55 ring-slate-200 dark:bg-slate-950/60 dark:ring-slate-800'
                    : isMe
                      ? 'bg-white shadow-xs ring-sky-300 dark:bg-slate-900 dark:shadow-none dark:ring-cyan-500/40'
                      : 'bg-white shadow-xs ring-slate-200/80 dark:bg-slate-900/80 dark:shadow-none dark:ring-slate-800'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px] font-bold text-slate-400">
                    #{idx + 1}
                  </span>
                  {delta > 0 && (
                    <TrendingUp className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {delta < 0 && (
                    <TrendingDown className="h-3 w-3 text-rose-600 dark:text-rose-400" />
                  )}
                  <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                    {p.name}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                  <span>誤答 {p.wrongCount}</span>
                  {p.disqualified && (
                    <span className="font-bold text-rose-600 dark:text-rose-400">失格</span>
                  )}
                  {!p.disqualified && p.skipRemaining > 0 && (
                    <span className="font-bold text-amber-600 dark:text-amber-400">休み</span>
                  )}
                  {!p.disqualified && hasAttempted && round.phase !== 'result' && (
                    <span className="text-slate-400 dark:text-slate-500">解答済</span>
                  )}
                </div>
              </div>
              <div className="shrink-0 font-mono text-lg font-extrabold text-sky-600 dark:text-cyan-300">
                {p.score}
                <span className="ml-0.5 text-[10px] font-semibold text-slate-400">
                  pt
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Endless Chance Continuation Notice */}
      {round.phase === 'reading' &&
        round.lastOutcome &&
        (round.lastOutcome === 'wrong' || round.lastOutcome === 'timeout') && (
          <div className="animate-feedback-pop flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/30">
            <RefreshCw className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              {round.lastActorName} が
              {round.lastOutcome === 'timeout' ? '時間切れ' : '誤答'}！
              エンドレスチャンス継続中 — 他のプレイヤーは早押しできます
            </span>
          </div>
        )}

      {/* Question Display Card */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 sm:p-7 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-950 dark:text-slate-300 dark:ring-slate-800">
            <BookOpen className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
            {question.unit}
          </span>
          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
            p.{question.page}
          </span>
        </div>

        <div className="min-h-[7.5rem] text-lg leading-relaxed font-semibold tracking-wide text-slate-900 sm:min-h-[8.5rem] sm:text-xl dark:text-slate-100">
          <span>{displayedText}</span>
          {round.phase === 'reading' && !isReadingComplete && (
            <span className="animate-caret-blink ml-0.5 inline-block h-5 w-0.5 bg-sky-600 align-middle dark:bg-cyan-400" />
          )}
        </div>

        {/* Reading grace bar */}
        {round.phase === 'reading' && isReadingComplete && (
          <div className="mt-4 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                解答受付残り時間
              </span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                {(graceRemainingMs / 1000).toFixed(1)}s
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full bg-amber-500 transition-all duration-75 dark:bg-amber-400"
                style={{ width: `${graceProgressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Buzzed status & answer countdown */}
        {round.phase === 'buzzed' && (
          <div className="mt-5 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-sky-700 dark:text-cyan-300">
                <Zap className="h-4 w-4 fill-current" />
                <span>
                  {isMyBuzz
                    ? 'あなたが解答権を獲得しました！'
                    : `${buzzedPlayer?.name ?? 'プレイヤー'} が解答中...`}
                </span>
              </div>
              <span className="font-mono text-sm font-bold text-amber-600 dark:text-amber-300">
                {(answerRemainingMs / 1000).toFixed(1)}s
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full transition-all duration-75 ${
                  answerProgressPct < 30 ? 'bg-rose-500' : 'bg-sky-600 dark:bg-cyan-400'
                }`}
                style={{ width: `${answerProgressPct}%` }}
              />
            </div>

            {isMyBuzz && (
              <div className="pt-2">
                <AnswerInputArea
                  question={question}
                  format={room.settings.answerFormat}
                  seed={`${room.code}-${round.index}`}
                  disabled={submitting}
                  onSubmit={(ans) => void handleSubmit(ans)}
                />
              </div>
            )}
          </div>
        )}

        {/* Round Result & Explanation */}
        {round.phase === 'result' && (
          <div className="animate-feedback-pop mt-5 space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
            {round.lastOutcome === 'correct' ? (
              <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/30">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="text-sm font-bold">
                  {round.lastActorName} が正解！ (+1pt)
                </div>
              </div>
            ) : round.lastOutcome === 'unanswered' ? (
              <div className="flex items-center gap-3 rounded-xl bg-slate-100 px-4 py-3 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:ring-slate-700">
                <Clock className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />
                <div className="text-sm font-bold">時間切れ（正解者なし）</div>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl bg-rose-50 px-4 py-3 text-rose-900 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/30">
                <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                <div className="text-sm font-bold">
                  {round.lastActorName} は
                  {round.lastOutcome === 'timeout' ? '時間切れ' : '不正解'}
                  {round.lastSubmittedAnswer &&
                    round.lastOutcome === 'wrong' && (
                      <span className="ml-2 font-normal text-rose-700 dark:text-rose-300">
                        （解答: {round.lastSubmittedAnswer}）
                      </span>
                    )}
                </div>
              </div>
            )}

            <div className="space-y-2 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">正解</div>
              <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                {question.answer}
              </div>
              {question.aliases.length > 0 && (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  別表記: {question.aliases.join(' / ')}
                </div>
              )}
              <p className="pt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {question.explanation}
              </p>
            </div>

            <WrongChoicesExplanation
              question={question}
              submittedAnswer={round.lastSubmittedAnswer}
              defaultOpen={round.lastOutcome !== 'correct'}
            />

            {isHost ? (
              <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:static sm:border-0 sm:bg-transparent sm:p-0 dark:border-slate-800/90 dark:bg-slate-950/95">
                <div className="mx-auto max-w-4xl">
                  <button
                    type="button"
                    onClick={() => void onNextRound(round.index)}
                    className="touch-manipulation select-none inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3.5 text-base font-extrabold text-white shadow-lg shadow-sky-600/20 transition hover:bg-sky-500 active:scale-[0.98] dark:bg-cyan-500 dark:text-slate-950 dark:shadow-cyan-500/20 dark:hover:bg-cyan-400"
                  >
                    <span>次の問題へ進む（Enter）</span>
                    <ArrowRight className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 py-3 text-center text-xs font-medium text-slate-500 ring-1 ring-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800">
                ホストが次の問題へ進むのを待っています...
              </div>
            )}
          </div>
        )}
      </section>

      {/* Thumb-friendly Mobile Fixed / Desktop Inline Buzzer Button */}
      {round.phase === 'reading' && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:static sm:border-0 sm:bg-transparent sm:p-0 dark:border-slate-800/90 dark:bg-slate-950/95">
          <div className="mx-auto max-w-4xl">
            {isDisqualified ? (
              <div className="flex min-h-[68px] items-center justify-center gap-2 rounded-2xl bg-rose-50 px-4 py-4 text-sm font-bold text-rose-700 ring-1 ring-rose-200 dark:bg-slate-900 dark:text-rose-400 dark:ring-rose-500/30">
                <Ban className="h-5 w-5 shrink-0" />
                <span>お手つき規定回数により失格（観戦中）</span>
              </div>
            ) : isSkipping ? (
              <div className="flex min-h-[68px] items-center justify-center gap-2 rounded-2xl bg-amber-50 px-4 py-4 text-sm font-bold text-amber-800 ring-1 ring-amber-200 dark:bg-slate-900 dark:text-amber-300 dark:ring-amber-500/30">
                <PauseCircle className="h-5 w-5 shrink-0" />
                <span>お手つきペナルティによりこの問題は休み</span>
              </div>
            ) : alreadyAttempted ? (
              <div className="flex min-h-[68px] items-center justify-center gap-2 rounded-2xl bg-slate-100 px-4 py-4 text-sm font-bold text-slate-500 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800">
                <ShieldAlert className="h-5 w-5 shrink-0" />
                <span>この問題は解答済みです</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={!canBuzz}
                onClick={() => void handleBuzzClick()}
                className="touch-manipulation select-none flex min-h-[76px] w-full items-center justify-center gap-3 rounded-2xl bg-sky-600 px-6 py-5 text-xl font-extrabold tracking-wider text-white shadow-xl shadow-sky-600/25 ring-2 ring-sky-400/50 transition hover:bg-sky-500 active:scale-[0.97] active:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:ring-0 sm:min-h-[80px] sm:py-6 dark:bg-cyan-500 dark:text-slate-950 dark:shadow-cyan-500/25 dark:ring-cyan-300/40 dark:hover:bg-cyan-400 dark:active:bg-cyan-300 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
              >
                <Zap className="h-7 w-7 fill-current" />
                <span>{buzzing ? 'ロック取得中...' : '早押し！（Space）'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Non-intrusive Floating Chat Drawer */}
      <RoomChat
        chatMap={room.chat}
        playerId={playerId}
        onSendChat={onSendChat}
        variant="floating"
      />
    </div>
  );
}
