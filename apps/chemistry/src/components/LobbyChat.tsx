import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  ChevronDown,
  ChevronUp,
  FileQuestion,
} from 'lucide-react';
import type { ChatMessage } from '../types/chemistry';
import { QUESTION_MAP, UNIT_META } from '../data/dataLoader';
import { ChoiceExplanationList } from './ChoiceExplanationList';
import { SvgDiagram } from './SvgDiagram';

interface LobbyChatProps {
  messages: ChatMessage[];
  currentUserId: string;
  onSendText: (text: string) => void;
  onSendQuick: (text: string) => void;
  onJumpToSheet?: (sheetItemId: string) => void;
}

const QUICK_PRESETS = [
  '準備OK',
  '範囲変えよう',
  'もう1戦',
  '電気分解にしない？',
  '解説見よう',
];

export const LobbyChat: React.FC<LobbyChatProps> = ({
  messages,
  currentUserId,
  onSendText,
  onSendQuick,
  onJumpToSheet,
}) => {
  const [input, setInput] = useState('');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSendText(trimmed);
    setInput('');
  };

  const toggleCard = (msgId: string) => {
    setExpandedCards((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(
      d.getMinutes()
    ).padStart(2, '0')}`;
  };

  return (
    <section className="lab-card lobby-chat-card">
      <div className="card-header-row">
        <div className="card-title-group">
          <MessageSquare size={17} className="text-blue" />
          <h3 className="card-title">ロビーチャット</h3>
        </div>
        <span className="chat-count mono">{messages.length}件</span>
      </div>

      <div className="chat-messages" ref={listRef}>
        {messages.length === 0 ? (
          <div className="chat-empty">
            まだメッセージがありません。下のクイックボタンや自由入力で話しかけてみましょう！
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.userId === currentUserId;
            const sharedQ =
              msg.type === 'question_card' && msg.questionId
                ? QUESTION_MAP[msg.questionId]
                : undefined;
            const isExpanded = Boolean(expandedCards[msg.id]);

            return (
              <div
                key={msg.id}
                className={`chat-bubble-row ${isMine ? 'mine' : 'theirs'}`}
              >
                <div className="chat-meta">
                  <span className="chat-sender">{msg.userName}</span>
                  <span className="chat-time mono">{formatTime(msg.timestamp)}</span>
                </div>

                {msg.type === 'question_card' && sharedQ ? (
                  <div className="chat-question-card">
                    <button
                      type="button"
                      className="chat-qcard-header"
                      onClick={() => toggleCard(msg.id)}
                      aria-expanded={isExpanded}
                    >
                      <div className="chat-qcard-top">
                        <span className={`unit-tag ${UNIT_META[sharedQ.unit].colorClass}`}>
                          {UNIT_META[sharedQ.unit].shortLabel}
                        </span>
                        <span className="chat-qcard-sub">
                          <FileQuestion size={13} /> {sharedQ.subtopic}
                        </span>
                        <span className="chat-qcard-toggle">
                          {isExpanded ? (
                            <>
                              閉じる <ChevronUp size={14} />
                            </>
                          ) : (
                            <>
                              タップで解説展開 <ChevronDown size={14} />
                            </>
                          )}
                        </span>
                      </div>
                      <p className="chat-qcard-note">{msg.text}</p>
                      <p className="chat-qcard-prompt">{sharedQ.prompt}</p>
                    </button>

                    {isExpanded && (
                      <div className="chat-qcard-expanded">
                        {sharedQ.svgDiagram && (
                          <SvgDiagram config={sharedQ.svgDiagram} />
                        )}
                        <ChoiceExplanationList
                          question={sharedQ}
                          onJumpToSheet={onJumpToSheet}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    className={`chat-bubble ${
                      msg.type === 'quick' ? 'is-quick' : ''
                    } ${isMine ? 'mine' : 'theirs'}`}
                  >
                    {msg.text}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="chat-quick-bar" aria-label="定型クイックボタン">
        {QUICK_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            className="quick-chat-btn"
            onClick={() => onSendQuick(preset)}
          >
            {preset}
          </button>
        ))}
      </div>

      <form className="chat-input-form" onSubmit={handleSubmit}>
        <input
          type="text"
          className="chat-text-input"
          placeholder="メッセージを入力..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={200}
        />
        <button
          type="submit"
          className="chat-send-btn"
          disabled={!input.trim()}
          aria-label="送信"
        >
          <Send size={16} />
          <span>送信</span>
        </button>
      </form>
    </section>
  );
};
