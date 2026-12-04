import { useState, useEffect, useMemo, useRef } from 'react';
import { MessageSquare, Send, X, ChevronDown } from 'lucide-react';
import type { RoomChatMessage } from '../../types/room';

interface RoomChatProps {
  chatMap?: Record<string, RoomChatMessage>;
  playerId: string;
  onSendChat: (text: string) => Promise<void>;
  /** 'card' for Lobby/Result inline panel, 'floating' for BattleArena non-intrusive drawer */
  variant?: 'card' | 'floating';
}

const QUICK_PHRASES = [
  'よろしく！',
  'ナイス！',
  'おしい！',
  'もう一戦！',
  'ありがとう！',
];

function formatTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function RoomChat({
  chatMap,
  playerId,
  onSendChat,
  variant = 'card',
}: RoomChatProps) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [isOpen, setIsOpen] = useState(variant === 'card');
  const [unreadCount, setUnreadCount] = useState(0);

  const listRef = useRef<HTMLDivElement | null>(null);
  const lastSeenCountRef = useRef(0);

  const messages = useMemo(() => {
    if (!chatMap) return [];
    return Object.values(chatMap)
      .filter((m) => m && m.text)
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [chatMap]);

  // Track unread count when floating drawer is closed
  useEffect(() => {
    if (isOpen) {
      setUnreadCount(0);
      lastSeenCountRef.current = messages.length;
    } else if (messages.length > lastSeenCountRef.current) {
      setUnreadCount(messages.length - lastSeenCountRef.current);
    }
  }, [messages.length, isOpen]);

  // Auto-scroll to bottom on new messages when open
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages.length, isOpen]);

  const handleSend = async (msgText: string) => {
    const clean = msgText.trim();
    if (!clean || sending) return;
    setSending(true);
    try {
      await onSendChat(clean);
      setText('');
    } finally {
      setSending(false);
    }
  };

  const chatBody = (
    <div className="flex flex-col gap-3">
      {/* Message List */}
      <div
        ref={listRef}
        className={`space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/80 dark:bg-slate-950 dark:ring-slate-800 ${
          variant === 'floating' ? 'h-52' : 'h-48'
        }`}
      >
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400 dark:text-slate-500">
            まだメッセージはありません。挨拶してみましょう！
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.playerId === playerId;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="mb-0.5 flex items-center gap-1.5 px-1 text-[10px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold">{m.playerName}</span>
                  <span>{formatTime(m.timestamp)}</span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-xs leading-relaxed font-medium break-words ${
                    isMe
                      ? 'bg-sky-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                      : 'bg-white text-slate-800 shadow-xs ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:shadow-none dark:ring-slate-700'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Quick Phrases (No emojis per SPEC.md) */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PHRASES.map((phrase) => (
          <button
            key={phrase}
            type="button"
            disabled={sending}
            onClick={() => void handleSend(phrase)}
            className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-sky-50 hover:text-sky-700 hover:ring-sky-300 active:scale-95 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-cyan-500/20 dark:hover:text-cyan-200"
          >
            {phrase}
          </button>
        ))}
      </div>

      {/* Text Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend(text);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          maxLength={140}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="メッセージを入力..."
          className="min-w-0 flex-1 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 placeholder-slate-400 ring-1 ring-slate-200 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500 dark:ring-slate-800 dark:focus:bg-slate-950 dark:focus:ring-cyan-400"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-sky-500 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
          aria-label="送信"
        >
          <Send className="h-3.5 w-3.5" />
          <span>送信</span>
        </button>
      </form>
    </div>
  );

  if (variant === 'floating') {
    return (
      <>
        {/* Compact Floating Toggle Button (positioned above mobile fixed buzz bar) */}
        {!isOpen && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="fixed right-4 bottom-28 z-30 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-slate-800 shadow-lg ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95 sm:bottom-6 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:hover:bg-slate-800"
          >
            <MessageSquare className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
            <span>チャット</span>
            {unreadCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 font-mono text-[10px] font-extrabold text-white">
                {unreadCount}
              </span>
            )}
          </button>
        )}

        {/* Floating Drawer */}
        {isOpen && (
          <div className="animate-feedback-pop fixed right-3 bottom-28 z-40 w-[calc(100vw-1.5rem)] max-w-sm rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-slate-200 sm:right-6 sm:bottom-6 dark:bg-slate-900 dark:ring-slate-700">
            <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                <MessageSquare className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
                <span>ルームチャット</span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="チャットを閉じる"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {chatBody}
          </div>
        )}
      </>
    );
  }

  // 'card' inline variant (Lobby & Result)
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left"
      >
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <MessageSquare className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
          <span>ルームチャット</span>
          {messages.length > 0 && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {messages.length}
            </span>
          )}
        </h2>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {isOpen && <div className="mt-3">{chatBody}</div>}
    </section>
  );
}
