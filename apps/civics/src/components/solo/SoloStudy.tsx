import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  BookOpen,
  BookmarkCheck,
  BookmarkPlus,
  Play,
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trash2,
  Zap,
  Target,
  Flame,
  Eye,
  HelpCircle,
  Gauge,
  Layers,
  Grid2x2,
  Keyboard,
} from 'lucide-react';
import {
  ALL_QUESTIONS,
  checkAnswer,
  getAllUnits,
  getQuestionById,
  getQuestionsByUnits,
  shuffleArray,
} from '../../lib/quizUtils';
import { audioEngine } from '../../lib/audio';
import { AnswerInputArea } from '../AnswerInputArea';
import { WrongChoicesExplanation } from '../WrongChoicesExplanation';
import type { AnswerFormat } from '../../types/room';
import type { Question } from '../../types/question';
import type { QuestionMastery } from '../../types/storage';

export type SoloModeType = AnswerFormat | 'flashcard';

interface SoloStudyProps {
  initialMode?: 'review' | 'units';
  reviewList: string[];
  mastery: Record<string, QuestionMastery>;
  onAddToReviewList: (questionIds: string[]) => void;
  onRemoveFromReviewList: (questionId: string) => void;
  onClearReviewList: () => void;
  onRecordAnswer: (
    questionId: string,
    outcome: 'correct' | 'fuzzy' | 'wrong'
  ) => void;
}

const SOLO_MODE_META: Record<
  SoloModeType,
  { label: string; desc: string }
> = {
  choice4: { label: '4択クイズ', desc: 'キー 1〜4 で即答' },
  flashcard: { label: '一問一答', desc: '3段階自己採点' },
  panel: { label: '文字パネル', desc: '1文字ずつタップ' },
  text: { label: '用語入力', desc: '表記揺れ自動補正' },
};

const FAST_ADVANCE_MS = 450;

export function SoloStudy({
  initialMode = 'units',
  reviewList,
  mastery,
  onAddToReviewList,
  onRemoveFromReviewList,
  onClearReviewList,
  onRecordAnswer,
}: SoloStudyProps) {
  const [sourceMode, setSourceMode] = useState<'review' | 'units' | 'unmastered'>(
    initialMode
  );
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [studyMode, setStudyMode] = useState<SoloModeType>('choice4');
  const [highSpeedMode, setHighSpeedMode] = useState(true);
  const [autoRemoveOnMastered, setAutoRemoveOnMastered] = useState(true);

  const [sessionQueue, setSessionQueue] = useState<Question[] | null>(null);
  const [sessionLabel, setSessionLabel] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flashcardRevealed, setFlashcardRevealed] = useState(false);
  const [lastResult, setLastResult] = useState<{
    outcome: 'correct' | 'fuzzy' | 'wrong';
    submitted: string;
    autoAdvancing: boolean;
  } | null>(null);
  const [sessionScore, setSessionScore] = useState({
    correct: 0,
    fuzzy: 0,
    wrong: 0,
  });

  const autoAdvanceTimerRef = useRef<number | null>(null);

  const clearAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAutoAdvance();
  }, [clearAutoAdvance]);

  useEffect(() => {
    setSourceMode(initialMode);
    if (initialMode === 'review' && reviewList.length > 0) {
      const qs = reviewList
        .map((id) => getQuestionById(id))
        .filter((q): q is Question => Boolean(q));
      if (qs.length > 0) {
        clearAutoAdvance();
        setSessionQueue(shuffleArray(qs));
        setSessionLabel('ソロ復習リスト');
        setCurrentIndex(0);
        setFlashcardRevealed(false);
        setLastResult(null);
        setSessionScore({ correct: 0, fuzzy: 0, wrong: 0 });
      }
    }
  }, [initialMode]);

  const allUnits = useMemo(() => getAllUnits(), []);
  const reviewSet = useMemo(() => new Set(reviewList), [reviewList]);

  // 2-consecutive-correct mastery stats
  const masteryStats = useMemo(() => {
    let mastered = 0;
    let reach = 0;
    for (const q of ALL_QUESTIONS) {
      const streak = mastery[q.id]?.streak ?? 0;
      if (streak >= 2) mastered++;
      else if (streak === 1) reach++;
    }
    const total = ALL_QUESTIONS.length;
    const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    return { mastered, reach, unmastered: total - mastered, total, pct };
  }, [mastery]);

  // Weak questions: in reviewList OR wrong > 0 and not yet mastered (streak < 2)
  const weakQuestions = useMemo(() => {
    const ids = new Set<string>(reviewList);
    for (const q of ALL_QUESTIONS) {
      const m = mastery[q.id];
      if (m && m.wrong > 0 && (m.streak ?? 0) < 2) {
        ids.add(q.id);
      }
    }
    return ALL_QUESTIONS.filter((q) => ids.has(q.id));
  }, [reviewList, mastery]);

  const reviewQuestions = useMemo(
    () =>
      reviewList
        .map((id) => getQuestionById(id))
        .filter((q): q is Question => Boolean(q)),
    [reviewList]
  );

  const unmasteredQuestions = useMemo(
    () =>
      getQuestionsByUnits(selectedUnits).filter(
        (q) => (mastery[q.id]?.streak ?? 0) < 2
      ),
    [selectedUnits, mastery]
  );

  const unitQuestions = useMemo(
    () => getQuestionsByUnits(selectedUnits),
    [selectedUnits]
  );

  const activePool =
    sourceMode === 'review'
      ? reviewQuestions
      : sourceMode === 'unmastered'
        ? unmasteredQuestions
        : unitQuestions;

  const launchSession = (questions: Question[], label: string) => {
    if (questions.length === 0) return;
    clearAutoAdvance();
    setSessionQueue(shuffleArray(questions));
    setSessionLabel(label);
    setCurrentIndex(0);
    setFlashcardRevealed(false);
    setLastResult(null);
    setSessionScore({ correct: 0, fuzzy: 0, wrong: 0 });
  };

  const currentQuestion =
    sessionQueue && currentIndex < sessionQueue.length
      ? sessionQueue[currentIndex]
      : null;

  const handleNext = useCallback(() => {
    clearAutoAdvance();
    if (!sessionQueue) return;
    setLastResult(null);
    setFlashcardRevealed(false);
    setCurrentIndex((i) => i + 1);
  }, [sessionQueue, clearAutoAdvance]);

  const applyOutcome = useCallback(
    (
      question: Question,
      outcome: 'correct' | 'fuzzy' | 'wrong',
      submitted: string,
      allowAutoAdvance: boolean
    ) => {
      const prevStreak = mastery[question.id]?.streak ?? 0;
      const nextStreak = outcome === 'correct' ? prevStreak + 1 : 0;

      onRecordAnswer(question.id, outcome);

      if (outcome === 'correct') {
        audioEngine.playCorrect();
        setSessionScore((s) => ({ ...s, correct: s.correct + 1 }));
        if (autoRemoveOnMastered && nextStreak >= 2 && reviewSet.has(question.id)) {
          onRemoveFromReviewList(question.id);
        }
      } else if (outcome === 'fuzzy') {
        audioEngine.playTick();
        setSessionScore((s) => ({ ...s, fuzzy: s.fuzzy + 1 }));
        onAddToReviewList([question.id]);
      } else {
        audioEngine.playWrong();
        setSessionScore((s) => ({ ...s, wrong: s.wrong + 1 }));
        onAddToReviewList([question.id]);
      }

      const willAutoAdvance =
        allowAutoAdvance && highSpeedMode && outcome === 'correct';

      setLastResult({
        outcome,
        submitted,
        autoAdvancing: willAutoAdvance,
      });

      if (willAutoAdvance) {
        clearAutoAdvance();
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          setLastResult(null);
          setFlashcardRevealed(false);
          setCurrentIndex((i) => i + 1);
        }, FAST_ADVANCE_MS);
      }
    },
    [
      mastery,
      onRecordAnswer,
      autoRemoveOnMastered,
      reviewSet,
      onRemoveFromReviewList,
      onAddToReviewList,
      highSpeedMode,
      clearAutoAdvance,
    ]
  );

  const handleAnswerSubmit = useCallback(
    (submitted: string) => {
      if (!currentQuestion || lastResult || studyMode === 'flashcard') return;
      const isCorrect = checkAnswer(currentQuestion, submitted, studyMode);
      applyOutcome(
        currentQuestion,
        isCorrect ? 'correct' : 'wrong',
        submitted,
        true
      );
    },
    [currentQuestion, lastResult, studyMode, applyOutcome]
  );

  const handleFlashcardGrade = useCallback(
    (outcome: 'correct' | 'fuzzy' | 'wrong') => {
      if (!currentQuestion) return;
      const label =
        outcome === 'correct'
          ? '完璧！'
          : outcome === 'fuzzy'
            ? 'あやふや'
            : '覚え直し';
      // In flashcard mode, grading immediately advances (0.2s quick beat on correct, or instant next)
      applyOutcome(currentQuestion, outcome, label, false);
      clearAutoAdvance();
      autoAdvanceTimerRef.current = window.setTimeout(
        () => {
          setLastResult(null);
          setFlashcardRevealed(false);
          setCurrentIndex((i) => i + 1);
        },
        outcome === 'correct' ? 220 : 320
      );
    },
    [currentQuestion, applyOutcome, clearAutoAdvance]
  );

  // Keyboard shortcuts during active session
  useEffect(() => {
    if (!sessionQueue || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229 || e.repeat) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      // Flashcard shortcuts
      if (studyMode === 'flashcard' && !lastResult) {
        if (!flashcardRevealed && (e.code === 'Space' || e.key === 'Enter')) {
          e.preventDefault();
          setFlashcardRevealed(true);
          return;
        }
        if (flashcardRevealed) {
          if (e.key === '1') {
            e.preventDefault();
            handleFlashcardGrade('wrong');
          } else if (e.key === '2') {
            e.preventDefault();
            handleFlashcardGrade('fuzzy');
          } else if (e.key === '3') {
            e.preventDefault();
            handleFlashcardGrade('correct');
          }
          return;
        }
      }

      // Post-answer shortcuts
      if (lastResult) {
        if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleNext();
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          if (reviewSet.has(currentQuestion.id)) {
            onRemoveFromReviewList(currentQuestion.id);
          } else {
            onAddToReviewList([currentQuestion.id]);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    sessionQueue,
    currentQuestion,
    studyMode,
    flashcardRevealed,
    lastResult,
    handleFlashcardGrade,
    handleNext,
    reviewSet,
    onRemoveFromReviewList,
    onAddToReviewList,
  ]);

  const toggleUnit = (name: string) => {
    setSelectedUnits((prev) =>
      prev.includes(name) ? prev.filter((u) => u !== name) : [...prev, name]
    );
  };

  // Active Study Session View
  if (sessionQueue) {
    if (!currentQuestion) {
      return (
        <div className="animate-fade-slide-up mx-auto max-w-2xl space-y-5 rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200/80 sm:p-8 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/30">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            {sessionLabel} 完了！
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-5 font-mono text-sm">
            <span className="text-emerald-700 dark:text-emerald-300">
              正解/完璧: <strong>{sessionScore.correct}</strong>
            </span>
            {sessionScore.fuzzy > 0 && (
              <span className="text-amber-700 dark:text-amber-300">
                あやふや: <strong>{sessionScore.fuzzy}</strong>
              </span>
            )}
            <span className="text-rose-700 dark:text-rose-300">
              不正解/覚え直し: <strong>{sessionScore.wrong}</strong>
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            2回連続正解した問題は「習得済み」になります。誤答・あやふやな問題は復習リストへ登録されました。
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {weakQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => launchSession(weakQuestions, '弱点攻略')}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-500"
              >
                <Target className="h-4 w-4" />
                <span>弱点攻略を続ける ({weakQuestions.length}問)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                clearAutoAdvance();
                setSessionQueue(null);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
            >
              <RotateCcw className="h-4 w-4" />
              <span>設定に戻る</span>
            </button>
          </div>
        </div>
      );
    }

    const isInReview = reviewSet.has(currentQuestion.id);
    const currentStreak = mastery[currentQuestion.id]?.streak ?? 0;

    return (
      <div className="animate-fade-slide-up mx-auto max-w-3xl space-y-4">
        {/* Session Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-2.5 text-xs shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-sky-50 px-2 py-0.5 font-mono font-bold text-sky-700 ring-1 ring-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-0">
              {currentIndex + 1} / {sessionQueue.length}
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {sessionLabel}
            </span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              {SOLO_MODE_META[studyMode].label}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {studyMode !== 'flashcard' && (
              <button
                type="button"
                onClick={() => setHighSpeedMode((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  highSpeedMode
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
                title="正解時に0.45秒で自動的に次の問題へ進みます"
              >
                <Gauge className="h-3.5 w-3.5" />
                <span>高速周回 {highSpeedMode ? 'ON' : 'OFF'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                clearAutoAdvance();
                setSessionQueue(null);
              }}
              className="font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              終了する
            </button>
          </div>
        </div>

        {/* Question Card */}
        <section className="space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 sm:p-7 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-950 dark:text-slate-300 dark:ring-slate-800">
                {currentQuestion.unit} (p.{currentQuestion.page})
              </span>
              {currentStreak >= 2 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
                  <CheckCircle2 className="h-3 w-3" />
                  習得済 ({currentStreak}連続)
                </span>
              ) : currentStreak === 1 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700 ring-1 ring-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-cyan-500/30">
                  <Flame className="h-3 w-3" />
                  あと1回で習得
                </span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() =>
                isInReview
                  ? onRemoveFromReviewList(currentQuestion.id)
                  : onAddToReviewList([currentQuestion.id])
              }
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                isInReview
                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {isInReview ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  <span>復習リスト登録済</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  <span>復習リストに追加</span>
                </>
              )}
            </button>
          </div>

          <p className="text-lg leading-relaxed font-semibold text-slate-900 sm:text-xl dark:text-slate-100">
            {currentQuestion.question}
          </p>

          {/* Flashcard (一問一答・3段階自己採点) Mode */}
          {studyMode === 'flashcard' ? (
            !flashcardRevealed ? (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setFlashcardRevealed(true)}
                  className="touch-manipulation select-none inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-sky-500 active:scale-[0.98] dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
                >
                  <Eye className="h-5 w-5" />
                  <span>答えを見る（Space / Enter）</span>
                </button>
              </div>
            ) : (
              <div className="animate-feedback-pop space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="space-y-1.5 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    正解
                  </div>
                  <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                    {currentQuestion.answer}
                  </div>
                  {currentQuestion.aliases.length > 0 && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      別表記: {currentQuestion.aliases.join(' / ')}
                    </div>
                  )}
                  <p className="pt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {currentQuestion.explanation}
                  </p>
                </div>

                <WrongChoicesExplanation
                  question={currentQuestion}
                  defaultOpen={false}
                />

                {/* 3-Stage Self-Grading */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>理解度を3段階で自己採点してください</span>
                    <span className="hidden sm:inline">キー 1 / 2 / 3</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      disabled={Boolean(lastResult)}
                      onClick={() => handleFlashcardGrade('wrong')}
                      className="touch-manipulation select-none flex flex-col items-center gap-1 rounded-xl bg-rose-50 px-3 py-3 text-rose-800 ring-1 ring-rose-200 transition hover:bg-rose-100 active:scale-95 disabled:opacity-50 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/30 dark:hover:bg-rose-500/25"
                    >
                      <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                      <span className="text-xs font-extrabold sm:text-sm">1. 覚え直し</span>
                      <span className="text-[10px] opacity-75">連続リセット</span>
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(lastResult)}
                      onClick={() => handleFlashcardGrade('fuzzy')}
                      className="touch-manipulation select-none flex flex-col items-center gap-1 rounded-xl bg-amber-50 px-3 py-3 text-amber-900 ring-1 ring-amber-200 transition hover:bg-amber-100 active:scale-95 disabled:opacity-50 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/30 dark:hover:bg-amber-500/25"
                    >
                      <HelpCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                      <span className="text-xs font-extrabold sm:text-sm">2. あやふや</span>
                      <span className="text-[10px] opacity-75">復習へ追加</span>
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(lastResult)}
                      onClick={() => handleFlashcardGrade('correct')}
                      className="touch-manipulation select-none flex flex-col items-center gap-1 rounded-xl bg-emerald-50 px-3 py-3 text-emerald-900 ring-1 ring-emerald-200 transition hover:bg-emerald-100 active:scale-95 disabled:opacity-50 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/30 dark:hover:bg-emerald-500/25"
                    >
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-xs font-extrabold sm:text-sm">3. 完璧！</span>
                      <span className="text-[10px] opacity-75">連続正解 +1</span>
                    </button>
                  </div>
                </div>
              </div>
            )
          ) : !lastResult ? (
            <AnswerInputArea
              question={currentQuestion}
              format={studyMode}
              seed={`solo-${currentQuestion.id}-${currentIndex}`}
              onSubmit={handleAnswerSubmit}
            />
          ) : (
            <div className="animate-feedback-pop space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div
                className={`flex items-center justify-between gap-2.5 rounded-xl px-4 py-3 text-sm font-bold ring-1 ${
                  lastResult.outcome === 'correct'
                    ? 'bg-emerald-50 text-emerald-900 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/30'
                    : 'bg-rose-50 text-rose-900 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/30'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {lastResult.outcome === 'correct' ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        正解！
                        {lastResult.autoAdvancing
                          ? '（0.45秒で自動送り中...）'
                          : ''}
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                      <span>
                        不正解（あなたの解答: {lastResult.submitted}）— 復習リストに追加しました
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  正解
                </div>
                <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                  {currentQuestion.answer}
                </div>
                <p className="pt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {currentQuestion.explanation}
                </p>
              </div>

              <WrongChoicesExplanation
                question={currentQuestion}
                submittedAnswer={lastResult.submitted}
                defaultOpen={lastResult.outcome !== 'correct'}
              />

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-sky-500 active:scale-[0.98] dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
              >
                <span>次の問題へ（Enter / Space）</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  // Solo Dashboard & Setup View
  return (
    <div className="animate-fade-slide-up mx-auto max-w-4xl space-y-6">
      {/* Header & Quick Weak-Point Attack CTA */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-sky-600 uppercase dark:text-cyan-400">
            <BookOpen className="h-3.5 w-3.5" />
            <span>High-Tempo Solo Practice</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            ソロ高速学習 & 弱点攻略
          </h1>
        </div>

        <button
          type="button"
          disabled={weakQuestions.length === 0}
          onClick={() => launchSession(weakQuestions, '弱点攻略')}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-rose-500 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 sm:text-sm dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
        >
          <Target className="h-4 w-4" />
          <span>弱点攻略を開始（{weakQuestions.length}問）</span>
        </button>
      </section>

      {/* 2-Consecutive-Correct Mastery Progress Card */}
      <section className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <Flame className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>習得進捗（2回連続正解で習得済み）</span>
          </div>
          <span className="font-mono text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
            {masteryStats.mastered} / {masteryStats.total} 問 ({masteryStats.pct}%)
          </span>
        </div>

        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${masteryStats.pct}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
          <div className="rounded-xl bg-emerald-50/70 p-2.5 ring-1 ring-emerald-200/70 dark:bg-emerald-500/10 dark:ring-emerald-500/20">
            <div className="font-mono text-base font-extrabold text-emerald-700 dark:text-emerald-300">
              {masteryStats.mastered}
            </div>
            <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
              習得済み (2連続)
            </div>
          </div>
          <div className="rounded-xl bg-sky-50/70 p-2.5 ring-1 ring-sky-200/70 dark:bg-cyan-500/10 dark:ring-cyan-500/20">
            <div className="font-mono text-base font-extrabold text-sky-700 dark:text-cyan-300">
              {masteryStats.reach}
            </div>
            <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
              あと1回で習得
            </div>
          </div>
          <div className="rounded-xl bg-amber-50/70 p-2.5 ring-1 ring-amber-200/70 dark:bg-amber-500/10 dark:ring-amber-500/20">
            <div className="font-mono text-base font-extrabold text-amber-700 dark:text-amber-300">
              {weakQuestions.length}
            </div>
            <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
              弱点・復習対象
            </div>
          </div>
        </div>
      </section>

      {/* Source Mode Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setSourceMode('unmastered')}
          className={`flex items-center justify-between rounded-2xl p-4 text-left transition ${
            sourceMode === 'unmastered'
              ? 'bg-emerald-50 text-emerald-950 shadow-sm ring-2 ring-emerald-500 dark:bg-emerald-500/15 dark:text-emerald-100 dark:shadow-none'
              : 'bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/80 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:shadow-none dark:ring-slate-800 dark:hover:bg-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold">
              <Flame className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>未習得のみ周回</span>
            </div>
            <div className="mt-0.5 text-xs opacity-75">2連続正解まで集中演習</div>
          </div>
          <span className="font-mono text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
            {unmasteredQuestions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSourceMode('review')}
          className={`flex items-center justify-between rounded-2xl p-4 text-left transition ${
            sourceMode === 'review'
              ? 'bg-amber-50 text-amber-950 shadow-sm ring-2 ring-amber-400 dark:bg-amber-500/15 dark:text-amber-100 dark:shadow-none'
              : 'bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/80 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:shadow-none dark:ring-slate-800 dark:hover:bg-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold">
              <BookmarkCheck className="h-4 w-4 text-amber-500 dark:text-amber-400" />
              <span>ソロ復習リスト</span>
            </div>
            <div className="mt-0.5 text-xs opacity-75">対戦・ソロの登録問題</div>
          </div>
          <span className="font-mono text-xl font-extrabold text-amber-600 dark:text-amber-300">
            {reviewList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSourceMode('units')}
          className={`flex items-center justify-between rounded-2xl p-4 text-left transition ${
            sourceMode === 'units'
              ? 'bg-sky-50 text-sky-950 shadow-sm ring-2 ring-sky-500 dark:bg-cyan-500/15 dark:text-cyan-100 dark:shadow-none dark:ring-cyan-400'
              : 'bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/80 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:shadow-none dark:ring-slate-800 dark:hover:bg-slate-800'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold">
              <Zap className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
              <span>全問・単元別</span>
            </div>
            <div className="mt-0.5 text-xs opacity-75">
              全{ALL_QUESTIONS.length}問から自由選択
            </div>
          </div>
          <span className="font-mono text-xl font-extrabold text-sky-600 dark:text-cyan-300">
            {unitQuestions.length}
          </span>
        </button>
      </div>

      {/* 4 Study Modes + Options + Units */}
      <section className="space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
        {/* 4 Exercise Modes */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
            演習モード（4種類）
          </label>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(
              [
                { id: 'choice4', Icon: Grid2x2 },
                { id: 'flashcard', Icon: Layers },
                { id: 'panel', Icon: Zap },
                { id: 'text', Icon: Keyboard },
              ] as Array<{ id: SoloModeType; Icon: typeof Zap }>
            ).map(({ id, Icon }) => {
              const active = studyMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStudyMode(id)}
                  className={`flex flex-col items-start gap-1 rounded-xl p-3 text-left transition ${
                    active
                      ? 'bg-sky-50 text-sky-900 ring-2 ring-sky-500 dark:bg-cyan-500/20 dark:text-cyan-100 dark:ring-cyan-400'
                      : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold sm:text-sm">
                    <Icon className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
                    <span>{SOLO_MODE_META[id].label}</span>
                  </div>
                  <span className="text-[11px] opacity-75">
                    {SOLO_MODE_META[id].desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* High-Speed Mode & Review Auto-Remove Options */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setHighSpeedMode((v) => !v)}
            className={`flex items-center justify-between rounded-xl px-4 py-3 text-left transition ${
              highSpeedMode
                ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/40'
                : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800'
            }`}
          >
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <Gauge className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>高速周回モード（正解時 0.45秒 自動送り）</span>
              </div>
              <div className="text-[11px] opacity-80">
                誤答時のみ解説で停止します
              </div>
            </div>
            <span
              className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                highSpeedMode ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  highSpeedMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRemoveOnMastered((v) => !v)}
            className={`flex items-center justify-between rounded-xl px-4 py-3 text-left transition ${
              autoRemoveOnMastered
                ? 'bg-sky-50 text-sky-900 ring-1 ring-sky-200 dark:bg-cyan-500/15 dark:text-cyan-200 dark:ring-cyan-500/40'
                : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800'
            }`}
          >
            <div>
              <div className="text-xs font-bold">習得時に復習リストから自動卒業</div>
              <div className="text-[11px] opacity-80">
                2回連続正解で復習リストから自動で外します
              </div>
            </div>
            <span
              className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                autoRemoveOnMastered ? 'bg-sky-600 dark:bg-cyan-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  autoRemoveOnMastered ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Review list preview OR Unit filter */}
        {sourceMode === 'review' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                登録中の復習問題 ({reviewQuestions.length}問)
              </span>
              {reviewList.length > 0 && (
                <button
                  type="button"
                  onClick={onClearReviewList}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>リストを空にする</span>
                </button>
              )}
            </div>

            {reviewQuestions.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500 ring-1 ring-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800">
                復習リストはまだ空です。オンライン早押し対戦の終了画面やソロ学習・用語辞書から登録できます。
              </div>
            ) : (
              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {reviewQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800"
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-bold text-emerald-700 dark:text-emerald-300">
                        {q.answer}
                      </span>
                      <span className="ml-2 text-slate-600 dark:text-slate-400">
                        {q.question}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveFromReviewList(q.id)}
                      className="shrink-0 text-slate-400 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400"
                      aria-label="復習リストから削除"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                単元フィルター（未選択＝全単元）
              </span>
              {selectedUnits.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedUnits([])}
                  className="text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-cyan-400 dark:hover:text-cyan-300"
                >
                  選択解除
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allUnits.map((u) => {
                const active = selectedUnits.includes(u.name);
                return (
                  <button
                    key={u.name}
                    type="button"
                    onClick={() => toggleUnit(u.name)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-400 dark:bg-indigo-500/25 dark:text-indigo-200 dark:ring-indigo-400'
                        : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800'
                    }`}
                  >
                    {u.name} ({u.count})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={activePool.length === 0}
          onClick={() =>
            launchSession(
              activePool,
              sourceMode === 'review'
                ? 'ソロ復習リスト'
                : sourceMode === 'unmastered'
                  ? '未習得のみ周回'
                  : '単元別高速周回'
            )
          }
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-sky-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>
            {sourceMode === 'review'
              ? `復習リストを開始する（${reviewQuestions.length}問）`
              : sourceMode === 'unmastered'
                ? `未習得のみ周回を開始する（${unmasteredQuestions.length}問）`
                : `ソロ学習を開始する（${unitQuestions.length}問）`}
          </span>
        </button>
      </section>
    </div>
  );
}
