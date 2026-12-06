import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  Table as TableIcon,
  GitBranch,
} from 'lucide-react';
import { MEMORIZE_DATA, UNIT_META } from '../data/dataLoader';
import type { CloakLevel, MasteryStatus, UnitId } from '../types/chemistry';

interface MemorizeViewProps {
  masteryMap: Record<string, MasteryStatus>;
  onUpdateMastery: (itemId: string, status: MasteryStatus) => void;
  focusItemId?: string | null;
}

export const MemorizeView: React.FC<MemorizeViewProps> = ({
  masteryMap,
  onUpdateMastery,
  focusItemId,
}) => {
  const [unitFilter, setUnitFilter] = useState<'all' | UnitId>('all');
  const [viewMode, setViewMode] = useState<'sheets' | 'tables' | 'flowchart'>('sheets');
  const [cloakLevel, setCloakLevel] = useState<CloakLevel>('all');
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});
  const [onlyShaky, setOnlyShaky] = useState(false);

  useEffect(() => {
    if (focusItemId) {
      setViewMode('sheets');
      setUnitFilter('all');
      setOnlyShaky(false);
      setTimeout(() => {
        const el = document.getElementById(`mem-item-${focusItemId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    }
  }, [focusItemId]);

  const shouldHide = (cloak?: 'term' | 'formula') => {
    if (!cloak) return false;
    if (cloakLevel === 'all') return true;
    return cloak === cloakLevel;
  };

  const toggleReveal = (key: string) => {
    setRevealedMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filteredSheets = MEMORIZE_DATA.sheets.filter(
    (s) => unitFilter === 'all' || s.unit === unitFilter
  );

  return (
    <div className="memorize-view">
      <div className="lab-card memorize-toolbar">
        <div className="toolbar-row">
          <div className="pill-group">
            <button
              type="button"
              className={`filter-pill ${viewMode === 'sheets' ? 'active' : ''}`}
              onClick={() => setViewMode('sheets')}
            >
              <BookOpen size={14} /> 赤シート暗記
            </button>
            <button
              type="button"
              className={`filter-pill ${viewMode === 'tables' ? 'active' : ''}`}
              onClick={() => setViewMode('tables')}
            >
              <TableIcon size={14} /> まとめ表
            </button>
            <button
              type="button"
              className={`filter-pill ${viewMode === 'flowchart' ? 'active' : ''}`}
              onClick={() => setViewMode('flowchart')}
            >
              <GitBranch size={14} /> 電解フローチャート
            </button>
          </div>

          {viewMode === 'sheets' && (
            <div className="pill-group">
              {(['term', 'formula', 'all'] as CloakLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`cloak-pill ${cloakLevel === lvl ? 'active' : ''}`}
                  onClick={() => {
                    setCloakLevel(lvl);
                    setRevealedMap({});
                  }}
                >
                  <EyeOff size={12} />
                  <span>
                    {lvl === 'term'
                      ? '語句のみ'
                      : lvl === 'formula'
                      ? '化学式・数値'
                      : '全部隠す'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {viewMode === 'sheets' && (
          <div className="toolbar-row">
            <div className="pill-group">
              {(['all', 'battery', 'electrolysis', 'rate'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  className={`filter-pill ${unitFilter === u ? 'active' : ''}`}
                  onClick={() => setUnitFilter(u)}
                >
                  {u === 'all' ? '全単元' : UNIT_META[u].shortLabel}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`filter-pill ${onlyShaky ? 'active-red' : ''}`}
              onClick={() => setOnlyShaky((v) => !v)}
            >
              <AlertCircle size={13} /> 怪しい項目のみ
            </button>
          </div>
        )}
      </div>

      {viewMode === 'sheets' && (
        <div className="sheets-stack">
          {filteredSheets.map((sheet) => {
            const visibleItems = sheet.items.filter(
              (item) => !onlyShaky || masteryMap[item.id] === 'shaky'
            );
            if (visibleItems.length === 0) return null;

            return (
              <section key={sheet.id} className="lab-card sheet-card">
                <div className="sheet-header">
                  <div>
                    <span className={`unit-tag ${UNIT_META[sheet.unit].colorClass}`}>
                      {UNIT_META[sheet.unit].shortLabel}
                    </span>
                    <h3 className="sheet-title">{sheet.title}</h3>
                  </div>
                  <span className="sheet-source">{sheet.source}</span>
                </div>

                <div className="sheet-items">
                  {visibleItems.map((item) => {
                    const status = masteryMap[item.id] || 'unseen';
                    const isFocused = focusItemId === item.id;
                    return (
                      <div
                        key={item.id}
                        id={`mem-item-${item.id}`}
                        className={`mem-item-row ${isFocused ? 'is-focused' : ''}`}
                      >
                        <div className="mem-item-top">
                          <h4 className="mem-item-heading">{item.heading}</h4>
                          <div className="mastery-mini-btns">
                            <button
                              type="button"
                              className={`mastery-btn mastered ${
                                status === 'mastered' ? 'active' : ''
                              }`}
                              onClick={() => onUpdateMastery(item.id, 'mastered')}
                            >
                              <Check size={13} /> 覚えた
                            </button>
                            <button
                              type="button"
                              className={`mastery-btn shaky ${
                                status === 'shaky' ? 'active' : ''
                              }`}
                              onClick={() => onUpdateMastery(item.id, 'shaky')}
                            >
                              <AlertCircle size={13} /> 怪しい
                            </button>
                          </div>
                        </div>

                        <p className="mem-item-body">
                          {item.segments.map((seg, idx) => {
                            const key = `${item.id}_${idx}`;
                            if (!shouldHide(seg.cloak)) {
                              return <span key={idx}>{seg.text}</span>;
                            }
                            const isRevealed = Boolean(revealedMap[key]);
                            return (
                              <button
                                key={idx}
                                type="button"
                                className={`red-cloak ${isRevealed ? 'revealed' : ''}`}
                                onClick={() => toggleReveal(key)}
                              >
                                {seg.text}
                              </button>
                            );
                          })}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {viewMode === 'tables' && (
        <div className="sheets-stack">
          <section className="lab-card">
            <h3 className="card-title">{MEMORIZE_DATA.tables.practicalBatteries.title}</h3>
            <p className="sheet-source">{MEMORIZE_DATA.tables.practicalBatteries.source}</p>
            <div className="table-scroll">
              <table className="lab-table">
                <thead>
                  <tr>
                    <th>分類</th>
                    <th>電池名</th>
                    <th>負極</th>
                    <th>電解質</th>
                    <th>正極</th>
                    <th>電圧</th>
                    <th>主な用途</th>
                  </tr>
                </thead>
                <tbody>
                  {MEMORIZE_DATA.tables.practicalBatteries.rows.map((r, i) => (
                    <tr key={i}>
                      <td>{r.category}</td>
                      <td><strong>{r.name}</strong></td>
                      <td className="mono">{r.anode}</td>
                      <td className="mono">{r.electrolyte}</td>
                      <td className="mono">{r.cathode}</td>
                      <td className="mono">{r.voltage}</td>
                      <td>{r.usage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="lab-card">
            <h3 className="card-title">{MEMORIZE_DATA.tables.catalystComparison.title}</h3>
            <p className="sheet-source">{MEMORIZE_DATA.tables.catalystComparison.source}</p>
            <div className="table-scroll">
              <table className="lab-table">
                <thead>
                  <tr>
                    <th>反応</th>
                    <th>触媒</th>
                    <th>ポイント</th>
                  </tr>
                </thead>
                <tbody>
                  {MEMORIZE_DATA.tables.catalystComparison.rows.map((r, i) => (
                    <tr key={i}>
                      <td>{r.reaction}</td>
                      <td className="mono"><strong>{r.catalyst}</strong></td>
                      <td>{r.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {viewMode === 'flowchart' && (
        <div className="sheets-stack">
          <section className="lab-card">
            <div className="sheet-header">
              <h3 className="card-title">{MEMORIZE_DATA.electrolysisFlowchart.title}</h3>
              <span className="sheet-source">{MEMORIZE_DATA.electrolysisFlowchart.source}</span>
            </div>
            <div className="flowchart-grid">
              <div className="flow-col">
                <h4 className="flow-col-title cathode">
                  {MEMORIZE_DATA.electrolysisFlowchart.cathode.title}
                </h4>
                {MEMORIZE_DATA.electrolysisFlowchart.cathode.steps.map((s, i) => (
                  <div key={i} className="flow-step-card">
                    <div className="flow-cond">{s.condition}</div>
                    <div className="flow-res">→ {s.result}</div>
                    <code className="mono flow-eq">{s.equation}</code>
                  </div>
                ))}
              </div>
              <div className="flow-col">
                <h4 className="flow-col-title anode">
                  {MEMORIZE_DATA.electrolysisFlowchart.anode.title}
                </h4>
                {MEMORIZE_DATA.electrolysisFlowchart.anode.steps.map((s, i) => (
                  <div key={i} className="flow-step-card">
                    <div className="flow-cond">{s.condition}</div>
                    <div className="flow-res">→ {s.result}</div>
                    <code className="mono flow-eq">{s.equation}</code>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <div className="reveal-all-hint">
            <Eye size={14} /> プリント⑥の判定フローに沿って、陰極・陽極の優先順位を確認できます。
          </div>
        </div>
      )}
    </div>
  );
};
