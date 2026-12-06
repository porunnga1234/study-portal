import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  ChevronRight,
  RotateCcw,
  Eye,
  Send,
} from 'lucide-react';
import { ALL_QUESTIONS, UNIT_META, checkInputAnswer } from '../data/dataLoader';
import type { UnitId } from '../types/chemistry';
import { SvgDiagram } from './SvgDiagram';
import { ChemMiniKeyboard } from './ChemMiniKeyboard';
import { ChoiceExplanationList } from './ChoiceExplanationList';

interface SoloQuizViewProps {
  wrongIds: string[];
  onRecordResult: (questionId: string, isCorrect: boolean) => void;
  onJumpToSheet: (sheetItemId: string) => void;
}

export const SoloQuizView: React.FC<SoloQuizViewProps> = ({
  wrongIds,
  onRecordResult,
  onJumpToSheet,
}) => {
  const [unitFilter, setUnitFilter] = useState<'all' | UnitId>('all');
  const [modeFilter, setModeFilter] = useState<
    'all' | 'choice' | 'input' | 'calc_step' | 'weakness'
  >('all');
  const [qIndex, setQIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [inputVal, setInputVal] = useState('');
  const [inputSubmitted, setInputSubmitted] = useState<boolean | null>(null);
  const [revealedSteps, setRevealedSteps] = useState<Record<number, boolean>>({});

  const pool = useMemo(() => {
    let list = ALL_QUESTIONS;
    if (unitFilter !== 'all') {
      list = list.filter((q) => q.unit === unitFilter);
    }
    if (modeFilter === 'weakness') {
      const weak = list.filter((q) => wrongIds.includes(q.id));
      if (weak.length > 0) list = weak;
    } else if (modeFilter !== 'all') {
      list = list.filter(
        (q) => q.type === modeFilter || q.modes.includes(modeFilter)
      );
    }
    return list;
  }, [unitFilter, modeFilter, wrongIds]);

  const currentQ = pool[qIndex % Math.max(1, pool.length)];

  const resetQuestionState = () => {
    setSelectedChoice(null);
    setInputVal('');
    setInputSubmitted(null);
    setRevealedSteps({});
  };

  const handleNext = () => {
    resetQuestionState();
    setQIndex((prev) => (prev + 1) % Math.max(1, pool.length));
  };

  const handleSelectChoice = (optId: string, isCorrect: boolean) => {
    if (selectedChoice || !currentQ) return;
    setSelectedChoice(optId);
    onRecordResult(currentQ.id, isCorrect);
  };

  const handleSubmitInput = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputSubmitted !== null || !currentQ) return;
    const ok = checkInputAnswer(currentQ, inputVal);
    setInputSubmitted(ok);
    onRecordResult(currentQ.id, ok);
  };

  return (
    <div className="solo-quiz-view">
      <div className="lab-card memorize-toolbar">
        <div className="toolbar-row">
          <div className="pill-group">
            {(['all', 'battery', 'electrolysis', 'rate'] as const).map((u) => (
              <button
                key={u}
                type="button"
                className={`filter-pill ${unitFilter === u ? 'active' : ''}`}
                onClick={() => {
                  setUnitFilter(u);
                  setQIndex(0);
                  resetQuestionState();
                }}
              >
                {u === 'all' ? '全単元' : UNIT_META[u].shortLabel}
              </button>
            ))}
          </div>

          <div className="pill-group">
            {(
              [
                ['all', 'すべて'],
                ['choice', '4択'],
                ['input', '記述・ノック'],
                ['calc_step', '計算ステップ'],
                ['weakness', `弱点 (${wrongIds.length})`],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                className={`filter-pill ${modeFilter === m ? 'active' : ''}`}
                onClick={() => {
                  setModeFilter(m);
                  setQIndex(0);
                  resetQuestionState();
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!currentQ ? (
        <div className="lab-card">該当する問題がありません。</div>
      ) : (
        <div className="lab-card solo-q-card">
          <div className="q-meta-row">
            <span className={`unit-tag ${UNIT_META[currentQ.unit].colorClass}`}>
              {UNIT_META[currentQ.unit].shortLabel}
            </span>
            <span className="q-subtopic">{currentQ.subtopic}</span>
            <span className="q-source-badge">{currentQ.sourceRef}</span>
            <span className="mono q-counter-right">
              {(qIndex % pool.length) + 1} / {pool.length}
            </span>
          </div>

          <h2 className="solo-prompt">{currentQ.prompt}</h2>

          {currentQ.givenConstants && (
            <div className="given-constants mono">
              定数・条件: {currentQ.givenConstants}
            </div>
          )}

          {currentQ.svgDiagram && <SvgDiagram config={currentQ.svgDiagram} />}

          {/* Choice Mode */}
          {currentQ.type === 'choice' && currentQ.options && (
            <>
              <div className="battle-choices-grid">
                {currentQ.options.map((opt) => {
                  const chosen = selectedChoice === opt.id;
                  let cls = 'battle-choice-btn';
                  if (selectedChoice) {
                    if (opt.isCorrect) cls += ' is-correct';
                    else if (chosen) cls += ' is-wrong';
                    else cls += ' is-dim';
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={cls}
                      disabled={Boolean(selectedChoice)}
                      onClick={() => handleSelectChoice(opt.id, opt.isCorrect)}
                    >
                      <span className="choice-id mono">{opt.id}</span>
                      <span className="choice-text">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {selectedChoice && (
                <div className="solo-after-answer">
                  <ChoiceExplanationList
                    question={currentQ}
                    selectedChoiceId={selectedChoice}
                    onJumpToSheet={onJumpToSheet}
                  />
                  <div className="solo-next-row">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={handleNext}
                    >
                      <span>次の問題へ</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Calc Step Mode */}
          {currentQ.type === 'calc_step' && currentQ.steps && (
            <div className="calc-steps-container">
              {currentQ.steps.map((st, i) => {
                const open = Boolean(revealedSteps[i]);
                return (
                  <div key={i} className="calc-step-box">
                    <div className="calc-step-header">
                      <strong>{st.stepTitle}</strong>
                      <button
                        type="button"
                        className="btn-ghost-sm"
                        onClick={() =>
                          setRevealedSteps((prev) => ({
                            ...prev,
                            [i]: !prev[i],
                          }))
                        }
                      >
                        <Eye size={13} />
                        <span>{open ? '隠す' : '途中式を見る'}</span>
                      </button>
                    </div>
                    <div className="calc-formula mono">{st.formula}</div>
                    {open && (
                      <div className="calc-reveal">
                        <div>{st.calculation}</div>
                        <div className="calc-inter mono">
                          → {st.intermediateResult}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <form className="battle-input-area" onSubmit={handleSubmitInput}>
                <div className="battle-input-row">
                  <input
                    type="text"
                    className="chem-text-input mono"
                    placeholder="最終的な答えを入力"
                    value={inputVal}
                    onChange={(e) => setInputVal(e.target.value)}
                    disabled={inputSubmitted !== null}
                  />
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={inputSubmitted !== null || !inputVal.trim()}
                  >
                    <Send size={15} /> 判定
                  </button>
                </div>
              </form>

              {inputSubmitted !== null && (
                <div className="solo-after-answer">
                  <div
                    className={`solo-judge-pill ${
                      inputSubmitted ? 'ok' : 'ng'
                    }`}
                  >
                    {inputSubmitted ? (
                      <>
                        <CheckCircle2 size={16} /> 正解！
                      </>
                    ) : (
                      <>
                        <XCircle size={16} /> 惜しい！模範解答:{' '}
                        <code className="mono">{currentQ.finalAnswer}</code>
                      </>
                    )}
                  </div>
                  <div className="solo-next-row">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={handleNext}
                    >
                      <span>次の問題へ</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Input / Electrode Knock Mode */}
          {(currentQ.type === 'input' ||
            currentQ.type === 'electrode_knock') && (
            <>
              <form className="battle-input-area" onSubmit={handleSubmitInput}>
                <div className="battle-input-row">
                  <input
                    type="text"
                    className="chem-text-input mono"
                    placeholder="化学式・半反応式を入力"
                    value={inputVal}
                    onChange={(e) => setInputVal(e.target.value)}
                    disabled={inputSubmitted !== null}
                  />
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={inputSubmitted !== null || !inputVal.trim()}
                  >
                    <Send size={15} /> 判定
                  </button>
                </div>
                <ChemMiniKeyboard
                  presets={currentQ.keyboardPresets}
                  onInsert={(t) => setInputVal((v) => v + t)}
                  onBackspace={() => setInputVal((v) => v.slice(0, -1))}
                  onClear={() => setInputVal('')}
                  disabled={inputSubmitted !== null}
                />
              </form>

              {inputSubmitted !== null && (
                <div className="solo-after-answer">
                  <div
                    className={`solo-judge-pill ${
                      inputSubmitted ? 'ok' : 'ng'
                    }`}
                  >
                    {inputSubmitted ? (
                      <>
                        <CheckCircle2 size={16} /> 正解！
                      </>
                    ) : (
                      <>
                        <XCircle size={16} /> 不正解
                      </>
                    )}
                  </div>
                  <ChoiceExplanationList
                    question={currentQ}
                    userInputText={inputVal}
                    onJumpToSheet={onJumpToSheet}
                  />
                  <div className="solo-next-row">
                    <button
                      type="button"
                      className="btn-ghost-sm"
                      onClick={resetQuestionState}
                    >
                      <RotateCcw size={14} /> もう1回解く
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={handleNext}
                    >
                      <span>次の問題へ</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
