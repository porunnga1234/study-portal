import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Eye,
  GitBranch,
  Lightbulb,
  Lock,
  Pause,
  Play,
} from 'lucide-react';
import type { ChoiceItem, QuestionItem, TrapType } from '../types/question';
import type {
  ApproachEvalStatus,
  PracticeEvalStatus,
  SessionRecordItem,
  StudyMode,
  StudyStoreData,
} from '../types/progress';
import { MathText } from '../components/common/MathText';
import { InteractiveVisualPanel } from '../components/visuals/InteractiveVisualPanel';
import {
  getCategoryLabel,
  getSubjectLabel,
  shuffleArray,
} from '../services/dataLoader';

interface StudySessionPageProps {
  sessionTitle: string;
  questions: QuestionItem[];
  initialMode: StudyMode;
  store: StudyStoreData;
  onRecordApproach: (params: {
    questionId: string;
    isChoiceCorrect: boolean;
    evalStatus: ApproachEvalStatus;
    selectedTrap?: TrapType;
  }) => void;
  onRecordPractice: (params: {
    questionId: string;
    evalStatus: PracticeEvalStatus;
    elapsedSeconds: number;
  }) => void;
  onToggleBookmark: (questionId: string) => void;
  onFinishSession: (records: SessionRecordItem[], mode: StudyMode) => void;
  onExit: () => void;
}

const TRAP_BADGE_TEXT: Record<TrapType, string> = {
  common_mistake: 'よくあるミス',
  missing_condition: '条件の見落とし',
  calculation_swamp: '計算沼・遠回り',
  wrong_formula: '公式・定理の誤用',
};

const CHOICE_LABELS = ['A', 'B', 'C', 'D'] as const;

export const StudySessionPage: React.FC<StudySessionPageProps> = ({
  sessionTitle,
  questions,
  initialMode,
  store,
  onRecordApproach,
  onRecordPractice,
  onToggleBookmark,
  onFinishSession,
  onExit,
}) => {
  const [mode, setMode] = useState<StudyMode>(initialMode);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [records, setRecords] = useState<SessionRecordItem[]>([]);

  // Per-question UI states
  const [manualTitlePeek, setManualTitlePeek] = useState(false);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [altOpen, setAltOpen] = useState(false);
  const [roadmapOpen, setRoadmapOpen] = useState(false);

  // Practice mode states
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [practiceAnswerOpen, setPracticeAnswerOpen] = useState(false);
  const [checkedPoints, setCheckedPoints] = useState<Record<number, boolean>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);

  const question = questions[currentIndex];
  const progress = store.progressByQuestion[question.id];
  const hasAlternatives = question.alternativeApproaches.length > 0;

  const displayedChoices: ChoiceItem[] = useMemo(() => {
    return store.settings.shuffleChoices
      ? shuffleArray(question.choices)
      : [...question.choices];
  }, [question.id, question.choices, store.settings.shuffleChoices]);

  // Reset per-question state when moving to next question or switching mode
  const resetQuestionView = useCallback(() => {
    setManualTitlePeek(false);
    setSelectedChoiceId(null);
    setAltOpen(false);
    setRoadmapOpen(false);
    setHintLevel(0);
    setPracticeAnswerOpen(false);
    setCheckedPoints({});
    setElapsedSeconds(0);
    setTimerPaused(false);
  }, []);

  // Stopwatch ticker
  useEffect(() => {
    const isAnswered =
      mode === 'approach' ? selectedChoiceId !== null : practiceAnswerOpen;
    if (timerPaused || isAnswered) return;

    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, timerPaused, selectedChoiceId, practiceAnswerOpen, currentIndex]);

  const advanceOrFinish = useCallback(
    (newRecord: SessionRecordItem) => {
      const updatedRecords = [...records, newRecord];
      if (currentIndex + 1 < questions.length) {
        setRecords(updatedRecords);
        setCurrentIndex((i) => i + 1);
        resetQuestionView();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        onFinishSession(updatedRecords, mode);
      }
    },
    [records, currentIndex, questions.length, resetQuestionView, onFinishSession, mode]
  );

  const handleApproachEval = useCallback(
    (evalStatus: ApproachEvalStatus) => {
      const chosen = displayedChoices.find((c) => c.id === selectedChoiceId);
      const isCorrect = Boolean(chosen?.isCorrect);
      onRecordApproach({
        questionId: question.id,
        isChoiceCorrect: isCorrect,
        evalStatus,
        selectedTrap: chosen?.trapType,
      });
      advanceOrFinish({
        questionId: question.id,
        mode: 'approach',
        isChoiceCorrect: isCorrect,
        approachEval: evalStatus,
        elapsedSeconds,
        usedAlt: evalStatus === 'mastered_alt',
      });
    },
    [
      displayedChoices,
      selectedChoiceId,
      onRecordApproach,
      question.id,
      advanceOrFinish,
      elapsedSeconds,
    ]
  );

  const handlePracticeEval = useCallback(
    (evalStatus: PracticeEvalStatus) => {
      onRecordPractice({
        questionId: question.id,
        evalStatus,
        elapsedSeconds,
      });
      advanceOrFinish({
        questionId: question.id,
        mode: 'practice',
        practiceEval: evalStatus,
        elapsedSeconds,
        usedAlt: evalStatus === 'completed_alt',
      });
    },
    [onRecordPractice, question.id, elapsedSeconds, advanceOrFinish]
  );

  // Keyboard shortcuts for snappy desktop flow
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (mode === 'approach' && selectedChoiceId === null) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          if (displayedChoices[idx]) {
            setSelectedChoiceId(displayedChoices[idx].id);
          }
        }
      } else if (mode === 'practice' && !practiceAnswerOpen) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setPracticeAnswerOpen(true);
        } else if (e.key.toLowerCase() === 'h') {
          setHintLevel((prev) => (prev < 2 ? ((prev + 1) as 1 | 2) : prev));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, selectedChoiceId, displayedChoices, practiceAnswerOpen]);

  const isRevealed =
    mode === 'approach' ? selectedChoiceId !== null : practiceAnswerOpen;
  const showTitle =
    !store.settings.hideTitleBeforeAnswer || isRevealed || manualTitlePeek;

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <main className="quiz-container">
      {/* Top Session Bar */}
      <div className="session-topbar">
        <button type="button" className="btn-secondary" onClick={onExit}>
          <ArrowLeft size={15} />
          中断して戻る
        </button>

        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
          {sessionTitle} （{currentIndex + 1} / {questions.length}）
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '0.4rem 0.65rem', fontSize: '0.76rem' }}
            onClick={() => {
              const nextMode: StudyMode = mode === 'approach' ? 'practice' : 'approach';
              setMode(nextMode);
              resetQuestionView();
            }}
            title="この問題のまま演習モードを切り替える"
          >
            {mode === 'approach' ? '✍️ 実践へ切替' : '⚡ 4択へ切替'}
          </button>
        </div>
      </div>

      <div className="session-progress-bar" aria-hidden="true">
        <div
          className="session-progress-fill"
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Problem Statement Card */}
      <section className="problem-card">
        <div className="problem-meta-header">
          <div className="problem-badges">
            <span className={`subj-badge ${question.subjectId ?? 'math2'}`}>
              {getSubjectLabel(question.subjectId)}
            </span>
            <span className={`cat-badge ${question.category}`}>
              {getCategoryLabel(question.category)} {question.exampleNumber}
            </span>
            <span className="difficulty-dots" title={`難易度 ${question.difficulty}/5`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className={`diff-dot ${n <= question.difficulty ? 'filled' : ''}`}
                />
              ))}
            </span>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              書籍 p.{question.sourcePages.bookPages.join('–')}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            {mode === 'practice' && store.settings.showPracticeTimer && (
              <button
                type="button"
                className="timer-badge"
                onClick={() => setTimerPaused((p) => !p)}
                title={timerPaused ? 'タイマー再開' : 'タイマー一時停止'}
              >
                <Clock size={14} />
                {formatTimer(elapsedSeconds)}
                {timerPaused ? <Play size={12} /> : <Pause size={12} />}
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={() => onToggleBookmark(question.id)}
              aria-label="ブックマーク"
              style={{
                color: progress?.bookmarked ? 'var(--status-warn)' : undefined,
              }}
            >
              <Bookmark size={16} fill={progress?.bookmarked ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>

        {/* Title Row (Spoiler Protected) */}
        <div className="problem-title-row">
          {showTitle ? (
            <div className="revealed-title">{question.title}</div>
          ) : (
            <button
              type="button"
              className="masked-title-btn"
              onClick={() => setManualTitlePeek(true)}
            >
              <Lock size={13} />
              例題タイトルはネタバレ防止のため非表示（タップで表示）
            </button>
          )}
        </div>

        {/* Problem Statement */}
        <div className="problem-body">
          <MathText text={question.problemStatement} />
        </div>

        {/* Focus Prompt (Approach Mode) */}
        {mode === 'approach' && (
          <div className="focus-prompt-box">
            <Compass
              size={18}
              style={{ color: 'var(--brand-primary)', flexShrink: 0, marginTop: '0.18rem' }}
            />
            <MathText text={question.focusPrompt} />
          </div>
        )}
      </section>

      {/* ==================== MODE A: APPROACH 4-CHOICE ==================== */}
      {mode === 'approach' && (
        <>
          <section className="choices-list" aria-label="最初の一手 4択">
            {displayedChoices.map((choice, idx) => {
              const isSelected = selectedChoiceId === choice.id;
              let stateClass = '';
              if (selectedChoiceId !== null) {
                if (choice.isCorrect) {
                  stateClass = isSelected ? 'selected-correct' : 'revealed-correct';
                } else if (isSelected) {
                  stateClass = 'selected-wrong';
                }
              }

              return (
                <button
                  key={choice.id}
                  id={`choice-option-${idx + 1}`}
                  type="button"
                  disabled={selectedChoiceId !== null}
                  className={`choice-btn ${stateClass}`}
                  onClick={() => setSelectedChoiceId(choice.id)}
                >
                  <span className="choice-key">{CHOICE_LABELS[idx]}</span>
                  <div className="choice-content">
                    <MathText text={choice.text} />

                    {selectedChoiceId !== null && (isSelected || choice.isCorrect) && (
                      <div className="choice-feedback-inline">
                        {!choice.isCorrect && choice.trapType && (
                          <span className="trap-pill">
                            罠：{TRAP_BADGE_TEXT[choice.trapType]}
                          </span>
                        )}
                        <MathText text={choice.feedback} />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </section>

          {selectedChoiceId !== null && (
            <section className="explanation-panel">
              {/* CHART Core Box */}
              <div className="chart-core-card">
                <div className="chart-header-tag">CHART / 指針の核心</div>
                <h3 className="chart-summary-headline">
                  <MathText text={question.approachCore.chartSummary} />
                </h3>

                <div className="signal-chips-wrap">
                  {question.approachCore.triggerSignals.map((sig, i) => (
                    <span key={i} className="signal-chip">
                      着眼点: {sig}
                    </span>
                  ))}
                </div>

                <div style={{ fontSize: '0.89rem', color: 'var(--text-secondary)' }}>
                  <MathText text={question.approachCore.pointerDetail} />
                </div>
              </div>

              {/* Interactive Graph / Vector Visualizer */}
              {question.interactiveVisual && (
                <InteractiveVisualPanel visual={question.interactiveVisual} />
              )}

              {/* Other Distractors Review Accordion */}
              <OtherChoicesAccordion
                choices={displayedChoices}
                selectedChoiceId={selectedChoiceId}
              />

              {/* Collapsible Alternative Approaches */}
              {hasAlternatives && (
                <div className="accordion-card">
                  <button
                    id="btn-toggle-alt"
                    type="button"
                    className="accordion-trigger"
                    onClick={() => setAltOpen((o) => !o)}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <GitBranch size={17} style={{ color: 'var(--brand-primary)' }} />
                      別解のアプローチを見る
                      <span className="alt-badge">
                        {question.alternativeApproaches.length} 件
                      </span>
                    </span>
                    {altOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                  </button>
                  {altOpen && (
                    <div className="accordion-body">
                      {question.alternativeApproaches.map((alt) => (
                        <div
                          key={alt.id}
                          style={{
                            marginBottom: '0.75rem',
                            paddingBottom: '0.75rem',
                            borderBottom: '1px solid var(--border-subtle)',
                          }}
                        >
                          <div style={{ fontWeight: 700, marginBottom: '0.3rem' }}>
                            💡 {alt.title}
                          </div>
                          <div style={{ marginBottom: '0.4rem' }}>
                            <strong>最初の一手：</strong>
                            <MathText text={alt.firstStep} as="span" />
                          </div>
                          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                            <MathText text={alt.explanation} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Collapsible Full Solution Preview */}
              <div className="accordion-card">
                <button
                  type="button"
                  className="accordion-trigger"
                  onClick={() => setRoadmapOpen((o) => !o)}
                >
                  <span>📐 計算の流れ・最終的な答えを確認する（任意）</span>
                  {roadmapOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                </button>
                {roadmapOpen && (
                  <div className="accordion-body">
                    <div
                      style={{
                        padding: '0.6rem 0.85rem',
                        borderRadius: '8px',
                        background: 'var(--bg-success-soft)',
                        marginBottom: '0.75rem',
                        fontWeight: 700,
                      }}
                    >
                      答：<MathText text={question.practiceSolution.finalAnswer} as="span" />
                    </div>
                    <ol className="steps-ordered-list">
                      {question.practiceSolution.solutionSteps.map((st, idx) => (
                        <li key={idx}>
                          <MathText text={st} />
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>

              {/* Self-Evaluation Action Bar */}
              <div className="self-eval-card">
                <div className="self-eval-title">
                  <span>自己評価を選んで次の問題へ</span>
                  {hasAlternatives && (
                    <span style={{ fontSize: '0.74rem', color: 'var(--brand-primary)' }}>
                      別解で考えた場合も記録できます
                    </span>
                  )}
                </div>
                <div className="self-eval-grid">
                  <button
                    id="eval-btn-mastered"
                    type="button"
                    className="eval-btn mastered"
                    onClick={() => handleApproachEval('mastered')}
                  >
                    <span className="eval-btn-main">◎ 迷わず方針が立った</span>
                    <span className="eval-btn-sub">根拠まで含めて即断できた</span>
                  </button>

                  <button
                    id="eval-btn-alt"
                    type="button"
                    className={`eval-btn alt ${hasAlternatives ? 'highlighted' : ''}`}
                    onClick={() => handleApproachEval('mastered_alt')}
                  >
                    <span className="eval-btn-main">★ 別解で考えた</span>
                    <span className="eval-btn-sub">
                      有効な別ルートの方針を思い浮かべた
                    </span>
                  </button>

                  <button
                    id="eval-btn-review"
                    type="button"
                    className="eval-btn review"
                    onClick={() => handleApproachEval('review_needed')}
                  >
                    <span className="eval-btn-main">△ 迷った・根拠が曖昧</span>
                    <span className="eval-btn-sub">要復習デッキに入れて再確認する</span>
                  </button>

                  <button
                    id="eval-btn-struggled"
                    type="button"
                    className="eval-btn struggled"
                    onClick={() => handleApproachEval('struggled')}
                  >
                    <span className="eval-btn-main">× 方針が立たなかった</span>
                    <span className="eval-btn-sub">重点復習対象として記録する</span>
                  </button>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {/* ==================== MODE B: PRACTICE SOLVING ==================== */}
      {mode === 'practice' && (
        <>
          {!practiceAnswerOpen && (
            <section className="practice-controls-card">
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                手元のノート・紙に解答を作成してください。途中で手が止まったら段階ヒントを開けます。
              </div>

              <div className="hints-buttons-row">
                <button
                  id="btn-practice-hint-1"
                  type="button"
                  className="btn-secondary"
                  disabled={hintLevel >= 1}
                  onClick={() => setHintLevel(1)}
                >
                  <Lightbulb size={15} />
                  ヒント1：着眼点シグナルを見る
                </button>
                <button
                  id="btn-practice-hint-2"
                  type="button"
                  className="btn-secondary"
                  disabled={hintLevel >= 2}
                  onClick={() => setHintLevel(2)}
                >
                  <Compass size={15} />
                  ヒント2：CHART（最初の一手）を見る
                </button>
              </div>

              {hintLevel >= 1 && (
                <div className="hint-reveal-box">
                  <strong style={{ fontSize: '0.8rem', color: 'var(--brand-primary)' }}>
                    💡 ヒント1（問題文の着眼点）：
                  </strong>
                  <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                    {question.approachCore.triggerSignals.map((sig, idx) => (
                      <li key={idx}>{sig}</li>
                    ))}
                  </ul>
                </div>
              )}

              {hintLevel >= 2 && (
                <div className="hint-reveal-box">
                  <strong style={{ fontSize: '0.8rem', color: 'var(--subj-math2)' }}>
                    🧭 ヒント2（最初の一手・CHART）：
                  </strong>
                  <div style={{ fontWeight: 700, marginTop: '0.25rem' }}>
                    <MathText text={question.approachCore.chartSummary} />
                  </div>
                </div>
              )}

              <button
                id="btn-open-practice-solution"
                type="button"
                className="btn-primary"
                style={{ padding: '0.78rem 1rem', fontSize: '0.92rem' }}
                onClick={() => setPracticeAnswerOpen(true)}
              >
                <Eye size={17} />
                解答・採点チェックポイントを開く
              </button>
            </section>
          )}

          {practiceAnswerOpen && (
            <section className="explanation-panel">
              {/* Final Conclusion Box */}
              <div className="final-answer-box">
                <div
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    color: 'var(--status-success)',
                    marginBottom: '0.25rem',
                  }}
                >
                  最終的な答え
                </div>
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                  <MathText text={question.practiceSolution.finalAnswer} />
                </div>
              </div>

              {/* Step-by-Step Full Solution */}
              <div className="problem-card" style={{ marginBottom: 0 }}>
                <h3 style={{ margin: '0 0 0.7rem', fontSize: '0.96rem', fontWeight: 800 }}>
                  記述解答の論理ステップ
                </h3>
                <ol className="steps-ordered-list">
                  {question.practiceSolution.solutionSteps.map((step, idx) => (
                    <li key={idx} style={{ fontSize: '0.91rem' }}>
                      <MathText text={step} />
                    </li>
                  ))}
                </ol>

                {/* Scoring Checkpoints */}
                <div style={{ marginTop: '1.1rem' }}>
                  <h4 style={{ margin: '0 0 0.45rem', fontSize: '0.86rem', fontWeight: 800 }}>
                    ✅ 減点防止・自己採点チェックリスト
                  </h4>
                  <div className="checkpoint-list">
                    {question.practiceSolution.scoringCheckpoints.map((cp, idx) => (
                      <label key={idx} className="checkpoint-item">
                        <input
                          type="checkbox"
                          checked={Boolean(checkedPoints[idx])}
                          onChange={(e) =>
                            setCheckedPoints((prev) => ({
                              ...prev,
                              [idx]: e.target.checked,
                            }))
                          }
                        />
                        <MathText text={cp} as="span" />
                      </label>
                    ))}
                  </div>
                </div>

                {question.practiceSolution.reviewNotes && (
                  <div
                    style={{
                      marginTop: '0.95rem',
                      padding: '0.7rem 0.9rem',
                      borderRadius: '8px',
                      background: 'var(--bg-elevated)',
                      fontSize: '0.84rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <strong>📝 検討・補足：</strong>
                    <MathText text={question.practiceSolution.reviewNotes} as="span" />
                  </div>
                )}
              </div>

              {/* CHART Summary Card */}
              <div className="chart-core-card">
                <div className="chart-header-tag">CHART / 指針の確認</div>
                <h3 className="chart-summary-headline">
                  <MathText text={question.approachCore.chartSummary} />
                </h3>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  <MathText text={question.approachCore.pointerDetail} />
                </div>
              </div>

              {/* Interactive Graph / Vector Visualizer */}
              {question.interactiveVisual && (
                <InteractiveVisualPanel visual={question.interactiveVisual} />
              )}

              {/* Alternative Solutions in Practice Mode */}
              {hasAlternatives && (
                <div className="accordion-card">
                  <button
                    type="button"
                    className="accordion-trigger"
                    onClick={() => setAltOpen((o) => !o)}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <GitBranch size={17} style={{ color: 'var(--brand-primary)' }} />
                      別解の解答・本解との比較を見る
                      <span className="alt-badge">
                        {question.alternativeApproaches.length} 件
                      </span>
                    </span>
                    {altOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                  </button>
                  {altOpen && (
                    <div className="accordion-body">
                      {question.alternativeApproaches.map((alt) => (
                        <div key={alt.id} style={{ marginBottom: '0.85rem' }}>
                          <div style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
                            💡 {alt.title}
                          </div>
                          <div style={{ marginBottom: '0.45rem' }}>
                            <MathText text={alt.firstStep} />
                          </div>
                          {alt.fullSteps && alt.fullSteps.length > 0 && (
                            <ol
                              className="steps-ordered-list"
                              style={{ marginBottom: '0.45rem', fontSize: '0.86rem' }}
                            >
                              {alt.fullSteps.map((s, idx) => (
                                <li key={idx}>
                                  <MathText text={s} />
                                </li>
                              ))}
                            </ol>
                          )}
                          <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                            <MathText text={alt.explanation} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Practice Self-Evaluation Action Bar */}
              <div className="self-eval-card">
                <div className="self-eval-title">
                  <span>自己採点結果を選んで次へ</span>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    解答時間: {formatTimer(elapsedSeconds)}
                  </span>
                </div>
                <div className="self-eval-grid">
                  <button
                    type="button"
                    className="eval-btn mastered"
                    onClick={() => handlePracticeEval('completed')}
                  >
                    <span className="eval-btn-main">◎ 自力で完答できた</span>
                    <span className="eval-btn-sub">論理・断り書き・計算すべて正解</span>
                  </button>

                  <button
                    type="button"
                    className={`eval-btn alt ${hasAlternatives ? 'highlighted' : ''}`}
                    onClick={() => handlePracticeEval('completed_alt')}
                  >
                    <span className="eval-btn-main">★ 別解で完答できた</span>
                    <span className="eval-btn-sub">別ルートで最後まで正しく導けた</span>
                  </button>

                  <button
                    type="button"
                    className="eval-btn review"
                    onClick={() => handlePracticeEval('calc_mistake')}
                  >
                    <span className="eval-btn-main">△ 方針○・計算/記述ミス</span>
                    <span className="eval-btn-sub">最初の一手は合ったが途中で失点</span>
                  </button>

                  <button
                    type="button"
                    className="eval-btn struggled"
                    onClick={() => handlePracticeEval('stuck')}
                  >
                    <span className="eval-btn-main">× 手が止まった・未完答</span>
                    <span className="eval-btn-sub">ヒント頼み、または方針が立たず</span>
                  </button>
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
};

const OtherChoicesAccordion: React.FC<{
  choices: ChoiceItem[];
  selectedChoiceId: string;
}> = ({ choices, selectedChoiceId }) => {
  const [open, setOpen] = useState(false);
  const unselectedWrong = choices.filter(
    (c) => !c.isCorrect && c.id !== selectedChoiceId
  );
  if (unselectedWrong.length === 0) return null;

  return (
    <div className="accordion-card">
      <button
        type="button"
        className="accordion-trigger"
        onClick={() => setOpen((o) => !o)}
      >
        <span>他のハズレ選択肢が「なぜ詰まるか」も確認する（{unselectedWrong.length}件）</span>
        {open ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
      </button>
      {open && (
        <div className="accordion-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {unselectedWrong.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: '0.7rem 0.85rem',
                  borderRadius: '8px',
                  background: 'var(--bg-subtle)',
                  fontSize: '0.85rem',
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: '0.35rem' }}>
                  <MathText text={c.text} />
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  {c.trapType && (
                    <span className="trap-pill">罠：{TRAP_BADGE_TEXT[c.trapType]}</span>
                  )}
                  <MathText text={c.feedback} as="span" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
