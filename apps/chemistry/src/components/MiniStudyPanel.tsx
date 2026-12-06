import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  RefreshCw,
  Zap,
  Check,
  AlertCircle,
} from 'lucide-react';
import { ALL_QUESTIONS, MEMORIZE_DATA, UNIT_META } from '../data/dataLoader';
import type { CloakLevel, MasteryStatus } from '../types/chemistry';
import { recordPortalStudy } from '../services/portalTracker';

interface MiniStudyPanelProps {
  masteryMap: Record<string, MasteryStatus>;
  onUpdateMastery: (itemId: string, status: MasteryStatus) => void;
}

export const MiniStudyPanel: React.FC<MiniStudyPanelProps> = ({
  masteryMap,
  onUpdateMastery,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [subTab, setSubTab] = useState<'redsheet' | 'flash'>('redsheet');
  const [cloakLevel, setCloakLevel] = useState<CloakLevel>('all');
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const [sheetItemIdx, setSheetItemIdx] = useState(0);

  // Flatten memorize items for quick cycling
  const allMemItems = useMemo(() => {
    const list: { id: string; heading: string; unit: string; sheetTitle: string; segments: { text: string; cloak?: 'term' | 'formula' }[] }[] = [];
    for (const s of MEMORIZE_DATA.sheets) {
      for (const item of s.items) {
        list.push({
          id: item.id,
          heading: item.heading,
          unit: s.unit,
          sheetTitle: s.title,
          segments: item.segments,
        });
      }
    }
    return list;
  }, []);

  const currentMem = allMemItems[sheetItemIdx % allMemItems.length];

  // Flash Q&A state
  const choiceQuestions = useMemo(
    () => ALL_QUESTIONS.filter((q) => q.type === 'choice' && q.options),
    []
  );
  const [flashIdx, setFlashIdx] = useState(() =>
    Math.floor(Math.random() * Math.max(1, choiceQuestions.length))
  );
  const [flashSelected, setFlashSelected] = useState<string | null>(null);

  const currentFlashQ = choiceQuestions[flashIdx % choiceQuestions.length];

  const shouldHideSegment = (cloak?: 'term' | 'formula') => {
    if (!cloak) return false;
    if (cloakLevel === 'all') return true;
    return cloak === cloakLevel;
  };

  const nextMemItem = () => {
    setRevealedIds({});
    setSheetItemIdx((prev) => (prev + 1) % allMemItems.length);
  };

  const nextFlashQ = () => {
    setFlashSelected(null);
    setFlashIdx((prev) => (prev + 1) % choiceQuestions.length);
  };

  return (
    <section className="lab-card mini-study-card">
      <button
        type="button"
        className="mini-study-header"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
      >
        <div className="mini-study-title-row">
          <BookOpen size={17} className="text-blue" />
          <span className="mini-study-title">待機中ミニ学習パネル</span>
          <span className="mini-study-sub">待ち時間にサクッと復習</span>
        </div>
        {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>

      {isOpen && (
        <div className="mini-study-body">
          <div className="mini-study-tabs">
            <button
              type="button"
              className={`mini-tab-btn ${subTab === 'redsheet' ? 'active' : ''}`}
              onClick={() => setSubTab('redsheet')}
            >
              <EyeOff size={14} />
              <span>赤シート暗記</span>
            </button>
            <button
              type="button"
              className={`mini-tab-btn ${subTab === 'flash' ? 'active' : ''}`}
              onClick={() => setSubTab('flash')}
            >
              <Zap size={14} />
              <span>一問一答</span>
            </button>
          </div>

          {subTab === 'redsheet' && currentMem && (
            <div className="mini-redsheet">
              <div className="mini-redsheet-controls">
                <div className="cloak-pills">
                  {(['term', 'formula', 'all'] as CloakLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className={`cloak-pill ${cloakLevel === lvl ? 'active' : ''}`}
                      onClick={() => {
                        setCloakLevel(lvl);
                        setRevealedIds({});
                      }}
                    >
                      {lvl === 'term' ? '語句' : lvl === 'formula' ? '式・数値' : '全部'}
                    </button>
                  ))}
                </div>
                <span className="mini-counter mono">
                  {(sheetItemIdx % allMemItems.length) + 1}/{allMemItems.length}
                </span>
              </div>

              <div className="mini-mem-box">
                <div className="mini-mem-meta">
                  <span className={`unit-tag ${UNIT_META[currentMem.unit as keyof typeof UNIT_META]?.colorClass || ''}`}>
                    {UNIT_META[currentMem.unit as keyof typeof UNIT_META]?.shortLabel}
                  </span>
                  <span className="mini-mem-heading">{currentMem.heading}</span>
                </div>
                <p className="mini-mem-text">
                  {currentMem.segments.map((seg, i) => {
                    const hidden = shouldHideSegment(seg.cloak);
                    const revealed = revealedIds[i];
                    if (!hidden) return <span key={i}>{seg.text}</span>;
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`red-cloak ${revealed ? 'revealed' : ''}`}
                        onClick={() =>
                          setRevealedIds((prev) => ({ ...prev, [i]: !prev[i] }))
                        }
                        title="タップしてめくる"
                      >
                        {seg.text}
                      </button>
                    );
                  })}
                </p>
              </div>

              <div className="mini-mem-footer">
                <div className="mastery-mini-btns">
                  <button
                    type="button"
                    className={`mastery-btn mastered ${
                      masteryMap[currentMem.id] === 'mastered' ? 'active' : ''
                    }`}
                    onClick={() => onUpdateMastery(currentMem.id, 'mastered')}
                  >
                    <Check size={13} /> 覚えた
                  </button>
                  <button
                    type="button"
                    className={`mastery-btn shaky ${
                      masteryMap[currentMem.id] === 'shaky' ? 'active' : ''
                    }`}
                    onClick={() => onUpdateMastery(currentMem.id, 'shaky')}
                  >
                    <AlertCircle size={13} /> 怪しい
                  </button>
                </div>
                <div className="mini-nav-btns">
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() => {
                      const next: Record<number, boolean> = {};
                      currentMem.segments.forEach((_, idx) => {
                        next[idx] = true;
                      });
                      setRevealedIds(next);
                    }}
                  >
                    <Eye size={13} /> 全部見る
                  </button>
                  <button type="button" className="btn-primary-sm" onClick={nextMemItem}>
                    <RefreshCw size={13} /> 次へ
                  </button>
                </div>
              </div>
            </div>
          )}

          {subTab === 'flash' && currentFlashQ && (
            <div className="mini-flash">
              <div className="mini-mem-meta">
                <span className={`unit-tag ${UNIT_META[currentFlashQ.unit].colorClass}`}>
                  {UNIT_META[currentFlashQ.unit].shortLabel}
                </span>
                <span className="mini-mem-heading">{currentFlashQ.subtopic}</span>
              </div>
              <p className="mini-flash-prompt">{currentFlashQ.prompt}</p>
              <div className="mini-flash-options">
                {currentFlashQ.options?.map((opt) => {
                  const chosen = flashSelected === opt.id;
                  const showResult = flashSelected !== null;
                  let cls = 'mini-flash-opt';
                  if (showResult) {
                    if (opt.isCorrect) cls += ' correct';
                    else if (chosen) cls += ' wrong';
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={cls}
                      disabled={showResult}
                      onClick={() => {
                        setFlashSelected(opt.id);
                        recordPortalStudy(opt.isCorrect);
                      }}
                    >
                      <span className="mono opt-letter">{opt.id}</span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              {flashSelected && (
                <div className="mini-flash-exp">
                  <p>
                    {
                      currentFlashQ.options?.find((o) => o.isCorrect)
                        ?.explanation
                    }
                  </p>
                  <button type="button" className="btn-primary-sm" onClick={nextFlashQ}>
                    <RefreshCw size={13} /> 次の問題
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
