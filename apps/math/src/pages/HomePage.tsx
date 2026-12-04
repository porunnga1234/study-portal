import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Flame,
  GitBranch,
  List,
  PenTool,
  Play,
  Shuffle,
  Star,
  X,
  Zap,
} from 'lucide-react';
import type {
  CatalogManifest,
  QuestionItem,
  SubjectId,
  UnitCatalogEntry,
  UnitDataset,
} from '../types/question';
import type { StudyMode, StudyStoreData } from '../types/progress';
import {
  getCategoryLabel,
  getSubjectLabel,
  shuffleArray,
} from '../services/dataLoader';
import {
  calculateStreakDays,
  isApproachMastered,
  isPracticeCompleted,
  needsReview,
} from '../services/progressStore';

interface HomePageProps {
  catalog: CatalogManifest;
  unitDatasets: Record<string, UnitDataset>;
  allQuestions: QuestionItem[];
  store: StudyStoreData;
  selectedMode: StudyMode;
  onChangeMode: (mode: StudyMode) => void;
  onStartSession: (questions: QuestionItem[], mode: StudyMode, title: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  catalog,
  unitDatasets,
  allQuestions,
  store,
  selectedMode,
  onChangeMode,
  onStartSession,
}) => {
  const [subjectTab, setSubjectTab] = useState<'all' | SubjectId>('all');
  const [previewUnit, setPreviewUnit] = useState<UnitCatalogEntry | null>(null);

  const stats = useMemo(() => {
    const totalAvailable = allQuestions.length;
    const approachMastered = allQuestions.filter((q) =>
      isApproachMastered(store.progressByQuestion[q.id])
    ).length;
    const practiceDone = allQuestions.filter((q) =>
      isPracticeCompleted(store.progressByQuestion[q.id])
    ).length;
    const reviewList = allQuestions.filter((q) =>
      needsReview(store.progressByQuestion[q.id])
    );
    const bookmarkedList = allQuestions.filter(
      (q) => store.progressByQuestion[q.id]?.bookmarked
    );
    const altList = allQuestions.filter((q) => q.alternativeApproaches.length > 0);
    const advancedList = allQuestions.filter((q) => q.category !== 'basic');
    const streak = calculateStreakDays(store.studyDays);

    return {
      totalAvailable,
      approachMastered,
      practiceDone,
      reviewList,
      bookmarkedList,
      altList,
      advancedList,
      streak,
    };
  }, [allQuestions, store.progressByQuestion, store.studyDays]);

  const visibleUnits = useMemo(() => {
    if (subjectTab === 'all') return catalog.units;
    return catalog.units.filter((u) => u.subjectId === subjectTab);
  }, [catalog.units, subjectTab]);

  const previewQuestions = previewUnit
    ? unitDatasets[previewUnit.unitId]?.questions ?? []
    : [];

  return (
    <main className="main-container">
      {/* Mode Selector Hero */}
      <section className="home-hero">
        <div className="hero-top-row">
          <div className="hero-heading">
            <h1>解法の方針を即断し、記述答案まで極める</h1>
            <p>
              スキマ時間の「最初の一手4択」と、机での「段階ヒント付き実践記述演習」を自在に切り替えられます。
            </p>
          </div>
        </div>

        <div className="mode-switch-wrap" role="tablist" aria-label="演習モード選択">
          <button
            id="mode-btn-approach"
            type="button"
            role="tab"
            aria-selected={selectedMode === 'approach'}
            className={`mode-switch-btn ${selectedMode === 'approach' ? 'active' : ''}`}
            onClick={() => onChangeMode('approach')}
          >
            <Zap size={17} />
            アプローチ特化（4択）
          </button>
          <button
            id="mode-btn-practice"
            type="button"
            role="tab"
            aria-selected={selectedMode === 'practice'}
            className={`mode-switch-btn ${selectedMode === 'practice' ? 'active' : ''}`}
            onClick={() => onChangeMode('practice')}
          >
            <PenTool size={17} />
            実践記述演習（自力解答）
          </button>
        </div>

        <div className="mode-desc-bar">
          <span>
            {selectedMode === 'approach'
              ? '⚡ ペン不要・1問30秒：問題文のシグナルから「最初の一手」を4択で選び、なぜハズレ方針で詰まるかを学びます。'
              : '✍️ 本番形式：選択肢を隠して自力で解き、2段階ヒント・完全記述解答・減点防止チェックで完答力を鍛えます。'}
          </span>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="metrics-strip" aria-label="学習進捗サマリー">
        <div className="metric-card">
          <div className="metric-label">アプローチ習得</div>
          <div className="metric-value">
            {stats.approachMastered}{' '}
            <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              / {stats.totalAvailable}
            </span>
          </div>
          <div className="metric-sub">
            習得率 {Math.round((stats.approachMastered / (stats.totalAvailable || 1)) * 100)}%
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">実践完答クリア</div>
          <div className="metric-value">
            {stats.practiceDone}{' '}
            <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              / {stats.totalAvailable}
            </span>
          </div>
          <div className="metric-sub">自力記述での完答数</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">要復習キュー</div>
          <div className="metric-value">{stats.reviewList.length} 問</div>
          <div className="metric-sub">迷った・計算ミス・未定着</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">連続学習日数</div>
          <div className="metric-value">{stats.streak} 日</div>
          <div className="metric-sub">完了セッション {store.totalSessionsCompleted} 回</div>
        </div>
      </section>

      {/* Smart Quick Decks */}
      <div className="section-heading-row">
        <h2>クイック演習デッキ</h2>
      </div>
      <section className="quick-decks-row">
        <button
          id="deck-weak-review"
          type="button"
          className="deck-btn"
          disabled={stats.reviewList.length === 0}
          onClick={() =>
            onStartSession(
              shuffleArray(stats.reviewList).slice(0, 10),
              selectedMode,
              '要復習・弱点克服デッキ'
            )
          }
        >
          <div>
            <div className="deck-btn-title">
              <Flame size={16} style={{ color: 'var(--status-danger)' }} />
              要復習・ミス優先
            </div>
            <div className="deck-btn-meta">△・×評価の問題を集中攻略</div>
          </div>
          <span className="deck-count-pill">{stats.reviewList.length}問</span>
        </button>

        <button
          id="deck-random-10"
          type="button"
          className="deck-btn"
          onClick={() =>
            onStartSession(
              shuffleArray(allQuestions).slice(0, 10),
              selectedMode,
              '全範囲ランダム10問'
            )
          }
        >
          <div>
            <div className="deck-btn-title">
              <Shuffle size={16} style={{ color: 'var(--brand-primary)' }} />
              全範囲ランダム10問
            </div>
            <div className="deck-btn-meta">単元シャッフルで初見判断力を試す</div>
          </div>
          <span className="deck-count-pill">10問</span>
        </button>

        <button
          id="deck-alt-master"
          type="button"
          className="deck-btn"
          disabled={stats.altList.length === 0}
          onClick={() =>
            onStartSession(
              stats.altList,
              selectedMode,
              '別解マスター特訓デッキ'
            )
          }
        >
          <div>
            <div className="deck-btn-title">
              <GitBranch size={16} style={{ color: 'var(--status-alt)' }} />
              別解あり問題特訓
            </div>
            <div className="deck-btn-meta">複数アプローチの使い分けを学ぶ</div>
          </div>
          <span className="deck-count-pill">{stats.altList.length}問</span>
        </button>

        <button
          id="deck-important-only"
          type="button"
          className="deck-btn"
          disabled={stats.advancedList.length === 0}
          onClick={() =>
            onStartSession(
              stats.advancedList,
              selectedMode,
              '重要・演習例題チャレンジ'
            )
          }
        >
          <div>
            <div className="deck-btn-title">
              <Star size={16} style={{ color: 'var(--status-warn)' }} />
              重要・演習例題のみ
            </div>
            <div className="deck-btn-meta">入試頻出の難所をピンポイント演習</div>
          </div>
          <span className="deck-count-pill">{stats.advancedList.length}問</span>
        </button>

        {stats.bookmarkedList.length > 0 && (
          <button
            id="deck-bookmarked"
            type="button"
            className="deck-btn"
            onClick={() =>
              onStartSession(
                stats.bookmarkedList,
                selectedMode,
                'ブックマーク問題デッキ'
              )
            }
          >
            <div>
              <div className="deck-btn-title">
                <Bookmark size={16} style={{ color: 'var(--status-warn)' }} />
                ブックマーク問題
              </div>
              <div className="deck-btn-meta">保存したお気に入り例題</div>
            </div>
            <span className="deck-count-pill">{stats.bookmarkedList.length}問</span>
          </button>
        )}
      </section>

      {/* Units Catalog Section */}
      <div className="filter-tabs-row">
        <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700 }}>
          単元（節）から選ぶ
        </h2>
        <div className="subject-tabs" role="tablist" aria-label="科目フィルタ">
          {(
            [
              { id: 'all', label: 'すべて (15節)' },
              { id: 'math2', label: '数学II' },
              { id: 'mathB', label: '数学B' },
              { id: 'mathC', label: '数学C' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`subject-tab ${subjectTab === tab.id ? 'active' : ''}`}
              onClick={() => setSubjectTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <section className="units-grid">
        {visibleUnits.map((unit) => {
          const ds = unitDatasets[unit.unitId];
          const qs = ds?.questions ?? [];
          const count = qs.length || unit.plannedQuestionCount;
          const appCount = qs.filter((q) =>
            isApproachMastered(store.progressByQuestion[q.id])
          ).length;
          const pracCount = qs.filter((q) =>
            isPracticeCompleted(store.progressByQuestion[q.id])
          ).length;

          return (
            <article
              key={unit.unitId}
              className={`unit-card ${unit.available ? 'available' : 'upcoming'}`}
            >
              <div>
                <div className="unit-top-meta">
                  <span className={`subj-badge ${unit.subjectId}`}>
                    {getSubjectLabel(unit.subjectId)} 第{unit.chapterNumber}章
                  </span>
                  <span className="unit-range-label">例題 {unit.exampleRange}</span>
                </div>
                <div className="unit-chapter">{unit.chapterTitle}</div>
                <h3 className="unit-title">
                  {unit.sectionNumber}. {unit.sectionTitle}
                </h3>
              </div>

              {unit.available ? (
                <>
                  <div className="unit-progress-group">
                    <div>
                      <div className="progress-row-label">
                        <span>方針アプローチ習得</span>
                        <strong>
                          {appCount} / {count}
                        </strong>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${Math.round((appCount / count) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="progress-row-label">
                        <span>実践記述完答</span>
                        <strong>
                          {pracCount} / {count}
                        </strong>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill practice"
                          style={{ width: `${Math.round((pracCount / count) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="unit-actions-row">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() =>
                        onStartSession(
                          qs,
                          selectedMode,
                          `${getSubjectLabel(unit.subjectId)} ${unit.sectionNumber}. ${unit.sectionTitle}`
                        )
                      }
                    >
                      <Play size={15} />
                      {selectedMode === 'approach' ? '4択演習を開始' : '実践演習を開始'}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setPreviewUnit(unit)}
                      title="問題リストから1問ずつ選ぶ"
                    >
                      <List size={15} />
                      一覧
                    </button>
                  </div>
                </>
              ) : (
                <div
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--text-muted)',
                    padding: '0.55rem 0.7rem',
                    borderRadius: '8px',
                    background: 'var(--bg-subtle)',
                  }}
                >
                  順次収録予定（計 {unit.plannedQuestionCount} 題 ・ JSON追加で自動有効化）
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Unit Question Picker Modal */}
      {previewUnit && (
        <div className="modal-backdrop" onClick={() => setPreviewUnit(null)}>
          <div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>
                {previewUnit.sectionNumber}. {previewUnit.sectionTitle}（全{' '}
                {previewQuestions.length} 題）
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setPreviewUnit(null)}
                aria-label="閉じる"
              >
                <X size={17} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {previewQuestions.map((q, index) => {
                const prog = store.progressByQuestion[q.id];
                const appOk = isApproachMastered(prog);
                const pracOk = isPracticeCompleted(prog);

                return (
                  <div
                    key={q.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.65rem',
                      padding: '0.7rem 0.85rem',
                      borderRadius: '10px',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-page)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="problem-badges" style={{ marginBottom: '0.2rem' }}>
                        <span className={`cat-badge ${q.category}`}>
                          {getCategoryLabel(q.category)} {q.exampleNumber}
                        </span>
                        {q.alternativeApproaches.length > 0 && (
                          <span className="alt-badge">別解あり</span>
                        )}
                        {appOk && (
                          <span style={{ fontSize: '0.72rem', color: 'var(--brand-primary)', fontWeight: 700 }}>
                            方針◎
                          </span>
                        )}
                        {pracOk && (
                          <span style={{ fontSize: '0.72rem', color: 'var(--status-success)', fontWeight: 700 }}>
                            完答◎
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>{q.title}</div>
                    </div>

                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ flexShrink: 0 }}
                      onClick={() => {
                        const rotated = [
                          ...previewQuestions.slice(index),
                          ...previewQuestions.slice(0, index),
                        ];
                        setPreviewUnit(null);
                        onStartSession(
                          rotated,
                          selectedMode,
                          `例題 ${q.exampleNumber} からの単元演習`
                        );
                      }}
                    >
                      ここから解く
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
