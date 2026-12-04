import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Dices,
  Flag,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import type {
  MockQuestionScoreRecord,
  MockTestAttempt,
  MockTestPaper,
} from '../types/mockTest';
import { MathText } from '../components/common/MathText';
import { InteractiveVisualPanel } from '../components/visuals/InteractiveVisualPanel';
import { getSubjectLabel } from '../services/dataLoader';

interface MockTestSessionPageProps {
  paper: MockTestPaper;
  onSaveAttempt: (attempt: MockTestAttempt) => void;
  onNextRound?: () => void;
  onRetryRandom: () => void;
  onExit: () => void;
}

type Phase = 'taking' | 'grading' | 'result';

function formatClock(totalSeconds: number): string {
  const abs = Math.abs(totalSeconds);
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getRankInfo(score: number): {
  rank: string;
  tone: string;
  message: string;
} {
  if (score >= 90) {
    return {
      rank: 'S',
      tone: 'rank-s',
      message: '素晴らしい完成度です！本番でも満点近くを狙える実力が身についています。',
    };
  }
  if (score >= 80) {
    return {
      rank: 'A',
      tone: 'rank-a',
      message: '合格ライン突破です！落とした部分点のチェックポイントを見直せばさらに盤石になります。',
    };
  }
  if (score >= 65) {
    return {
      rank: 'B',
      tone: 'rank-b',
      message: '基礎力は十分です。解説の「着眼点」と「検算のコツ」を意識して次の回に挑戦しましょう！',
    };
  }
  if (score >= 50) {
    return {
      rank: 'C',
      tone: 'rank-c',
      message: '方針が立った問題と手が止まった問題を整理し、丁寧な解説を読み込んでから再挑戦しましょう。',
    };
  }
  return {
    rank: 'D',
    tone: 'rank-d',
    message: 'まずは解説のステップ1〜2を紙に書き写しながら理解し、ランダム模試でリベンジしましょう！',
  };
}

export const MockTestSessionPage: React.FC<MockTestSessionPageProps> = ({
  paper,
  onSaveAttempt,
  onNextRound,
  onRetryRandom,
  onExit,
}) => {
  const [phase, setPhase] = useState<Phase>('taking');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);

  // Student notes & review flags during exam
  const [memos, setMemos] = useState<Record<string, string>>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});

  // Grading state: map of `${questionId}::${rubricId}` -> boolean
  const [checkedRubric, setCheckedRubric] = useState<Record<string, boolean>>({});
  const [alreadySaved, setAlreadySaved] = useState(false);

  const timeLimitSeconds = paper.timeLimitMinutes * 60;
  const remainingSeconds = timeLimitSeconds - elapsedSeconds;
  const isOvertime = remainingSeconds < 0;

  useEffect(() => {
    if (phase !== 'taking' || timerPaused) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timerPaused]);

  const questionScores = useMemo<MockQuestionScoreRecord[]>(() => {
    return paper.questions.map((q) => {
      const earned = q.rubric.reduce((acc, r) => {
        const key = `${q.id}::${r.id}`;
        return acc + (checkedRubric[key] ? r.points : 0);
      }, 0);
      return {
        questionNumber: q.questionNumber,
        unitId: q.unitId,
        title: q.title,
        earned,
        max: q.points,
      };
    });
  }, [paper.questions, checkedRubric]);

  const totalScore = useMemo(
    () => questionScores.reduce((acc, s) => acc + s.earned, 0),
    [questionScores]
  );

  const toggleRubricItem = (qId: string, rId: string) => {
    const key = `${qId}::${rId}`;
    setCheckedRubric((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setQuestionAllRubric = (qId: string, rubricIds: string[], value: boolean) => {
    setCheckedRubric((prev) => {
      const next = { ...prev };
      for (const rId of rubricIds) {
        next[`${qId}::${rId}`] = value;
      }
      return next;
    });
  };

  const handleFinishTaking = () => {
    setPhase('grading');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmGrading = () => {
    if (!alreadySaved) {
      const attempt: MockTestAttempt = {
        attemptId: `mock-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        testId: paper.testId,
        scope: paper.scope,
        unitId: paper.unitId,
        subjectId: paper.subjectId,
        round: paper.round,
        title: paper.title,
        score: totalScore,
        totalPoints: paper.totalPoints,
        elapsedSeconds,
        completedAt: new Date().toISOString(),
        questionScores,
      };
      onSaveAttempt(attempt);
      setAlreadySaved(true);
    }
    setPhase('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ================= PHASE 1: TAKING EXAM ================= */
  if (phase === 'taking') {
    const q = paper.questions[currentIdx];
    const isFlagged = !!flags[q.id];

    return (
      <main className="main-container quiz-container">
        {/* Exam Top Bar */}
        <div className="mock-exam-topbar">
          <button type="button" className="btn-ghost-sm" onClick={onExit}>
            <ArrowLeft size={15} />
            中断して戻る
          </button>

          <div className={`mock-timer-pill ${isOvertime ? 'overtime' : remainingSeconds <= 180 ? 'warn' : ''}`}>
            <Clock size={15} />
            <span>
              {isOvertime ? `超過 +${formatClock(remainingSeconds)}` : `残り ${formatClock(remainingSeconds)}`}
            </span>
            <button
              type="button"
              className="mock-timer-toggle"
              onClick={() => setTimerPaused((p) => !p)}
              title={timerPaused ? 'タイマーを再開' : 'タイマーを一時停止'}
            >
              {timerPaused ? <Play size={13} /> : <Pause size={13} />}
            </button>
          </div>

          <button
            id="btn-finish-mock-exam"
            type="button"
            className="btn-primary btn-sm"
            onClick={handleFinishTaking}
          >
            <Check size={15} />
            試験終了・採点へ
          </button>
        </div>

        {/* Paper Header */}
        <div className="mock-paper-banner">
          <div>
            <h1 className="mock-paper-title">{paper.title}</h1>
            <p className="mock-paper-subtitle">{paper.subtitle}</p>
          </div>
          <div className="mock-nav-pills" role="tablist" aria-label="大問切替">
            {paper.questions.map((item, idx) => {
              const hasMemo = (memos[item.id] ?? '').trim().length > 0;
              const flagged = !!flags[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`mock-q-pill ${idx === currentIdx ? 'active' : ''} ${hasMemo ? 'has-memo' : ''} ${flagged ? 'flagged' : ''}`}
                  onClick={() => setCurrentIdx(idx)}
                >
                  大問 {item.questionNumber}
                  {flagged && <Flag size={11} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Problem Card */}
        <article className="question-card mock-problem-card">
          <div className="mock-q-header">
            <div className="mock-q-badges">
              <span className="mock-q-num-badge">大問 {q.questionNumber}</span>
              <span className="mock-points-badge">配点 {q.points}点</span>
              <span className={`mock-diff-badge diff-${q.difficulty}`}>{q.difficulty}</span>
              <span className={`subj-badge ${q.subjectId}`}>
                {getSubjectLabel(q.subjectId)} {q.unitLabel}
              </span>
            </div>
            <button
              type="button"
              className={`mock-flag-btn ${isFlagged ? 'active' : ''}`}
              onClick={() => setFlags((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
            >
              <Flag size={14} />
              {isFlagged ? '見直し中' : '見直しマーク'}
            </button>
          </div>

          <div className="problem-statement-box mock-statement-box">
            <MathText text={q.statement} />
            {q.supplementNote && (
              <div className="mock-supplement-note">
                <MathText text={q.supplementNote} />
              </div>
            )}
          </div>

          {/* Optional Scratchpad */}
          <div className="mock-memo-box">
            <label htmlFor={`memo-${q.id}`} className="mock-memo-label">
              自分の答え・メモ（紙に解いている場合は空欄のままでOKです）
            </label>
            <textarea
              id={`memo-${q.id}`}
              rows={3}
              className="mock-memo-textarea"
              placeholder="例：極大値 5 (x=-1), 極小値 -3 (x=1) ..."
              value={memos[q.id] ?? ''}
              onChange={(e) =>
                setMemos((prev) => ({ ...prev, [q.id]: e.target.value }))
              }
            />
          </div>

          {/* Footer Navigation */}
          <div className="mock-exam-footer">
            <button
              type="button"
              className="btn-secondary"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft size={15} />
              前の問題
            </button>

            {currentIdx < paper.questions.length - 1 ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setCurrentIdx((i) => Math.min(paper.questions.length - 1, i + 1))}
              >
                次の問題へ
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={handleFinishTaking}
              >
                <CheckCircle2 size={15} />
                試験を終了して自己採点へ進む
              </button>
            )}
          </div>
        </article>
      </main>
    );
  }

  /* ================= PHASE 2: SELF-GRADING & THOROUGH SOLUTIONS ================= */
  if (phase === 'grading') {
    return (
      <main className="main-container quiz-container">
        <div className="mock-grading-sticky-bar">
          <div>
            <div className="mock-grading-title">自己採点 ＆ 丁寧な解答解説</div>
            <div className="mock-grading-sub">
              解答時間 {formatClock(elapsedSeconds)} ／ 各大問の採点基準にチェックを入れてください
            </div>
          </div>
          <div className="mock-grading-score-action">
            <div className="mock-live-score">
              <span>現在</span>
              <strong>{totalScore}</strong>
              <span>/ {paper.totalPoints}点</span>
            </div>
            <button
              id="btn-confirm-grading"
              type="button"
              className="btn-primary"
              onClick={handleConfirmGrading}
            >
              <Award size={15} />
              {alreadySaved ? '結果画面に戻る' : '採点を確定する'}
            </button>
          </div>
        </div>

        <div className="mock-grading-list">
          {paper.questions.map((q, idx) => {
            const qScore = questionScores[idx]?.earned ?? 0;
            const memo = (memos[q.id] ?? '').trim();

            return (
              <section key={q.id} className="question-card mock-grade-card">
                <div className="mock-q-header">
                  <div className="mock-q-badges">
                    <span className="mock-q-num-badge">大問 {q.questionNumber}</span>
                    <span className="mock-q-theme-title">
                      <MathText text={q.title} as="span" />
                    </span>
                  </div>
                  <div className="mock-q-score-pill">
                    <strong>{qScore}</strong> / {q.points}点
                  </div>
                </div>

                {/* Problem Statement Recap */}
                <div className="mock-recap-statement">
                  <div className="mock-recap-label">問題</div>
                  <MathText text={q.statement} />
                  {q.supplementNote && (
                    <div className="mock-supplement-note">
                      <MathText text={q.supplementNote} />
                    </div>
                  )}
                </div>

                {memo && (
                  <div className="mock-student-memo-recap">
                    <strong>あなたのメモ：</strong>
                    <span>{memo}</span>
                  </div>
                )}

                {/* Final Answer Box */}
                <div className="mock-answer-box">
                  <div className="mock-answer-label">模範解答（最終答え）</div>
                  <div className="mock-answer-body">
                    <MathText text={q.finalAnswer} />
                  </div>
                </div>

                {/* Strategy / Core Insight */}
                <div className="mock-strategy-box">
                  <div className="mock-section-mini-title">
                    <Compass size={15} />
                    着眼点・解法の方針
                  </div>
                  <MathText text={q.strategy} />
                </div>

                {/* Detailed Step-by-step Solution */}
                <div className="mock-steps-section">
                  <div className="mock-section-mini-title">
                    <BookOpen size={15} />
                    詳しい解答・途中計算
                  </div>
                  <div className="mock-steps-list">
                    {q.solutionSteps.map((step, sIdx) => (
                      <div key={sIdx} className="mock-step-item">
                        <div className="mock-step-heading">
                          <MathText text={step.heading} as="span" />
                        </div>
                        <div className="mock-step-body">
                          <MathText text={step.body} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tips & Pitfalls */}
                {q.tipsAndPitfalls.length > 0 && (
                  <div className="mock-tips-box">
                    <div className="mock-section-mini-title">
                      <Lightbulb size={15} />
                      つまずきやすいポイント・検算のコツ
                    </div>
                    <ul className="mock-tips-list">
                      {q.tipsAndPitfalls.map((tip, tIdx) => (
                        <li key={tIdx}>
                          <MathText text={tip} as="span" />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Optional Interactive Visual */}
                {q.interactiveVisual && (
                  <div style={{ marginTop: '1rem' }}>
                    <InteractiveVisualPanel visual={q.interactiveVisual} />
                  </div>
                )}

                {/* Partial-Credit Rubric Checklist */}
                <div className="mock-rubric-box">
                  <div className="mock-rubric-header">
                    <div className="mock-section-mini-title" style={{ marginBottom: 0 }}>
                      <CheckCircle2 size={15} />
                      部分点・採点基準チェック（{qScore} / {q.points}点）
                    </div>
                    <div className="mock-rubric-quick-btns">
                      <button
                        type="button"
                        className="btn-ghost-sm"
                        onClick={() =>
                          setQuestionAllRubric(
                            q.id,
                            q.rubric.map((r) => r.id),
                            true
                          )
                        }
                      >
                        完答（満点）
                      </button>
                      <button
                        type="button"
                        className="btn-ghost-sm"
                        onClick={() =>
                          setQuestionAllRubric(
                            q.id,
                            q.rubric.map((r) => r.id),
                            false
                          )
                        }
                      >
                        リセット
                      </button>
                    </div>
                  </div>
                  <div className="mock-rubric-items">
                    {q.rubric.map((r) => {
                      const checked = !!checkedRubric[`${q.id}::${r.id}`];
                      return (
                        <label
                          key={r.id}
                          className={`mock-rubric-row ${checked ? 'checked' : ''}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRubricItem(q.id, r.id)}
                          />
                          <span className="mock-rubric-pts">+{r.points}点</span>
                          <span className="mock-rubric-desc">
                            <MathText text={r.description} as="span" />
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <div className="mock-grading-bottom-cta">
          <div className="mock-live-score">
            <span>合計スコア</span>
            <strong>{totalScore}</strong>
            <span>/ {paper.totalPoints}点</span>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={handleConfirmGrading}
          >
            <Award size={16} />
            {alreadySaved ? '結果レポートを見る' : '採点を確定して結果を見る'}
          </button>
        </div>
      </main>
    );
  }

  /* ================= PHASE 3: RESULT REPORT ================= */
  const rankInfo = getRankInfo(totalScore);

  return (
    <main className="main-container quiz-container">
      <section className="question-card mock-result-card">
        <div className="mock-result-hero">
          <div className={`mock-result-rank-circle ${rankInfo.tone}`}>
            <span className="mock-result-rank-label">RANK</span>
            <strong>{rankInfo.rank}</strong>
          </div>
          <div className="mock-result-score-block">
            <div className="mock-result-test-name">{paper.title}</div>
            <div className="mock-result-big-score">
              <strong>{totalScore}</strong>
              <span> / {paper.totalPoints} 点</span>
            </div>
            <div className="mock-result-meta">
              <span>
                <Clock size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
                解答時間：{formatClock(elapsedSeconds)}（目安 {paper.timeLimitMinutes}分）
              </span>
              {isOvertime && (
                <span className="mock-overtime-note">
                  <AlertTriangle size={13} style={{ verticalAlign: '-2px', marginRight: '3px' }} />
                  時間超過
                </span>
              )}
            </div>
          </div>
        </div>

        <p className="mock-result-message">{rankInfo.message}</p>

        {/* Per-question Breakdown */}
        <div className="mock-breakdown-table">
          {questionScores.map((qs) => {
            const pct = Math.round((qs.earned / qs.max) * 100);
            return (
              <div key={qs.questionNumber} className="mock-breakdown-row">
                <div className="mock-breakdown-left">
                  <span className="mock-q-num-badge">大問 {qs.questionNumber}</span>
                  <span className="mock-breakdown-title">
                    <MathText text={qs.title} as="span" />
                  </span>
                </div>
                <div className="mock-breakdown-right">
                  <div className="progress-track" style={{ width: '90px' }}>
                    <div
                      className="progress-fill"
                      style={{
                        width: `${pct}%`,
                        background:
                          pct === 100
                            ? 'var(--status-success)'
                            : pct >= 60
                              ? 'var(--brand-primary)'
                              : 'var(--status-warn)',
                      }}
                    />
                  </div>
                  <strong className="mock-breakdown-pts">
                    {qs.earned} / {qs.max}点
                  </strong>
                </div>
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="mock-result-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setPhase('grading');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <BookOpen size={15} />
            丁寧な解答解説を見直す
          </button>

          {onNextRound && (
            <button type="button" className="btn-primary" onClick={onNextRound}>
              <ArrowRight size={15} />
              次の回に挑戦する
            </button>
          )}

          <button type="button" className="btn-secondary" onClick={onRetryRandom}>
            <Dices size={15} />
            新しい数値で再挑戦（ランダム）
          </button>

          <button type="button" className="btn-ghost-sm" onClick={onExit}>
            <RotateCcw size={14} />
            模擬テスト一覧へ戻る
          </button>
        </div>
      </section>
    </main>
  );
};
