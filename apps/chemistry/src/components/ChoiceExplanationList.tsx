import React from 'react';
import { BookOpen, CheckCircle2, XCircle } from 'lucide-react';
import type { Question } from '../types/chemistry';
import { MEMORIZE_ITEM_MAP } from '../data/dataLoader';

interface ChoiceExplanationListProps {
  question: Question;
  selectedChoiceId?: string;
  userInputText?: string;
  onJumpToSheet?: (sheetItemId: string) => void;
}

export const ChoiceExplanationList: React.FC<ChoiceExplanationListProps> = ({
  question,
  selectedChoiceId,
  userInputText,
  onJumpToSheet,
}) => {
  if (question.options && question.options.length > 0) {
    return (
      <div className="exp-list">
        <div className="exp-list-header">
          <span>全選択肢の解説（未選択の肢も確認）</span>
        </div>
        {question.options.map((opt) => {
          const isSelected = selectedChoiceId === opt.id;
          const memInfo = opt.relatedSheetId
            ? MEMORIZE_ITEM_MAP[opt.relatedSheetId]
            : undefined;
          return (
            <div
              key={opt.id}
              className={`exp-option-card ${
                opt.isCorrect ? 'is-correct' : 'is-wrong'
              } ${isSelected ? 'is-selected' : ''}`}
            >
              <div className="exp-option-top">
                <div className="exp-option-badges">
                  <span className="exp-id mono">{opt.id}</span>
                  {opt.isCorrect ? (
                    <span className="badge-status correct">
                      <CheckCircle2 size={13} /> 正解
                    </span>
                  ) : (
                    <span className="badge-status wrong">
                      <XCircle size={13} /> 誤り
                    </span>
                  )}
                  {isSelected && (
                    <span className="badge-selected">あなたの解答</span>
                  )}
                </div>
              </div>
              <p className="exp-option-label">{opt.label}</p>
              <p className="exp-option-body">{opt.explanation}</p>
              {memInfo && onJumpToSheet && opt.relatedSheetId && (
                <button
                  type="button"
                  className="sheet-link-btn"
                  onClick={() => onJumpToSheet(opt.relatedSheetId!)}
                >
                  <BookOpen size={13} />
                  <span>赤シートで確認：{memInfo.item.heading}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // Input / electrode_knock explanation
  const memInfo = question.relatedSheetId
    ? MEMORIZE_ITEM_MAP[question.relatedSheetId]
    : undefined;

  return (
    <div className="exp-input-box">
      {userInputText !== undefined && (
        <div className="exp-row">
          <span className="exp-row-label">あなたの解答:</span>
          <code className="mono exp-code">
            {userInputText || '（未解答 / 時間切れ）'}
          </code>
        </div>
      )}
      <div className="exp-row">
        <span className="exp-row-label">模範解答:</span>
        <code className="mono exp-code correct-text">
          {question.displayAnswer || question.finalAnswer}
        </code>
      </div>
      {question.explanation && (
        <p className="exp-option-body">{question.explanation}</p>
      )}
      {question.commonMistakes && question.commonMistakes.length > 0 && (
        <div className="exp-mistakes">
          <span className="exp-mistakes-title">よくあるミス：</span>
          <ul>
            {question.commonMistakes.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      {memInfo && onJumpToSheet && question.relatedSheetId && (
        <button
          type="button"
          className="sheet-link-btn"
          onClick={() => onJumpToSheet(question.relatedSheetId!)}
        >
          <BookOpen size={13} />
          <span>赤シートで確認：{memInfo.item.heading}</span>
        </button>
      )}
    </div>
  );
};
