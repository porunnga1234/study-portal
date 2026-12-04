import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Delete, RotateCcw, Send, Keyboard, Check } from 'lucide-react';
import type { Question } from '../types/question';
import type { AnswerFormat } from '../types/room';
import { generatePanelTiles, seededShuffle } from '../lib/quizUtils';

interface AnswerInputAreaProps {
  question: Question;
  format: AnswerFormat;
  seed: string;
  disabled?: boolean;
  onSubmit: (answer: string) => void;
}

const TAP_DEBOUNCE_MS = 110;

export function AnswerInputArea({
  question,
  format,
  seed,
  disabled = false,
  onSubmit,
}: AnswerInputAreaProps) {
  const [textValue, setTextValue] = useState('');
  const [selectedEntries, setSelectedEntries] = useState<
    Array<{ tileId: string; char: string }>
  >([]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastTapAtRef = useRef<number>(0);

  useEffect(() => {
    setTextValue('');
    setSelectedEntries([]);
    lastTapAtRef.current = 0;
  }, [question.id, seed]);

  useEffect(() => {
    if (format === 'text' && !disabled) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
  }, [format, disabled, question.id, seed]);

  const shuffledChoices = useMemo(
    () => seededShuffle(question.choices, `${seed}-choices`),
    [question.choices, seed]
  );

  const panelBoard = useMemo(
    () => generatePanelTiles(question, `${seed}-panel`),
    [question, seed]
  );

  const targetLength = Array.from(question.panelAnswer).length;
  const assembledPanel = useMemo(
    () => selectedEntries.map((e) => e.char).join(''),
    [selectedEntries]
  );

  const handleBackspace = useCallback(() => {
    if (disabled) return;
    setSelectedEntries((prev) => prev.slice(0, -1));
  }, [disabled]);

  const handleClear = useCallback(() => {
    if (disabled) return;
    setSelectedEntries([]);
  }, [disabled]);

  const handleConfirmPanel = useCallback(() => {
    if (disabled || !assembledPanel.trim()) return;
    onSubmit(assembledPanel);
  }, [disabled, assembledPanel, onSubmit]);

  useEffect(() => {
    if (disabled) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229 || e.repeat) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (format === 'choice4') {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx !== -1 && shuffledChoices[idx]) {
          e.preventDefault();
          onSubmit(shuffledChoices[idx]);
        }
        return;
      }

      if (format === 'panel') {
        if (e.key === 'Backspace') {
          e.preventDefault();
          handleBackspace();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          handleClear();
        } else if (e.key === 'Enter' && assembledPanel.length > 0) {
          e.preventDefault();
          handleConfirmPanel();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    format,
    disabled,
    shuffledChoices,
    onSubmit,
    handleBackspace,
    handleClear,
    handleConfirmPanel,
    assembledPanel,
  ]);

  const handleTileClick = (tileId: string, char: string) => {
    if (disabled) return;
    const now = performance.now();
    if (now - lastTapAtRef.current < TAP_DEBOUNCE_MS) return;
    lastTapAtRef.current = now;

    if (selectedEntries.length >= targetLength) return;

    if (!panelBoard.reusable) {
      const alreadyUsed = selectedEntries.some((e) => e.tileId === tileId);
      if (alreadyUsed) return;
    }

    setSelectedEntries((prev) => [...prev, { tileId, char }]);
  };

  const handleSlotClick = (slotIndex: number) => {
    if (disabled) return;
    if (slotIndex < selectedEntries.length) {
      setSelectedEntries((prev) => prev.slice(0, slotIndex));
    }
  };

  if (format === 'choice4') {
    return (
      <div className="animate-fade-slide-up space-y-2.5">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>4択から解答を選択</span>
          <span className="hidden items-center gap-1 sm:inline-flex">
            <Keyboard className="h-3.5 w-3.5" />
            キー 1〜4 で即答
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {shuffledChoices.map((choice, idx) => (
            <button
              key={choice}
              type="button"
              disabled={disabled}
              onClick={() => onSubmit(choice)}
              className="group touch-manipulation select-none flex min-h-[54px] items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-800 shadow-xs ring-1 ring-slate-200 transition hover:bg-sky-50 hover:text-sky-900 hover:ring-sky-400 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:text-base dark:bg-slate-800/90 dark:text-slate-100 dark:shadow-none dark:ring-slate-700/80 dark:hover:bg-cyan-500/15 dark:hover:text-cyan-100 dark:hover:ring-cyan-400/60"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white font-mono text-xs font-bold text-sky-600 ring-1 ring-slate-200 group-hover:bg-sky-600 group-hover:text-white group-hover:ring-sky-600 dark:bg-slate-900 dark:text-cyan-400 dark:ring-slate-700 dark:group-hover:bg-cyan-500 dark:group-hover:text-slate-950 dark:group-hover:ring-cyan-400">
                {idx + 1}
              </span>
              <span className="leading-snug">{choice}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (format === 'panel') {
    const isComplete = selectedEntries.length === targetLength;
    const isLong = targetLength > 12;

    return (
      <div className="animate-fade-slide-up space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span>
              文字パネル（{selectedEntries.length} / {targetLength}文字）
            </span>
            {panelBoard.reusable && (
              <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 ring-1 ring-sky-200 dark:bg-slate-800 dark:text-cyan-300 dark:ring-0">
                長文モード・重複入力可
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={disabled || selectedEntries.length === 0}
              onClick={handleBackspace}
              className="touch-manipulation select-none inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-200 active:scale-95 disabled:opacity-40 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700"
              title="1文字戻す (Backspace)"
            >
              <Delete className="h-3.5 w-3.5" />
              <span>1文字戻す</span>
            </button>
            <button
              type="button"
              disabled={disabled || selectedEntries.length === 0}
              onClick={handleClear}
              className="touch-manipulation select-none inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-200 active:scale-95 disabled:opacity-40 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700"
              title="すべてクリア (Esc)"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>クリア</span>
            </button>
          </div>
        </div>

        {/* Interactive Answer Slots */}
        <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 dark:bg-slate-950/90 dark:ring-slate-800">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {Array.from({ length: targetLength }).map((_, idx) => {
              const entry = selectedEntries[idx];
              const isCurrent = idx === selectedEntries.length;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={disabled || !entry}
                  onClick={() => handleSlotClick(idx)}
                  title={entry ? 'タップしてここから修正' : undefined}
                  className={`touch-manipulation select-none flex items-center justify-center rounded-lg font-mono font-bold transition ${
                    isLong ? 'h-8 w-8 text-sm' : 'h-10 w-10 text-base'
                  } ${
                    entry
                      ? 'bg-sky-100 text-sky-900 ring-1 ring-sky-400 hover:bg-rose-100 hover:text-rose-800 hover:ring-rose-400 dark:bg-cyan-500/20 dark:text-cyan-200 dark:ring-cyan-400/60 dark:hover:bg-rose-500/20 dark:hover:text-rose-200 dark:hover:ring-rose-400/60'
                      : isCurrent
                        ? 'bg-white text-slate-400 ring-2 ring-sky-500 dark:bg-slate-900 dark:text-slate-500 dark:ring-cyan-500/60'
                        : 'bg-white/70 text-slate-300 ring-1 ring-slate-200 dark:bg-slate-900/70 dark:text-slate-600 dark:ring-slate-800'
                  }`}
                >
                  {entry ? entry.char : '・'}
                </button>
              );
            })}
          </div>
          {selectedEntries.length > 0 && (
            <p className="text-center text-[11px] text-slate-500">
              入力済みの枠をタップすると、その位置からやり直せます（誤タップ防止）
            </p>
          )}
        </div>

        {/* Spacious Character Tiles */}
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
          {panelBoard.tiles.map((tile) => {
            const used =
              !panelBoard.reusable &&
              selectedEntries.some((e) => e.tileId === tile.id);
            const full = selectedEntries.length >= targetLength;
            return (
              <button
                key={tile.id}
                type="button"
                disabled={disabled || used || full}
                onClick={() => handleTileClick(tile.id, tile.char)}
                className={`touch-manipulation select-none flex min-h-[52px] items-center justify-center rounded-xl text-lg font-bold shadow-xs transition active:scale-95 ${
                  used
                    ? 'bg-slate-100 text-slate-300 shadow-none ring-1 ring-slate-200/60 dark:bg-slate-900/40 dark:text-slate-600 dark:ring-slate-800/60'
                    : full
                      ? 'bg-slate-100 text-slate-400 shadow-none ring-1 ring-slate-200 dark:bg-slate-900/60 dark:text-slate-500 dark:ring-slate-800'
                      : 'bg-white text-slate-900 ring-1 ring-slate-200 hover:bg-sky-50 hover:text-sky-800 hover:ring-sky-400 dark:bg-slate-800 dark:text-slate-100 dark:shadow-none dark:ring-slate-700 dark:hover:bg-cyan-500/20 dark:hover:text-cyan-200 dark:hover:ring-cyan-400/50'
                }`}
              >
                {tile.char}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="hidden items-center gap-1.5 text-[11px] text-slate-500 sm:inline-flex">
            <Keyboard className="h-3.5 w-3.5" />
            Backspace: 1文字戻す / Esc: クリア / Enter: 確定
          </span>
          <button
            type="button"
            disabled={disabled || selectedEntries.length === 0}
            onClick={handleConfirmPanel}
            className={`touch-manipulation select-none inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 sm:w-auto dark:disabled:bg-slate-800 dark:disabled:text-slate-500 ${
              isComplete
                ? 'bg-sky-600 text-white shadow-sm hover:bg-sky-500 dark:bg-cyan-500 dark:text-slate-950 dark:shadow-lg dark:shadow-cyan-500/20 dark:hover:bg-cyan-400'
                : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-700'
            }`}
          >
            {isComplete ? (
              <>
                <Check className="h-4 w-4" />
                <span>解答を確定する（Enter）</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>入力途中で解答する</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled && textValue.trim()) {
          onSubmit(textValue.trim());
        }
      }}
      className="animate-fade-slide-up space-y-2.5"
    >
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
        用語を入力して Enter で送信（漢字・ひらがな・別表記に対応）
      </label>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={textValue}
          disabled={disabled}
          onChange={(e) => setTextValue(e.target.value)}
          placeholder="解答を入力..."
          autoComplete="off"
          enterKeyHint="send"
          className="min-w-0 flex-1 rounded-xl bg-slate-50 px-4 py-3 text-base font-medium text-slate-900 placeholder-slate-400 ring-1 ring-slate-200 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500 dark:ring-slate-700 dark:focus:bg-slate-950 dark:focus:ring-cyan-400"
        />
        <button
          type="submit"
          disabled={disabled || !textValue.trim()}
          className="touch-manipulation select-none inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
        >
          <Send className="h-4 w-4" />
          <span>送信</span>
        </button>
      </div>
    </form>
  );
}
