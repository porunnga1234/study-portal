import React, { useMemo, useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, Play, Search } from 'lucide-react';
import type { QuestionItem, SubjectId } from '../types/question';
import type { StudyMode, StudyStoreData } from '../types/progress';
import { MathText } from '../components/common/MathText';
import { InteractiveVisualPanel } from '../components/visuals/InteractiveVisualPanel';
import { getCategoryLabel, getSubjectLabel } from '../services/dataLoader';
import { isApproachMastered, needsReview } from '../services/progressStore';

interface ChartBookPageProps {
  questions: QuestionItem[];
  store: StudyStoreData;
  onStartSingleQuestion: (q: QuestionItem, mode: StudyMode) => void;
  onToggleBookmark: (questionId: string) => void;
}

export const ChartBookPage: React.FC<ChartBookPageProps> = ({
  questions,
  store,
  onStartSingleQuestion,
  onToggleBookmark,
}) => {
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [specialFilter, setSpecialFilter] = useState<'all' | 'bookmarked' | 'review' | 'alt'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return questions.filter((q) => {
      if (subjectFilter !== 'all' && q.subjectId !== subjectFilter) return false;
      const prog = store.progressByQuestion[q.id];
      if (specialFilter === 'bookmarked' && !prog?.bookmarked) return false;
      if (specialFilter === 'review' && !needsReview(prog)) return false;
      if (specialFilter === 'alt' && q.alternativeApproaches.length === 0) return false;

      if (!qLower) return true;
      const haystack = [
        `例題${q.exampleNumber}`,
        String(q.exampleNumber),
        q.title,
        q.approachCore.chartSummary,
        q.approachCore.originalChart ?? '',
        ...q.approachCore.triggerSignals,
        ...q.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(qLower);
    });
  }, [questions, query, subjectFilter, specialFilter, store.progressByQuestion]);

  return (
    <main className="main-container">
      <div style={{ marginBottom: '1rem' }}>
        <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.3rem', fontWeight: 800 }}>
          CHARTマスター図鑑
        </h1>
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
          問題文の「着眼点シグナル」と「最初の一手（CHART定石）」を横断検索・総復習できます。
        </p>
      </div>

      <div className="search-toolbar">
        <div className="search-input-wrap">
          <Search size={17} className="search-icon" />
          <input
            id="chartbook-search-input"
            type="search"
            className="search-input"
            placeholder="キーワード・例題番号・定石で検索（例：極値, 共面, 正規近似, 69）"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem' }}>
          <div className="subject-tabs">
            {(['all', 'math2', 'mathB', 'mathC'] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`subject-tab ${subjectFilter === s ? 'active' : ''}`}
                onClick={() => setSubjectFilter(s)}
              >
                {s === 'all' ? '全科目' : getSubjectLabel(s)}
              </button>
            ))}
          </div>

          <div className="subject-tabs">
            {(
              [
                { id: 'all', label: 'すべて' },
                { id: 'review', label: '要復習' },
                { id: 'alt', label: '別解あり' },
                { id: 'bookmarked', label: 'ブックマーク' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`subject-tab ${specialFilter === f.id ? 'active' : ''}`}
                onClick={() => setSpecialFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 0.65rem' }}>
        該当：{filtered.length} 件
      </p>

      <div className="chartbook-list">
        {filtered.map((q) => {
          const prog = store.progressByQuestion[q.id];
          const isExpanded = expandedId === q.id;
          const mastered = isApproachMastered(prog);

          return (
            <article key={q.id} className="chartbook-card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  marginBottom: '0.5rem',
                }}
              >
                <div className="problem-badges">
                  <span className={`subj-badge ${q.subjectId ?? 'math2'}`}>
                    {getSubjectLabel(q.subjectId)}
                  </span>
                  <span className={`cat-badge ${q.category}`}>
                    {getCategoryLabel(q.category)} {q.exampleNumber}
                  </span>
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{q.title}</span>
                  {q.alternativeApproaches.length > 0 && (
                    <span className="alt-badge">別解 {q.alternativeApproaches.length}</span>
                  )}
                  {mastered && (
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: 'var(--status-success)',
                      }}
                    >
                      ✓ 習得済
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => onToggleBookmark(q.id)}
                  aria-label="ブックマーク切替"
                  style={{
                    color: prog?.bookmarked ? 'var(--status-warn)' : undefined,
                  }}
                >
                  <Bookmark size={16} fill={prog?.bookmarked ? 'currentColor' : 'none'} />
                </button>
              </div>

              <div className="signal-chips-wrap" style={{ marginBottom: '0.5rem' }}>
                {q.approachCore.triggerSignals.map((sig, idx) => (
                  <span key={idx} className="signal-chip">
                    着眼点: {sig}
                  </span>
                ))}
              </div>

              <div
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  background: 'var(--bg-chart-box)',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  marginBottom: '0.65rem',
                }}
              >
                <MathText text={`🧭 ${q.approachCore.chartSummary}`} />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setExpandedId(isExpanded ? null : q.id)}
                >
                  {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  {isExpanded
                    ? '問題・指針を閉じる'
                    : q.interactiveVisual
                      ? '問題文・指針・動かせる図を見る'
                      : '問題文・指針・別解を見る'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onStartSingleQuestion(q, 'approach')}
                >
                  <Play size={14} />
                  4択で演習
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onStartSingleQuestion(q, 'practice')}
                >
                  <Play size={14} />
                  実践記述で解く
                </button>
              </div>

              {isExpanded && (
                <div
                  style={{
                    marginTop: '0.85rem',
                    paddingTop: '0.85rem',
                    borderTop: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.7rem',
                    fontSize: '0.88rem',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      【問題文】（書籍 p.{q.sourcePages.bookPages.join('–')}）
                    </strong>
                    <MathText text={q.problemStatement} />
                  </div>
                  <div>
                    <strong style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      【指針の詳細】
                    </strong>
                    <MathText text={q.approachCore.pointerDetail} />
                  </div>
                  {q.interactiveVisual && (
                    <InteractiveVisualPanel visual={q.interactiveVisual} />
                  )}
                  {q.alternativeApproaches.map((alt) => (
                    <div
                      key={alt.id}
                      style={{
                        padding: '0.7rem 0.85rem',
                        borderRadius: '8px',
                        background: 'var(--bg-elevated)',
                      }}
                    >
                      <strong>💡 別解：{alt.title}</strong>
                      <MathText text={alt.firstStep} />
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
};
