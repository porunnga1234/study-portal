import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  Table as TableIcon,
  GitBranch,
  RotateCcw,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { MEMORIZE_DATA, UNIT_META } from '../data/dataLoader';
import {
  isFlowchartBranch,
  type CloakLevel,
  type FlowchartNode,
  type MasteryStatus,
  type MemorizeTable,
  type UnitId,
} from '../types/chemistry';

interface MemorizeViewProps {
  masteryMap: Record<string, MasteryStatus>;
  onUpdateMastery: (itemId: string, status: MasteryStatus) => void;
  focusItemId?: string | null;
}

interface FlowchartPathEntry {
  conditions: { question: string; answer: 'YES' | 'NO' }[];
  result: string;
  formulas: string[];
}

function flattenFlowchart(
  node: FlowchartNode,
  trail: { question: string; answer: 'YES' | 'NO' }[] = []
): FlowchartPathEntry[] {
  if (!isFlowchartBranch(node)) {
    return [{ conditions: trail, result: node.result, formulas: node.formulas }];
  }
  return [
    ...flattenFlowchart(node.yes, [
      ...trail,
      { question: node.question, answer: 'YES' },
    ]),
    ...flattenFlowchart(node.no, [
      ...trail,
      { question: node.question, answer: 'NO' },
    ]),
  ];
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

  // Table red-sheet state
  const [tableCloakOn, setTableCloakOn] = useState(false);
  const [revealedCells, setRevealedCells] = useState<Record<string, boolean>>({});

  // Interactive flowchart state
  const [activePole, setActivePole] = useState<'cathode' | 'anode'>('cathode');
  const [flowHistory, setFlowHistory] = useState<
    { question: string; answer: 'YES' | 'NO' }[]
  >([]);
  const [currentFlowNode, setCurrentFlowNode] = useState<FlowchartNode>(
    MEMORIZE_DATA.electrolysisFlowchart.cathode
  );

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

  const handleSelectPole = (pole: 'cathode' | 'anode') => {
    setActivePole(pole);
    setFlowHistory([]);
    setCurrentFlowNode(MEMORIZE_DATA.electrolysisFlowchart[pole]);
  };

  const handleFlowAnswer = (ans: 'YES' | 'NO') => {
    if (!isFlowchartBranch(currentFlowNode)) return;
    setFlowHistory((prev) => [
      ...prev,
      { question: currentFlowNode.question, answer: ans },
    ]);
    setCurrentFlowNode(ans === 'YES' ? currentFlowNode.yes : currentFlowNode.no);
  };

  const handleResetFlow = () => {
    setFlowHistory([]);
    setCurrentFlowNode(MEMORIZE_DATA.electrolysisFlowchart[activePole]);
  };

  const shouldHide = (cloak?: 'term' | 'formula') => {
    if (!cloak) return false;
    if (cloakLevel === 'all') return true;
    return cloak === cloakLevel;
  };

  const toggleReveal = (key: string) => {
    setRevealedMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleCellReveal = (key: string) => {
    setRevealedCells((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filteredSheets = MEMORIZE_DATA.sheets.filter(
    (s) => unitFilter === 'all' || s.unit === unitFilter
  );

  const renderTable = (
    tableKey: string,
    table: MemorizeTable,
    monoCols: number[],
    cloakCols: number[]
  ) => (
    <section className="lab-card" key={tableKey}>
      <div className="sheet-header">
        <div>
          <h3 className="card-title">{table.title}</h3>
          <span className="sheet-source">{table.source}</span>
        </div>
      </div>
      <div className="table-scroll">
        <table className="lab-table">
          <thead>
            <tr>
              {table.columns.map((col, ci) => (
                <th key={ci}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => {
                  const isMono = monoCols.includes(ci);
                  const shouldCloakCell = tableCloakOn && cloakCols.includes(ci);
                  const cellKey = `${tableKey}_${ri}_${ci}`;
                  const isRevealed = Boolean(revealedCells[cellKey]);

                  return (
                    <td key={ci} className={isMono ? 'mono' : undefined}>
                      {shouldCloakCell ? (
                        <button
                          type="button"
                          className={`red-cloak ${isRevealed ? 'revealed' : ''}`}
                          onClick={() => toggleCellReveal(cellKey)}
                          title="タップしてめくる"
                        >
                          {cell}
                        </button>
                      ) : ci === 1 && tableKey === 'practicalBatteries' ? (
                        <strong>{cell}</strong>
                      ) : ci === 0 && tableKey === 'catalystComparison' ? (
                        <strong>{cell}</strong>
                      ) : (
                        cell
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );

  const cathodePaths = flattenFlowchart(MEMORIZE_DATA.electrolysisFlowchart.cathode);
  const anodePaths = flattenFlowchart(MEMORIZE_DATA.electrolysisFlowchart.anode);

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

          {viewMode === 'tables' && (
            <div className="pill-group">
              <button
                type="button"
                className={`cloak-pill ${tableCloakOn ? 'active' : ''}`}
                onClick={() => {
                  setTableCloakOn((v) => !v);
                  setRevealedCells({});
                }}
              >
                {tableCloakOn ? <Eye size={13} /> : <EyeOff size={13} />}
                <span>
                  {tableCloakOn ? '赤シートを解除' : '表を赤シートで隠す'}
                </span>
              </button>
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
          {renderTable(
            'practicalBatteries',
            MEMORIZE_DATA.tables.practicalBatteries,
            [2, 3, 4, 5],
            [2, 3, 4, 5]
          )}
          {renderTable(
            'catalystComparison',
            MEMORIZE_DATA.tables.catalystComparison,
            [],
            [1, 2]
          )}
        </div>
      )}

      {viewMode === 'flowchart' && (
        <div className="sheets-stack">
          {/* Interactive Step-by-Step Decision Simulator */}
          <section className="lab-card">
            <div className="sheet-header">
              <div>
                <h3 className="card-title">
                  {MEMORIZE_DATA.electrolysisFlowchart.title}
                </h3>
                <span className="sheet-source">
                  {MEMORIZE_DATA.electrolysisFlowchart.source} · Yes/No をタップして反応を判定
                </span>
              </div>
              <div className="pill-group">
                <button
                  type="button"
                  className={`filter-pill ${activePole === 'cathode' ? 'active' : ''}`}
                  onClick={() => handleSelectPole('cathode')}
                >
                  陰極（還元）
                </button>
                <button
                  type="button"
                  className={`filter-pill ${activePole === 'anode' ? 'active-red' : ''}`}
                  onClick={() => handleSelectPole('anode')}
                >
                  陽極（酸化）
                </button>
              </div>
            </div>

            {flowHistory.length > 0 && (
              <div className="flow-trail">
                {flowHistory.map((h, i) => (
                  <div key={i} className="flow-trail-chip">
                    <span className="flow-trail-q">{h.question}</span>
                    <span
                      className={`flow-ans-badge mono ${
                        h.answer === 'YES' ? 'yes' : 'no'
                      }`}
                    >
                      {h.answer}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {isFlowchartBranch(currentFlowNode) ? (
              <div className="flow-interactive-card">
                <div className="flow-step-label mono">
                  STEP {flowHistory.length + 1} ·{' '}
                  {activePole === 'cathode' ? '陰極の判定' : '陽極の判定'}
                </div>
                <p className="flow-question-text">{currentFlowNode.question}</p>
                <div className="flow-choice-btns">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => handleFlowAnswer('YES')}
                  >
                    YES（はい）
                    <ArrowRight size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => handleFlowAnswer('NO')}
                  >
                    NO（いいえ）
                    <ArrowRight size={15} />
                  </button>
                  {flowHistory.length > 0 && (
                    <button
                      type="button"
                      className="btn-ghost-sm"
                      onClick={handleResetFlow}
                    >
                      <RotateCcw size={14} /> 最初から
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flow-result-card">
                <div className="flow-result-header">
                  <CheckCircle2 size={18} className="text-emerald" />
                  <strong>判定結果：{currentFlowNode.result}</strong>
                </div>
                <div className="flow-result-formulas">
                  {currentFlowNode.formulas.map((f, i) => (
                    <code key={i} className="mono flow-eq-pill">
                      {f}
                    </code>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={handleResetFlow}
                >
                  <RotateCcw size={14} /> 別の条件で判定する
                </button>
              </div>
            )}
          </section>

          {/* Complete Reference Tree */}
          <section className="lab-card">
            <div className="sheet-header">
              <h3 className="card-title">陰極・陽極 反応優先順位まとめ一覧</h3>
            </div>
            <div className="flowchart-grid">
              <div className="flow-col">
                <h4 className="flow-col-title cathode">陰極（還元反応：e⁻を受け取る）</h4>
                {cathodePaths.map((p, i) => (
                  <div key={i} className="flow-step-card">
                    <div className="flow-cond">
                      {p.conditions
                        .map((c) => `${c.question} → ${c.answer}`)
                        .join(' ／ ')}
                    </div>
                    <div className="flow-res">⇒ {p.result}</div>
                    <div className="flow-eq-list">
                      {p.formulas.map((f, fi) => (
                        <code key={fi} className="mono flow-eq">
                          {f}
                        </code>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flow-col">
                <h4 className="flow-col-title anode">陽極（酸化反応：e⁻を放出する）</h4>
                {anodePaths.map((p, i) => (
                  <div key={i} className="flow-step-card">
                    <div className="flow-cond">
                      {p.conditions
                        .map((c) => `${c.question} → ${c.answer}`)
                        .join(' ／ ')}
                    </div>
                    <div className="flow-res">⇒ {p.result}</div>
                    <div className="flow-eq-list">
                      {p.formulas.map((f, fi) => (
                        <code key={fi} className="mono flow-eq">
                          {f}
                        </code>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
