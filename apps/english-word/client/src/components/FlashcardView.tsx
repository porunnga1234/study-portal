import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  GitBranch,
  Layers,
  MessageSquareQuote,
  RotateCw,
  Scale,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { CefrLevel, PublicUser, TargetFilter, WordEntry, WordProgress } from '@shared/types';
import { api } from '../lib/api';
import { soundEngine, speakEnglish } from '../lib/audio';
import { triggerGrandEffect } from './GrandEffectsOverlay';

export type FlashcardField =
  | 'word'
  | 'phonetics'
  | 'cefr'
  | 'meta'
  | 'primaryMeaning'
  | 'allMeanings'
  | 'coreImage'
  | 'comparisons'
  | 'exampleEn'
  | 'exampleJa'
  | 'expressions'
  | 'notes'
  | 'etymology'
  | 'related';

interface FieldDef {
  id: FlashcardField;
  label: string;
}

const ALL_FIELDS: FieldDef[] = [
  { id: 'word', label: '英単語' },
  { id: 'phonetics', label: '発音記号 (IPA)' },
  { id: 'cefr', label: 'CEFR' },
  { id: 'meta', label: '番号・Part・カテゴリ' },
  { id: 'primaryMeaning', label: '第1義のみ' },
  { id: 'allMeanings', label: '全語義' },
  { id: 'coreImage', label: 'コアイメージ' },
  { id: 'comparisons', label: '類語比較' },
  { id: 'exampleEn', label: '例文 (英語)' },
  { id: 'exampleJa', label: '例文 (和訳)' },
  { id: 'expressions', label: '頻出表現' },
  { id: 'notes', label: '語法・注意' },
  { id: 'etymology', label: '語源分解' },
  { id: 'related', label: '派生語・関連語' },
];

const PRESETS: Array<{
  id: string;
  label: string;
  front: FlashcardField[];
  back: FlashcardField[];
}> = [
  {
    id: 'en_ja',
    label: '英→日スタンダード',
    front: ['meta', 'word', 'phonetics', 'cefr'],
    back: ['allMeanings', 'coreImage', 'exampleEn', 'exampleJa', 'expressions', 'etymology'],
  },
  {
    id: 'ja_en',
    label: '日→英アクティブ',
    front: ['meta', 'primaryMeaning', 'cefr'],
    back: ['word', 'phonetics', 'allMeanings', 'exampleEn', 'exampleJa', 'notes', 'related'],
  },
  {
    id: 'context',
    label: '例文・文脈重視',
    front: ['meta', 'exampleEn'],
    back: ['word', 'phonetics', 'allMeanings', 'exampleJa', 'coreImage'],
  },
  {
    id: 'etymology',
    label: '語源・コア特訓',
    front: ['meta', 'word', 'etymology'],
    back: ['allMeanings', 'coreImage', 'comparisons', 'related'],
  },
];

const STORAGE_KEY = 'leap_flashcard_fields_v1';

function loadSavedFields(): { front: FlashcardField[]; back: FlashcardField[] } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { front?: FlashcardField[]; back?: FlashcardField[] };
      if (Array.isArray(parsed.front) && Array.isArray(parsed.back)) {
        return { front: parsed.front, back: parsed.back };
      }
    }
  } catch {
    // ignore
  }
  return { front: PRESETS[0].front, back: PRESETS[0].back };
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface FlashcardViewProps {
  user: PublicUser;
  words: WordEntry[];
  parts: string[];
  progressMap: Record<number, WordProgress>;
  onProgressUpdated: (p: WordProgress) => void;
  onSelectMorpheme: (key: string) => void;
}

export const FlashcardView: React.FC<FlashcardViewProps> = ({
  user,
  words,
  parts,
  progressMap,
  onProgressUpdated,
  onSelectMorpheme,
}) => {
  const initial = useMemo(() => loadSavedFields(), []);
  const [frontFields, setFrontFields] = useState<FlashcardField[]>(initial.front);
  const [backFields, setBackFields] = useState<FlashcardField[]>(initial.back);
  const [showCustomize, setShowCustomize] = useState(true);

  // Deck filters
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(100);
  // 入力中は空文字を許容するため、表示用テキストを別に保持する
  const [rangeStartText, setRangeStartText] = useState('1');
  const [rangeEndText, setRangeEndText] = useState('100');
  const commitRange = (text: string, fallback: number, setNum: (n: number) => void, setText: (t: string) => void) => {
    const n = parseInt(text, 10);
    const clamped = Number.isNaN(n) ? fallback : Math.min(2300, Math.max(1, n));
    setNum(clamped);
    setText(String(clamped));
  };
  const [partFilter, setPartFilter] = useState('ALL');
  const [cefrFilter, setCefrFilter] = useState<'ALL' | CefrLevel>('ALL');
  const [targetFilter, setTargetFilter] = useState<TargetFilter>('all');
  const [autoSpeak, setAutoSpeak] = useState(false);

  // Deck state
  const [deck, setDeck] = useState<WordEntry[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ front: frontFields, back: backFields }));
    } catch {
      // ignore
    }
  }, [frontFields, backFields]);

  const filteredWords = useMemo(() => {
    return words.filter((w) => {
      if (w.id < rangeStart || w.id > rangeEnd) return false;
      if (partFilter !== 'ALL' && w.part !== partFilter) return false;
      if (cefrFilter !== 'ALL' && w.primaryCefr !== cefrFilter) return false;
      const prog = progressMap[w.id];
      const st = prog?.status ?? 'unstudied';
      if (targetFilter === 'unmastered' && st === 'mastered') return false;
      if (targetFilter === 'review' && !(prog?.needsReview || st === 'review')) return false;
      return true;
    });
  }, [words, rangeStart, rangeEnd, partFilter, cefrFilter, targetFilter, progressMap]);

  useEffect(() => {
    setDeck(filteredWords);
    setIndex(0);
    setFlipped(false);
  }, [filteredWords]);

  const currentWord = deck[index] ?? null;

  useEffect(() => {
    if (autoSpeak && currentWord && !flipped) {
      speakEnglish(currentWord.word);
    }
  }, [autoSpeak, currentWord, flipped]);

  const toggleField = (side: 'front' | 'back', field: FlashcardField) => {
    const setter = side === 'front' ? setFrontFields : setBackFields;
    setter((prev) => (prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]));
  };

  const applyPreset = (presetId: string) => {
    const p = PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setFrontFields(p.front);
    setBackFields(p.back);
    setFlipped(false);
  };

  const goPrev = useCallback(() => {
    if (deck.length === 0) return;
    setFlipped(false);
    setIndex((i) => (i > 0 ? i - 1 : deck.length - 1));
  }, [deck.length]);

  const goNext = useCallback(() => {
    if (deck.length === 0) return;
    setFlipped(false);
    setIndex((i) => (i + 1 < deck.length ? i + 1 : 0));
  }, [deck.length]);

  const handleGrade = useCallback(
    async (known: boolean) => {
      if (!currentWord) return;
      if (known) {
        soundEngine.playCorrect();
        triggerGrandEffect({ kind: 'correct' });
      } else {
        soundEngine.playWrong();
      }
      try {
        const res = await api.recordAnswer(currentWord.id, 'flashcard', known, 1500);
        onProgressUpdated(res.progress);
        if (known && res.progress.status === 'mastered') {
          soundEngine.playMastered();
          triggerGrandEffect({ kind: 'mastered', label: `MASTERED: ${currentWord.word.toUpperCase()}` });
        }
      } catch {
        // ignore
      }
      goNext();
    },
    [currentWord, onProgressUpdated, goNext]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'SELECT' || target?.tagName === 'TEXTAREA') return;
      if (!currentWord) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === '1') {
        e.preventDefault();
        handleGrade(true);
      } else if (e.key === '2') {
        e.preventDefault();
        handleGrade(false);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        speakEnglish(currentWord.word);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentWord, goNext, goPrev, handleGrade]);

  const renderCardFace = (word: WordEntry, fields: FlashcardField[]) => {
    const has = (f: FlashcardField) => fields.includes(f);
    const primary = word.meanings.find((m) => m.isPrimary) ?? word.meanings[0];

    if (fields.length === 0) {
      return (
        <div className="py-12 text-center text-xs text-slate-400">
          表示する要素が選択されていません。上のパネルから1つ以上選択してください。
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {has('meta') && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
              No.{String(word.id).padStart(4, '0')}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {word.part}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {word.category}
            </span>
          </div>
        )}

        {has('word') && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              {word.word}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                speakEnglish(word.word);
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-teal-600 shadow-sm transition hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-400"
              title="発音を再生 (R)"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
        )}

        {(has('phonetics') || has('cefr')) && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {has('phonetics') &&
              word.phonetics.map((p, i) => (
                <span key={i} className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {p.pos && <span className="mr-1 font-sans font-semibold">{p.pos}</span>}
                  {p.ipa}
                </span>
              ))}
            {has('phonetics') && word.pronunciationAlert && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                <AlertTriangle className="h-3 w-3" /> 発音注意
              </span>
            )}
            {has('cefr') && (
              <span className="rounded-md bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                CEFR {word.primaryCefr}
              </span>
            )}
          </div>
        )}

        {has('primaryMeaning') && !has('allMeanings') && primary && (
          <div className="rounded-xl border border-rose-200/80 bg-rose-50/60 px-4 py-3 text-center dark:border-rose-900/60 dark:bg-rose-950/30">
            {primary.pos && (
              <span className="mr-2 rounded bg-white px-1.5 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {primary.pos}
              </span>
            )}
            <span className="text-lg font-extrabold text-rose-900 dark:text-rose-200">{primary.text}</span>
          </div>
        )}

        {has('allMeanings') && (
          <div className="space-y-1.5 text-left">
            {word.meanings.map((m) => (
              <div
                key={m.index}
                className={`flex items-baseline gap-2 rounded-xl border px-3 py-2 text-sm ${
                  m.isPrimary
                    ? 'border-rose-200/90 bg-rose-50/60 font-bold text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200'
                    : 'border-slate-200/70 bg-slate-50/70 text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200'
                }`}
              >
                <span className="font-mono text-xs font-bold opacity-70">{m.index}.</span>
                {m.pos && <span className="text-xs font-semibold opacity-75">[{m.pos}]</span>}
                <span>{m.text}</span>
              </div>
            ))}
          </div>
        )}

        {has('coreImage') && word.coreImage && (
          <div className="rounded-xl border border-teal-200/80 bg-teal-50/60 p-3 text-left text-xs leading-relaxed text-slate-800 dark:border-teal-900/60 dark:bg-teal-950/30 dark:text-slate-200">
            <div className="mb-1 flex items-center gap-1.5 font-bold text-teal-800 dark:text-teal-300">
              <Compass className="h-3.5 w-3.5" /> コアイメージ
            </div>
            {word.coreImage}
          </div>
        )}

        {has('comparisons') && word.comparisons.length > 0 && (
          <div className="rounded-xl border border-sky-200/80 bg-sky-50/60 p-3 text-left text-xs leading-relaxed text-slate-800 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-slate-200">
            <div className="mb-1 flex items-center gap-1.5 font-bold text-sky-800 dark:text-sky-300">
              <Scale className="h-3.5 w-3.5" /> 類語比較
            </div>
            {word.comparisons.join(' / ')}
          </div>
        )}

        {(has('exampleEn') || has('exampleJa')) && word.examples.length > 0 && (
          <div className="space-y-2 text-left">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
              <MessageSquareQuote className="h-3.5 w-3.5 text-teal-600" /> 例文
            </div>
            {word.examples.slice(0, 2).map((ex, i) => (
              <div
                key={i}
                className="flex items-start justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="space-y-1 text-xs leading-relaxed">
                  {has('exampleEn') && (
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{ex.en}</p>
                  )}
                  {has('exampleJa') && ex.ja && (
                    <p className="text-slate-600 dark:text-slate-400">{ex.ja}</p>
                  )}
                </div>
                {has('exampleEn') && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakEnglish(ex.en);
                    }}
                    className="btn-ghost shrink-0 p-1"
                    title="例文を読み上げ"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-teal-600" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {has('expressions') && word.expressions.length > 0 && (
          <div className="surface-subtle p-3 text-left text-xs">
            <div className="mb-1.5 flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" /> 頻出表現
            </div>
            <div className="space-y-1">
              {word.expressions.map((exp, i) => (
                <div key={i}>
                  <span className="font-semibold text-slate-900 dark:text-white">{exp.en}</span>
                  <span className="ml-2 text-slate-500 dark:text-slate-400">{exp.ja}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {has('notes') && word.notes.length > 0 && (
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 text-left text-xs text-slate-800 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-slate-200">
            <div className="mb-1 flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" /> 語法・注意
            </div>
            {word.notes.join(' ')}
          </div>
        )}

        {has('etymology') && word.etymology && (
          <div className="surface-subtle p-3 text-left text-xs">
            <div className="mb-1 flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
              <GitBranch className="h-3.5 w-3.5 text-teal-600" /> 語源分解
            </div>
            <p className="text-slate-800 dark:text-slate-200">{word.etymology.breakdown}</p>
            {word.etymology.morphemes.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {word.etymology.morphemes.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectMorpheme(m.key);
                    }}
                    className="rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300"
                  >
                    {m.key} [{m.meaning}]
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {has('related') && word.related.length > 0 && (
          <div className="surface-subtle p-3 text-left text-xs">
            <div className="mb-1.5 flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
              <Layers className="h-3.5 w-3.5 text-sky-600" /> 派生語・関連語
            </div>
            <div className="flex flex-wrap gap-1.5">
              {word.related.map((r, i) => (
                <span
                  key={i}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 dark:border-slate-700 dark:bg-slate-900"
                >
                  <strong>{r.word}</strong> <span className="text-slate-500">{r.meaning}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            カスタム・フラッシュカード
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            表面・裏面に表示する学習要素を自由に選んで、自分専用の暗記カードを作成できます
          </p>
        </div>
        <button
          id="flashcard-toggle-customize"
          type="button"
          onClick={() => setShowCustomize((s) => !s)}
          className="btn-secondary px-3.5 py-2 text-xs"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          表示要素・範囲設定 ({showCustomize ? '閉じる' : '開く'})
        </button>
      </div>

      {/* Collapsible Customization & Deck Filter Panel */}
      {showCustomize && (
        <div className="surface-card space-y-4 p-5">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">プリセット:</span>
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-teal-950"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Front & Back Element Toggles */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="surface-subtle space-y-2 p-3.5">
              <div className="flex items-center justify-between text-xs font-bold text-teal-700 dark:text-teal-300">
                <span>表面（おもて）に表示する要素</span>
                <span className="tabular-nums">{frontFields.length}件選択中</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_FIELDS.map((f) => {
                  const active = frontFields.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      id={`fc-front-${f.id}`}
                      type="button"
                      onClick={() => toggleField('front', f.id)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="surface-subtle space-y-2 p-3.5">
              <div className="flex items-center justify-between text-xs font-bold text-sky-700 dark:text-sky-300">
                <span>裏面（うら）に表示する要素</span>
                <span className="tabular-nums">{backFields.length}件選択中</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_FIELDS.map((f) => {
                  const active = backFields.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      id={`fc-back-${f.id}`}
                      type="button"
                      onClick={() => toggleField('back', f.id)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Range & Filter Controls */}
          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500">No.</span>
              <input
                type="number"
                min={1}
                max={2300}
                value={rangeStartText}
                onChange={(e) => { setRangeStartText(e.target.value); const n = parseInt(e.target.value, 10); if (!Number.isNaN(n)) setRangeStart(Math.max(1, Math.min(2300, n))); }}
                onBlur={() => commitRange(rangeStartText, 1, setRangeStart, setRangeStartText)}
                className="input-field w-20 py-1.5 font-mono text-xs tabular-nums"
              />
              <span className="text-slate-400">〜</span>
              <input
                type="number"
                min={1}
                max={2300}
                value={rangeEndText}
                onChange={(e) => { setRangeEndText(e.target.value); const n = parseInt(e.target.value, 10); if (!Number.isNaN(n)) setRangeEnd(Math.max(1, Math.min(2300, n))); }}
                onBlur={() => commitRange(rangeEndText, 2300, setRangeEnd, setRangeEndText)}
                className="input-field w-20 py-1.5 font-mono text-xs tabular-nums"
              />
            </div>

            <select
              value={partFilter}
              onChange={(e) => setPartFilter(e.target.value)}
              className="input-field w-auto py-1.5 text-xs"
            >
              <option value="ALL">全Part</option>
              {parts.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={cefrFilter}
              onChange={(e) => setCefrFilter(e.target.value as 'ALL' | CefrLevel)}
              className="input-field w-auto py-1.5 text-xs"
            >
              <option value="ALL">全CEFR</option>
              {(['A1', 'A2', 'B1', 'B2', '未分類'] as CefrLevel[]).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={targetFilter}
              onChange={(e) => setTargetFilter(e.target.value as TargetFilter)}
              className="input-field w-auto py-1.5 text-xs"
            >
              <option value="all">すべて</option>
              <option value="unmastered">未習得のみ</option>
              <option value="review">要復習のみ</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setDeck((d) => shuffleArr(d));
                setIndex(0);
                setFlipped(false);
              }}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <Shuffle className="h-3.5 w-3.5" />
              シャッフル
            </button>

            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) => setAutoSpeak(e.target.checked)}
                className="h-3.5 w-3.5 rounded text-teal-600"
              />
              自動発音
            </label>
          </div>
        </div>
      )}

      {/* Card Stage */}
      {currentWord ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
            <span>
              カード {index + 1} / {deck.length}
            </span>
            <span>Space: めくる / 1: 覚えた / 2: 要復習 / ←→: 移動 / R: 音声</span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentWord.id}-${flipped ? 'back' : 'front'}`}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.38}
              onDragEnd={(_e, info) => {
                if (info.offset.x > 110 || info.velocity.x > 550) {
                  handleGrade(true);
                } else if (info.offset.x < -110 || info.velocity.x < -550) {
                  handleGrade(false);
                }
              }}
              initial={user.animationsEnabled ? { rotateX: 10, opacity: 0.45, scale: 0.98 } : false}
              animate={{ rotateX: 0, opacity: 1, scale: 1 }}
              exit={user.animationsEnabled ? { rotateX: -10, opacity: 0.45, scale: 0.98 } : undefined}
              transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
              onClick={() => setFlipped((f) => !f)}
              id="flashcard-active-card"
              className={`surface-card min-h-[240px] cursor-grab select-none p-5 transition hover:shadow-md active:cursor-grabbing sm:min-h-[300px] sm:p-8 ${
                flipped
                  ? 'border-sky-300/90 dark:border-sky-800'
                  : 'border-teal-300/90 dark:border-teal-800'
              }`}
            >
              <div className="mb-4 flex items-center justify-between">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                    flipped
                      ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                      : 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                  }`}
                >
                  {flipped ? 'BACK / 裏面' : 'FRONT / 表面'}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <RotateCw className="h-3 w-3" /> クリックまたは Space で裏返す
                </span>
              </div>

              {renderCardFace(currentWord, flipped ? backFields : frontFields)}
            </motion.div>
          </AnimatePresence>

          {/* Bottom Card Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={goPrev} className="btn-secondary px-4 py-2.5 text-xs">
              <ChevronLeft className="h-4 w-4" />
              前のカード
            </button>

            <div className="flex items-center gap-2.5">
              <button
                id="flashcard-review-btn"
                type="button"
                onClick={() => handleGrade(false)}
                className="btn-secondary border-rose-200 px-4 py-2.5 text-xs text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
              >
                <XCircle className="h-4 w-4" />
                要復習 [2]
              </button>
              <button
                id="flashcard-known-btn"
                type="button"
                onClick={() => handleGrade(true)}
                className="btn-primary px-5 py-2.5 text-xs"
              >
                <CheckCircle2 className="h-4 w-4" />
                覚えた [1]
              </button>
            </div>

            <button type="button" onClick={goNext} className="btn-secondary px-4 py-2.5 text-xs">
              次のカード
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="surface-card p-10 text-center text-sm text-slate-500">
          条件に一致する単語がありません。番号範囲やフィルタを広げてください。
        </div>
      )}
    </div>
  );
};
