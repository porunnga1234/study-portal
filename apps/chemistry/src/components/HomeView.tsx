import React from 'react';
import {
  Swords,
  BookOpen,
  FlaskConical,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { ALL_QUESTIONS, MEMORIZE_DATA, UNIT_META } from '../data/dataLoader';
import type { AppTab, MasteryStatus, UnitId } from '../types/chemistry';

interface HomeViewProps {
  masteryMap: Record<string, MasteryStatus>;
  solvedMap: Record<string, boolean>;
  wrongIds: string[];
  onNavigate: (tab: AppTab) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  masteryMap,
  solvedMap,
  wrongIds,
  onNavigate,
}) => {
  const totalMemItems = MEMORIZE_DATA.sheets.reduce(
    (acc, s) => acc + s.items.length,
    0
  );
  const masteredCount = Object.values(masteryMap).filter(
    (v) => v === 'mastered'
  ).length;
  const shakyCount = Object.values(masteryMap).filter(
    (v) => v === 'shaky'
  ).length;
  const totalSolved = Object.keys(solvedMap).length;
  const totalCorrect = Object.values(solvedMap).filter(Boolean).length;

  const units: UnitId[] = ['battery', 'electrolysis', 'rate'];

  return (
    <div className="home-view">
      {/* Lab Notebook Hero */}
      <section className="lab-card home-hero">
        <div className="home-hero-text">
          <div className="lab-stamp mono">LAB NOTEBOOK · CHEM ARENA</div>
          <h1 className="home-title">
            実験ノートの手触りで、暗記から対戦まで一気通貫。
          </h1>
          <p className="home-subtitle">
            電池・電気分解・化学反応の速さ（問題集・基本トレ・授業プリント）を網羅。赤シート暗記から全選択肢解説つき演習、リアルタイム対戦＆ロビーチャットまで。
          </p>
          <div className="home-cta-row">
            <button
              type="button"
              className="btn-primary"
              onClick={() => onNavigate('battle')}
            >
              <Swords size={17} />
              <span>オンライン対戦・ロビーへ</span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onNavigate('memorize')}
            >
              <BookOpen size={17} />
              <span>赤シート暗記を始める</span>
            </button>
            <button
              type="button"
              className="btn-ghost-sm"
              onClick={() => onNavigate('quiz')}
            >
              <FlaskConical size={16} />
              <span>ソロ演習</span>
            </button>
          </div>
        </div>

        <div className="home-stats-panel">
          <div className="stat-box">
            <span className="stat-label">演習正答数</span>
            <span className="stat-value mono">
              {totalCorrect}
              <small>/{totalSolved || 0}</small>
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-label">暗記マスター</span>
            <span className="stat-value mono text-emerald">
              {masteredCount}
              <small>/{totalMemItems}</small>
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-label">要復習（怪しい / 誤答）</span>
            <span className="stat-value mono text-red">
              {shakyCount + wrongIds.length}
            </span>
          </div>
        </div>
      </section>

      {/* Unit Coverage Grid */}
      <section className="unit-cards-grid">
        {units.map((u) => {
          const uQs = ALL_QUESTIONS.filter((q) => q.unit === u);
          const uSolved = uQs.filter((q) => solvedMap[q.id] !== undefined).length;
          const uCorrect = uQs.filter((q) => solvedMap[q.id] === true).length;
          const pct = uSolved > 0 ? Math.round((uCorrect / uSolved) * 100) : 0;

          return (
            <div key={u} className="lab-card unit-summary-card">
              <div className="unit-card-top">
                <span className={`unit-tag ${UNIT_META[u].colorClass}`}>
                  {UNIT_META[u].shortLabel}
                </span>
                <span className="mono unit-count">{uQs.length}問収録</span>
              </div>
              <h3 className="unit-card-title">{UNIT_META[u].label}</h3>
              <div className="unit-progress-bar">
                <div
                  className="unit-progress-fill"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="unit-card-foot">
                <span className="mono">
                  正答率 {uSolved > 0 ? `${pct}%` : '—'}
                </span>
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => onNavigate('quiz')}
                >
                  演習する →
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Quick Status Strip */}
      <section className="lab-card status-strip">
        <div className="status-strip-item">
          <CheckCircle2 size={16} className="text-emerald" />
          <span>全選択肢の解説＋赤シートへのクロスリンク対応</span>
        </div>
        <div className="status-strip-item">
          <AlertCircle size={16} className="text-blue" />
          <span>対戦ロビーの待機中ミニ学習パネルで待ち時間も有効活用</span>
        </div>
      </section>
    </div>
  );
};
