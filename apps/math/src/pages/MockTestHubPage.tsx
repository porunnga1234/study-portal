import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Dices,
  History,
  Layers,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { CatalogManifest, SubjectId, UnitCatalogEntry } from '../types/question';
import type { StudyStoreData } from '../types/progress';
import type { MockTestAttempt, MockTestRound } from '../types/mockTest';
import { getSubjectLabel } from '../services/dataLoader';
import { getRoundLabel, hasUnitMockGenerator } from '../services/mockTest/mockTestEngine';

interface MockTestHubPageProps {
  catalog: CatalogManifest;
  store: StudyStoreData;
  onStartUnitMock: (unit: UnitCatalogEntry, round: MockTestRound) => void;
  onStartComprehensiveMock: (subjectId: SubjectId | 'all') => void;
}

function getScoreRank(score: number): { label: string; tone: string } {
  if (score >= 90) return { label: 'S', tone: 'rank-s' };
  if (score >= 80) return { label: 'A', tone: 'rank-a' };
  if (score >= 65) return { label: 'B', tone: 'rank-b' };
  if (score >= 50) return { label: 'C', tone: 'rank-c' };
  return { label: 'D', tone: 'rank-d' };
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}分${String(s).padStart(2, '0')}秒`;
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return iso.slice(0, 10);
  }
}

export const MockTestHubPage: React.FC<MockTestHubPageProps> = ({
  catalog,
  store,
  onStartUnitMock,
  onStartComprehensiveMock,
}) => {
  const [subjectTab, setSubjectTab] = useState<'all' | SubjectId>('all');
  const history = store.mockTestHistory ?? [];

  const stats = useMemo(() => {
    const totalAttempts = history.length;
    const avgScore =
      totalAttempts > 0
        ? Math.round(history.reduce((acc, a) => acc + a.score, 0) / totalAttempts)
        : null;
    const passCount = history.filter((a) => a.score >= 80).length;
    const coveredUnits = new Set(
      history.filter((a) => a.scope === 'unit' && a.unitId).map((a) => a.unitId!)
    ).size;

    // Best score by unitId and by (unitId + round)
    const bestByUnit: Record<string, number> = {};
    const attemptsByUnit: Record<string, number> = {};
    const bestByUnitRound: Record<string, number> = {};

    for (const item of history) {
      if (item.scope === 'unit' && item.unitId) {
        attemptsByUnit[item.unitId] = (attemptsByUnit[item.unitId] ?? 0) + 1;
        bestByUnit[item.unitId] = Math.max(bestByUnit[item.unitId] ?? -1, item.score);
        if (item.round !== 'random') {
          const key = `${item.unitId}::${item.round}`;
          bestByUnitRound[key] = Math.max(bestByUnitRound[key] ?? -1, item.score);
        }
      }
    }

    return {
      totalAttempts,
      avgScore,
      passCount,
      coveredUnits,
      bestByUnit,
      attemptsByUnit,
      bestByUnitRound,
    };
  }, [history]);

  const visibleUnits = useMemo(() => {
    const list = catalog.units.filter((u) => hasUnitMockGenerator(u.unitId));
    if (subjectTab === 'all') return list;
    return list.filter((u) => u.subjectId === subjectTab);
  }, [catalog.units, subjectTab]);

  return (
    <main className="main-container">
      {/* Hero */}
      <section className="home-hero mock-hero">
        <div className="hero-top-row">
          <div className="hero-heading">
            <div className="mock-hero-badge">
              <Sparkles size={14} />
              オリジナル出題・部分点採点・丁寧な解答解説付き
            </div>
            <h1>オリジナル模擬テスト</h1>
            <p>
              問題集（青チャート）とは独立したオリジナル記述問題で、制限時間内に実戦力を試せます。
              各単元とも「第1回〜第3回」＋「ランダム新規作成」で何度でも挑戦できます。
            </p>
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="metrics-strip" aria-label="模擬テスト成績サマリー">
        <div className="metric-card">
          <div className="metric-label">累計受験回数</div>
          <div className="metric-value">{stats.totalAttempts} 回</div>
          <div className="metric-sub">単元別・総合模試の合計</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">平均スコア</div>
          <div className="metric-value">
            {stats.avgScore !== null ? `${stats.avgScore} 点` : '—'}
          </div>
          <div className="metric-sub">100点満点（部分点採点）</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">合格ライン突破</div>
          <div className="metric-value">{stats.passCount} 回</div>
          <div className="metric-sub">80点以上（ランクA・S）</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">受験済み単元</div>
          <div className="metric-value">
            {stats.coveredUnits}{' '}
            <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              / {catalog.units.length}
            </span>
          </div>
          <div className="metric-sub">全15節すべてオリジナル対応</div>
        </div>
      </section>

      {/* Comprehensive Subject Mock Tests */}
      <div className="section-heading-row">
        <h2>
          <Layers size={17} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
          科目別・総合模擬テスト（ランダム出題）
        </h2>
      </div>
      <section className="quick-decks-row">
        <button
          id="mock-comp-math2"
          type="button"
          className="deck-btn"
          onClick={() => onStartComprehensiveMock('math2')}
        >
          <div>
            <div className="deck-btn-title">
              <span className="subj-dot math2" />
              数学II 総合模試
            </div>
            <div className="deck-btn-meta">微分法・積分法から5題（40分）</div>
          </div>
          <span className="deck-count-pill">100点</span>
        </button>

        <button
          id="mock-comp-mathB"
          type="button"
          className="deck-btn"
          onClick={() => onStartComprehensiveMock('mathB')}
        >
          <div>
            <div className="deck-btn-title">
              <span className="subj-dot mathB" />
              数学B 総合模試
            </div>
            <div className="deck-btn-meta">統計的な推測から4題（32分）</div>
          </div>
          <span className="deck-count-pill">100点</span>
        </button>

        <button
          id="mock-comp-mathC"
          type="button"
          className="deck-btn"
          onClick={() => onStartComprehensiveMock('mathC')}
        >
          <div>
            <div className="deck-btn-title">
              <span className="subj-dot mathC" />
              数学C 総合模試
            </div>
            <div className="deck-btn-meta">ベクトル・空間図形から4題（32分）</div>
          </div>
          <span className="deck-count-pill">100点</span>
        </button>

        <button
          id="mock-comp-all"
          type="button"
          className="deck-btn"
          onClick={() => onStartComprehensiveMock('all')}
        >
          <div>
            <div className="deck-btn-title">
              <Trophy size={16} style={{ color: 'var(--status-warn)' }} />
              全科目ミックス模試
            </div>
            <div className="deck-btn-meta">数II・B・C全範囲から5題（40分）</div>
          </div>
          <span className="deck-count-pill">100点</span>
        </button>
      </section>

      {/* Unit Mock Tests */}
      <div className="filter-tabs-row">
        <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700 }}>
          <ClipboardCheck size={17} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
          単元別模擬テスト（各単元 複数回対応）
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
          const best = stats.bestByUnit[unit.unitId];
          const attempts = stats.attemptsByUnit[unit.unitId] ?? 0;

          return (
            <article key={unit.unitId} className="unit-card available mock-unit-card">
              <div>
                <div className="unit-top-meta">
                  <span className={`subj-badge ${unit.subjectId}`}>
                    {getSubjectLabel(unit.subjectId)} 第{unit.chapterNumber}章
                  </span>
                  {best !== undefined ? (
                    <span className="mock-best-pill">
                      <Award size={13} />
                      最高 {best}点（{attempts}回）
                    </span>
                  ) : (
                    <span className="unit-range-label">未受験</span>
                  )}
                </div>
                <div className="unit-chapter">{unit.chapterTitle}</div>
                <h3 className="unit-title">
                  {unit.sectionNumber}. {unit.sectionTitle}
                </h3>
              </div>

              <div className="mock-rounds-grid">
                {([1, 2, 3] as const).map((r) => {
                  const rBest = stats.bestByUnitRound[`${unit.unitId}::${r}`];
                  return (
                    <button
                      key={r}
                      type="button"
                      className={`mock-round-btn ${rBest !== undefined && rBest >= 80 ? 'passed' : ''}`}
                      onClick={() => onStartUnitMock(unit, r)}
                    >
                      <span className="mock-round-name">
                        {rBest !== undefined && rBest >= 80 && <CheckCircle2 size={13} />}
                        第{r}回
                      </span>
                      <span className="mock-round-score">
                        {rBest !== undefined ? `${rBest}点` : '挑戦'}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  className="mock-round-btn random"
                  onClick={() => onStartUnitMock(unit, 'random')}
                  title="毎回ちがう数値・組み合わせで新しい模擬テストを作成"
                >
                  <span className="mock-round-name">
                    <Dices size={13} />
                    ランダム
                  </span>
                  <span className="mock-round-score">新規作成</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Recent History */}
      {history.length > 0 && (
        <section className="mock-history-section">
          <div className="section-heading-row">
            <h2>
              <History size={17} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
              最近の模擬テスト履歴（直近10件）
            </h2>
          </div>
          <div className="mock-history-list">
            {history.slice(0, 10).map((item: MockTestAttempt) => {
              const rank = getScoreRank(item.score);
              return (
                <div key={item.attemptId} className="mock-history-row">
                  <div className="mock-history-main">
                    <span className={`mock-rank-badge ${rank.tone}`}>{rank.label}</span>
                    <div>
                      <div className="mock-history-title">{item.title}</div>
                      <div className="mock-history-meta">
                        <span>{formatDate(item.completedAt)}</span>
                        <span>・</span>
                        <span>{getRoundLabel(item.round)}</span>
                        <span>・</span>
                        <span>
                          <Clock size={12} style={{ verticalAlign: '-2px', marginRight: '3px' }} />
                          {formatTime(item.elapsedSeconds)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mock-history-score">
                    <strong>{item.score}</strong>
                    <span> / {item.totalPoints}点</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
};
