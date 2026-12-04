import React from 'react';
import { ArrowLeft, CheckCircle2, RefreshCw, Sparkles } from 'lucide-react';
import type { QuestionItem } from '../types/question';
import type { SessionRecordItem, StudyMode } from '../types/progress';
import { MathText } from '../components/common/MathText';
import { getCategoryLabel, getSubjectLabel } from '../services/dataLoader';

interface SessionSummaryPageProps {
  mode: StudyMode;
  records: SessionRecordItem[];
  questionsMap: Record<string, QuestionItem>;
  onRetryWeakQuestions: (weakQuestions: QuestionItem[]) => void;
  onBackHome: () => void;
}

export const SessionSummaryPage: React.FC<SessionSummaryPageProps> = ({
  mode,
  records,
  questionsMap,
  onRetryWeakQuestions,
  onBackHome,
}) => {
  const total = records.length;
  const totalSeconds = records.reduce((acc, r) => acc + r.elapsedSeconds, 0);

  const confidentCount = records.filter(
    (r) =>
      r.approachEval === 'mastered' ||
      r.approachEval === 'mastered_alt' ||
      r.practiceEval === 'completed' ||
      r.practiceEval === 'completed_alt'
  ).length;

  const altCount = records.filter((r) => r.usedAlt).length;

  const weakQuestions = records
    .filter(
      (r) =>
        r.approachEval === 'review_needed' ||
        r.approachEval === 'struggled' ||
        r.practiceEval === 'calc_mistake' ||
        r.practiceEval === 'stuck' ||
        r.isChoiceCorrect === false
    )
    .map((r) => questionsMap[r.questionId])
    .filter((q): q is QuestionItem => Boolean(q));

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}分${s}秒` : `${s}秒`;
  };

  return (
    <main className="quiz-container">
      <section className="problem-card" style={{ textAlign: 'center', padding: '1.6rem 1.3rem' }}>
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            background: 'var(--bg-success-soft)',
            color: 'var(--status-success)',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 0.75rem',
          }}
        >
          <CheckCircle2 size={26} />
        </div>
        <h1 style={{ margin: '0 0 0.3rem', fontSize: '1.35rem', fontWeight: 800 }}>
          演習セッション完了！
        </h1>
        <p style={{ margin: '0 0 1.2rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          {mode === 'approach' ? 'アプローチ特化（4択）モード' : '実践記述演習モード'} ・ 全{' '}
          {total} 問（所要時間 {formatTime(totalSeconds)}）
        </p>

        <div className="metrics-strip" style={{ textAlign: 'left', marginBottom: '1.2rem' }}>
          <div className="metric-card">
            <div className="metric-label">習得・完答評価</div>
            <div className="metric-value">
              {confidentCount} / {total}
            </div>
          </div>
          {mode === 'approach' && (
            <div className="metric-card">
              <div className="metric-label">4択 初見正解</div>
              <div className="metric-value">
                {records.filter((r) => r.isChoiceCorrect).length} / {total}
              </div>
            </div>
          )}
          <div className="metric-card">
            <div className="metric-label">別解ルート活用</div>
            <div className="metric-value">{altCount} 問</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">要復習ピックアップ</div>
            <div className="metric-value">{weakQuestions.length} 問</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.6rem' }}>
          {weakQuestions.length > 0 && (
            <button
              id="btn-retry-weak"
              type="button"
              className="btn-primary"
              style={{ maxWidth: '280px' }}
              onClick={() => onRetryWeakQuestions(weakQuestions)}
            >
              <RefreshCw size={16} />
              迷った・ミスした {weakQuestions.length} 問を解き直す
            </button>
          )}
          <button
            id="btn-summary-home"
            type="button"
            className="btn-secondary"
            onClick={onBackHome}
          >
            <ArrowLeft size={16} />
            ホームへ戻る
          </button>
        </div>
      </section>

      <div className="section-heading-row">
        <h2>
          <Sparkles size={16} style={{ verticalAlign: '-2px', marginRight: '0.35rem' }} />
          今回確認した定石（CHART）の振り返り
        </h2>
      </div>

      <div className="chartbook-list">
        {records.map((rec, idx) => {
          const q = questionsMap[rec.questionId];
          if (!q) return null;
          const isWeak = weakQuestions.some((wq) => wq.id === q.id);

          return (
            <div key={`${rec.questionId}-${idx}`} className="chartbook-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '0.45rem',
                }}
              >
                <div className="problem-badges">
                  <span className={`subj-badge ${q.subjectId ?? 'math2'}`}>
                    {getSubjectLabel(q.subjectId)}
                  </span>
                  <span className={`cat-badge ${q.category}`}>
                    {getCategoryLabel(q.category)} {q.exampleNumber}
                  </span>
                  <strong style={{ fontSize: '0.88rem' }}>{q.title}</strong>
                </div>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: isWeak ? 'var(--status-warn)' : 'var(--status-success)',
                  }}
                >
                  {rec.usedAlt ? '★ 別解習得' : isWeak ? '△ 要復習' : '◎ 習得'}
                </span>
              </div>
              <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                <MathText text={`🧭 ${q.approachCore.chartSummary}`} />
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
};
