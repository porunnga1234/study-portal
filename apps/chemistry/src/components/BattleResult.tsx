import React, { useState } from 'react';
import {
  Trophy,
  RotateCcw,
  Share2,
  CheckCircle2,
  ArrowLeft,
  Flame,
  Sparkles,
} from 'lucide-react';
import type { BattlePlayer, BattleRoom, Question } from '../types/chemistry';
import { QUESTION_MAP, UNIT_META } from '../data/dataLoader';
import { ChoiceExplanationList } from './ChoiceExplanationList';
import { SvgDiagram } from './SvgDiagram';

interface BattleResultProps {
  room: BattleRoom;
  currentUserId: string;
  onShareQuestionToChat: (question: Question) => void;
  onReturnToLobby: () => void;
  onJumpToSheet?: (sheetItemId: string) => void;
}

export const BattleResult: React.FC<BattleResultProps> = ({
  room,
  currentUserId,
  onShareQuestionToChat,
  onReturnToLobby,
  onJumpToSheet,
}) => {
  const [sharedIds, setSharedIds] = useState<Record<string, boolean>>({});
  const playersList: BattlePlayer[] = Object.values(room.players).sort(
    (a, b) => b.score - a.score
  );
  const me = room.players[currentUserId];
  const topScore = playersList[0]?.score ?? 0;
  const isWinner = me && me.score === topScore && topScore > 0;
  const isDraw =
    playersList.length >= 2 && playersList[0].score === playersList[1].score;

  // Filter ONLY questions that the current user got wrong (or timed out)
  const wrongEntries = room.questionIds
    .map((qId, idx) => ({
      qIndex: idx,
      question: QUESTION_MAP[qId],
      answer: me?.answers?.[idx],
    }))
    .filter((entry) => entry.question && !entry.answer?.isCorrect);

  const handleShare = (q: Question) => {
    onShareQuestionToChat(q);
    setSharedIds((prev) => ({ ...prev, [q.id]: true }));
  };

  const getAccuracy = (p: BattlePlayer) => {
    const total = room.questionIds.length || 1;
    const correct = Object.values(p.answers || {}).filter((a) => a.isCorrect).length;
    return `${correct}/${total} (${Math.round((correct / total) * 100)}%)`;
  };

  return (
    <div className="battle-result-container">
      {/* Winner Banner & Score Comparison */}
      <section className="lab-card result-summary-card">
        <div className="result-banner">
          <div className={`result-trophy ${isWinner ? 'win' : 'neutral'}`}>
            <Trophy size={28} />
          </div>
          <div>
            <h2 className="result-headline">
              {isDraw
                ? '引き分け！接戦の好勝負'
                : isWinner
                ? '勝利！おめでとう！'
                : '惜敗…次はリベンジしよう！'}
            </h2>
            <p className="result-sub">
              ルーム <span className="mono">{room.roomId}</span> · 全
              {room.questionIds.length}問
            </p>
          </div>
        </div>

        <div className="score-comparison-grid">
          {playersList.map((p, rank) => (
            <div
              key={p.id}
              className={`score-compare-card ${
                p.id === currentUserId ? 'is-me' : ''
              }`}
            >
              <div className="compare-rank-row">
                <span className="compare-rank mono">#{rank + 1}</span>
                <span className="compare-name">
                  {p.name}
                  {p.id === currentUserId && ' (あなた)'}
                </span>
              </div>
              <div className="compare-score mono">{p.score} pts</div>
              <div className="compare-stats">
                <span>正答率: {getAccuracy(p)}</span>
                <span className="mono">
                  <Flame size={12} /> 最大{p.maxCombo}コンボ
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="result-actions-row">
          <button
            type="button"
            className="btn-secondary"
            onClick={onReturnToLobby}
          >
            <ArrowLeft size={16} />
            <span>ロビー・チャットへ戻る</span>
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              const lastQ =
                QUESTION_MAP[room.questionIds[room.questionIds.length - 1]];
              if (lastQ) handleShare(lastQ);
              onReturnToLobby();
            }}
          >
            <RotateCcw size={16} />
            <span>ロビーで「もう1戦」する</span>
          </button>
        </div>
      </section>

      {/* Wrong-Questions-Only Review List */}
      <section className="lab-card result-review-card">
        <div className="card-header-row">
          <div className="card-title-group">
            <Sparkles size={18} className="text-blue" />
            <h3 className="card-title">
              間違えた問題だけの振り返り（{wrongEntries.length}問）
            </h3>
          </div>
        </div>

        {wrongEntries.length === 0 ? (
          <div className="perfect-review-box">
            <CheckCircle2 size={24} className="text-emerald" />
            <div>
              <strong>全問正解！パーフェクトです！</strong>
              <p>復習が必要なミスはありません。ロビーに戻って次の戦いに進みましょう。</p>
            </div>
          </div>
        ) : (
          <div className="wrong-review-list">
            {wrongEntries.map(({ qIndex, question, answer }) => {
              const isShared = Boolean(sharedIds[question.id]);
              return (
                <article key={question.id} className="wrong-review-item">
                  <div className="wrong-item-header">
                    <div className="wrong-item-tags">
                      <span className="mono q-badge">Q{qIndex + 1}</span>
                      <span className={`unit-tag ${UNIT_META[question.unit].colorClass}`}>
                        {UNIT_META[question.unit].shortLabel}
                      </span>
                      <span className="q-subtopic">{question.subtopic}</span>
                    </div>
                    <button
                      type="button"
                      className={`share-card-btn ${isShared ? 'shared' : ''}`}
                      onClick={() => handleShare(question)}
                      disabled={isShared}
                    >
                      <Share2 size={14} />
                      <span>
                        {isShared
                          ? 'チャットへ共有済み'
                          : 'この問題カードをチャットへ共有'}
                      </span>
                    </button>
                  </div>

                  <p className="wrong-item-prompt">{question.prompt}</p>

                  {question.svgDiagram && (
                    <SvgDiagram config={question.svgDiagram} />
                  )}

                  <ChoiceExplanationList
                    question={question}
                    selectedChoiceId={answer?.choiceId}
                    userInputText={answer?.inputText}
                    onJumpToSheet={onJumpToSheet}
                  />
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
