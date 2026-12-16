import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  GitBranch,
  Layers,
  MessageSquareQuote,
  Scale,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { WordEntry, WordProgress } from '@shared/types';
import { speakEnglish } from '../lib/audio';

interface WordDetailCardProps {
  word: WordEntry;
  progress?: WordProgress;
  onSelectMorpheme?: (morphemeKey: string) => void;
  compact?: boolean;
}

function renderHighlightedText(text: string, highlight: string | null) {
  if (!highlight) return <span>{text}</span>;
  const idx = text.toLowerCase().indexOf(highlight.toLowerCase());
  if (idx === -1) return <span>{text}</span>;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + highlight.length);
  const after = text.slice(idx + highlight.length);
  return (
    <span>
      {before}
      <mark className="rounded bg-rose-100 px-1 py-0.5 font-semibold text-rose-800 dark:bg-rose-950/80 dark:text-rose-300">
        {match}
      </mark>
      {after}
    </span>
  );
}

const CEFR_COLORS: Record<string, string> = {
  A1: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300',
  A2: 'bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300',
  B1: 'bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300',
  B2: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300',
  未分類: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  mastered: { label: '習得済み', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
  learning: { label: '学習中', cls: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' },
  review: { label: '要復習', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
  unstudied: { label: '未学習', cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400' },
};

export const WordDetailCard: React.FC<WordDetailCardProps> = ({
  word,
  progress,
  onSelectMorpheme,
  compact = false,
}) => {
  const statusInfo = STATUS_BADGE[progress?.status ?? 'unstudied'];

  return (
    <div className={`space-y-4 ${compact ? 'text-sm' : ''}`}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
              No.{String(word.id).padStart(4, '0')}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {word.part}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {word.category}
            </span>
            <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${statusInfo.cls}`}>
              {statusInfo.label}
              {progress && progress.streak > 0 ? ` (${progress.streak}連続)` : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {word.word}
            </h3>
            <button
              type="button"
              onClick={() => speakEnglish(word.word)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-teal-600 shadow-sm transition hover:border-teal-300 hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-400 dark:hover:bg-slate-700"
              title="発音を再生 (R)"
            >
              <Volume2 className="h-4 w-4" />
            </button>
            {word.pronunciationAlert && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                発音注意
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {word.phonetics.map((p, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 dark:text-slate-300"
              >
                {p.pos && (
                  <span className="rounded bg-slate-200/70 px-1 py-0.5 font-sans text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {p.pos}
                  </span>
                )}
                <span>{p.ipa}</span>
              </span>
            ))}
          </div>
        </div>

        {/* CEFR Badges */}
        <div className="flex flex-wrap gap-1.5">
          {word.cefr.length > 0 ? (
            word.cefr.map((c, idx) => (
              <span
                key={idx}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                  CEFR_COLORS[c.level] ?? CEFR_COLORS['未分類']
                }`}
              >
                {c.pos && <span className="font-medium opacity-75">{c.pos}</span>}
                <span>CEFR {c.level}</span>
              </span>
            ))
          ) : (
            <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${CEFR_COLORS['未分類']}`}>
              CEFR 未分類
            </span>
          )}
        </div>
      </div>

      {/* Meanings */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <BookOpen className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
          語義
        </div>
        <div className="grid gap-2">
          {word.meanings.map((m) => (
            <div
              key={m.index}
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 ${
                m.isPrimary
                  ? 'border-rose-200/90 bg-rose-50/60 dark:border-rose-900/60 dark:bg-rose-950/25'
                  : 'border-slate-200/70 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50'
              }`}
            >
              <span
                className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                  m.isPrimary
                    ? 'bg-rose-600 text-white dark:bg-rose-500'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                }`}
              >
                {m.index}
              </span>
              <div className="flex flex-wrap items-baseline gap-2">
                {m.pos && (
                  <span className="rounded bg-white/90 px-1.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                    {m.pos}
                  </span>
                )}
                <span
                  className={`text-sm leading-relaxed ${
                    m.isPrimary
                      ? 'font-bold text-rose-900 dark:text-rose-200'
                      : 'font-medium text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {m.text}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Core Image & Comparisons */}
      {(word.coreImage || word.comparisons.length > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          {word.coreImage && (
            <div className="rounded-xl border border-teal-200/80 bg-teal-50/60 p-3.5 dark:border-teal-900/60 dark:bg-teal-950/25">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-300">
                <Compass className="h-3.5 w-3.5" />
                コアイメージ
              </div>
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">{word.coreImage}</p>
            </div>
          )}

          {word.comparisons.length > 0 && (
            <div className="rounded-xl border border-sky-200/80 bg-sky-50/60 p-3.5 dark:border-sky-900/60 dark:bg-sky-950/25">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-sky-800 dark:text-sky-300">
                <Scale className="h-3.5 w-3.5" />
                類語比較
              </div>
              <ul className="space-y-1 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {word.comparisons.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Examples */}
      {word.examples.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <MessageSquareQuote className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            例文 ({word.examples.length})
          </div>
          <div className="space-y-2">
            {word.examples.map((ex, i) => (
              <div
                key={i}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="space-y-1">
                  <p className="text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                    {ex.index !== null && (
                      <span className="mr-1.5 font-mono text-xs font-bold text-slate-400 tabular-nums">
                        ({ex.index})
                      </span>
                    )}
                    {renderHighlightedText(ex.en, ex.highlightEn)}
                  </p>
                  {ex.ja && (
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {renderHighlightedText(ex.ja, ex.highlightJa)}
                    </p>
                  )}
                  {ex.note && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{ex.note}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => speakEnglish(ex.en)}
                  className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-teal-300"
                  title="例文を読み上げ"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expressions & Notes */}
      {(word.expressions.length > 0 || word.notes.length > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          {word.expressions.length > 0 && (
            <div className="surface-subtle p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                頻出表現・コロケーション
              </div>
              <div className="space-y-2">
                {word.expressions.map((exp, i) => (
                  <div key={i} className="text-xs leading-relaxed">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{exp.en}</div>
                    <div className="text-slate-600 dark:text-slate-400">
                      {exp.ja}
                      {exp.note && <span className="ml-1.5 text-slate-500">({exp.note})</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {word.notes.length > 0 && (
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/20">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                語法・注意
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                {word.notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Etymology & Related */}
      {(word.etymology || word.related.length > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          {word.etymology && (
            <div className="surface-subtle p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <GitBranch className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                語源パーツ分解
              </div>
              <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                {word.etymology.breakdown}
              </p>
              {word.etymology.morphemes.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {word.etymology.morphemes.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => onSelectMorpheme?.(m.key)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition ${
                        onSelectMorpheme
                          ? 'cursor-pointer border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60'
                          : 'cursor-default border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <span className="font-mono">{m.key}</span>
                      <span className="font-normal opacity-80">[{m.meaning}]</span>
                    </button>
                  ))}
                </div>
              )}
              {word.etymology.note && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{word.etymology.note}</p>
              )}
            </div>
          )}

          {word.related.length > 0 && (
            <div className="surface-subtle p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Layers className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                派生語・関連語
              </div>
              <div className="flex flex-wrap gap-2">
                {word.related.map((rel, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => speakEnglish(rel.word)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs transition hover:border-sky-300 dark:border-slate-700 dark:bg-slate-900"
                    title="クリックで発音"
                  >
                    {rel.type && (
                      <span className="rounded bg-slate-100 px-1 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {rel.type}
                      </span>
                    )}
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{rel.word}</span>
                    {rel.meaning && <span className="text-slate-500 dark:text-slate-400">{rel.meaning}</span>}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
