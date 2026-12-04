import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import type { AppSettings, StudyStoreData } from '../../types/progress';
import type { QuestionItem, SubjectId, TrapType } from '../../types/question';
import {
  exportStoreJson,
  importStoreJson,
  isApproachMastered,
  isPracticeCompleted,
} from '../../services/progressStore';

interface StatsSettingsModalProps {
  store: StudyStoreData;
  allQuestions: QuestionItem[];
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onReplaceStore: (nextStore: StudyStoreData) => void;
  onResetStore: () => void;
}

const TRAP_LABELS: Record<TrapType, string> = {
  common_mistake: 'よくある思い込み・典型ミス',
  missing_condition: '必要十分・定義域・断り書きの見落とし',
  calculation_swamp: '計算沼・遠回りな方針選択',
  wrong_formula: '公式・定理の誤用',
};

export const StatsSettingsModal: React.FC<StatsSettingsModalProps> = ({
  store,
  allQuestions,
  onClose,
  onUpdateSettings,
  onReplaceStore,
  onResetStore,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const subjects: { id: SubjectId; label: string }[] = [
    { id: 'math2', label: '数学II' },
    { id: 'mathB', label: '数学B' },
    { id: 'mathC', label: '数学C' },
  ];

  const handleExport = () => {
    const json = exportStoreJson(store);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `math-chartmaster-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('学習履歴のバックアップJSONを保存しました。');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const imported = importStoreJson(raw);
      onReplaceStore(imported);
      setStatusMessage('バックアップから学習履歴を復元しました。');
    } catch (err) {
      setStatusMessage(`読み込みエラー: ${(err as Error).message}`);
    } finally {
      e.target.value = '';
    }
  };

  const totalTrapCount = Object.values(store.trapCounts).reduce(
    (sum, n) => sum + (n ?? 0),
    0
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="stats-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="stats-modal-title">学習分析・設定・データ管理</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="閉じる">
            <X size={17} />
          </button>
        </div>

        {/* 1. Subject Mastery Breakdown */}
        <section style={{ marginBottom: '1.35rem' }}>
          <h3 style={{ fontSize: '0.92rem', margin: '0 0 0.65rem' }}>科目別 習得状況</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {subjects.map((s) => {
              const qs = allQuestions.filter((q) => q.subjectId === s.id);
              const total = qs.length || 1;
              const appDone = qs.filter((q) =>
                isApproachMastered(store.progressByQuestion[q.id])
              ).length;
              const pracDone = qs.filter((q) =>
                isPracticeCompleted(store.progressByQuestion[q.id])
              ).length;

              return (
                <div
                  key={s.id}
                  style={{
                    padding: '0.75rem 0.9rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-page)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      marginBottom: '0.4rem',
                    }}
                  >
                    <span>
                      {s.label}（収録 {qs.length} 題）
                    </span>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                      方針 {appDone}/{qs.length} ・ 完答 {pracDone}/{qs.length}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.round((appDone / total) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. Trap Weakness Breakdown */}
        <section style={{ marginBottom: '1.35rem' }}>
          <h3 style={{ fontSize: '0.92rem', margin: '0 0 0.5rem' }}>
            引っかかりやすい罠の傾向（計 {totalTrapCount} 回）
          </h3>
          {totalTrapCount === 0 ? (
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              まだ誤答データがありません。アプローチ4択モードを進めると自分の弱点パターンが集計されます。
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {(Object.keys(TRAP_LABELS) as TrapType[]).map((t) => {
                const count = store.trapCounts[t] ?? 0;
                return (
                  <div
                    key={t}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.83rem',
                      padding: '0.45rem 0.7rem',
                      borderRadius: '8px',
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <span>{TRAP_LABELS[t]}</span>
                    <strong>{count} 回</strong>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Preferences */}
        <section style={{ marginBottom: '1.35rem' }}>
          <h3 style={{ fontSize: '0.92rem', margin: '0 0 0.55rem' }}>演習設定</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label className="checkpoint-item">
              <input
                type="checkbox"
                checked={store.settings.hideTitleBeforeAnswer}
                onChange={(e) =>
                  onUpdateSettings({ hideTitleBeforeAnswer: e.target.checked })
                }
              />
              <span>
                <strong>回答前に例題タイトルを隠す（推奨）</strong>
                <br />
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  「〜（微分利用）」などタイトルによる解法のネタバレを防ぎます
                </span>
              </span>
            </label>

            <label className="checkpoint-item">
              <input
                type="checkbox"
                checked={store.settings.shuffleChoices}
                onChange={(e) => onUpdateSettings({ shuffleChoices: e.target.checked })}
              />
              <span>
                <strong>4択の並び順を毎回シャッフルする</strong>
              </span>
            </label>

            <label className="checkpoint-item">
              <input
                type="checkbox"
                checked={store.settings.showPracticeTimer}
                onChange={(e) =>
                  onUpdateSettings({ showPracticeTimer: e.target.checked })
                }
              />
              <span>
                <strong>実践記述演習モードで経過タイマーを表示する</strong>
              </span>
            </label>
          </div>
        </section>

        {/* 4. Backup & Restore */}
        <section>
          <h3 style={{ fontSize: '0.92rem', margin: '0 0 0.55rem' }}>
            学習履歴のバックアップ・復元
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button type="button" className="btn-secondary" onClick={handleExport}>
              <Download size={15} />
              JSON書き出し
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={15} />
              JSON読み込み
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
            <button
              type="button"
              className="btn-secondary"
              style={{ color: 'var(--status-danger)' }}
              onClick={() => {
                if (window.confirm('学習履歴をすべてリセットしますか？')) {
                  onResetStore();
                  setStatusMessage('学習履歴をリセットしました。');
                }
              }}
            >
              <RotateCcw size={15} />
              履歴リセット
            </button>
          </div>
          {statusMessage && (
            <p
              style={{
                margin: '0.6rem 0 0',
                fontSize: '0.8rem',
                color: 'var(--brand-primary)',
                fontWeight: 600,
              }}
            >
              {statusMessage}
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
