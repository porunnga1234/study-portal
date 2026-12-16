import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Flame,
  HelpCircle,
  Info,
  Keyboard,
  Play,
  RotateCcw,
  Settings2,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import type {
  CefrLevel,
  MeaningScope,
  PublicUser,
  QuizMode,
  TargetFilter,
  WordEntry,
  WordProgress,
} from '@shared/types';
import { api } from '../lib/api';
import { soundEngine, speakEnglish } from '../lib/audio';
import { triggerGrandEffect } from './GrandEffectsOverlay';
import { WordDetailCard } from './WordDetailCard';

export interface QuizPreset {
  rangeStart?: number;
  rangeEnd?: number;
  targetFilter?: TargetFilter;
  autoStart?: boolean;
}

interface QuizViewProps {
  user: PublicUser;
  words: WordEntry[];
  parts: string[];
  categories: string[];
  progressMap: Record<number, WordProgress>;
  preset: QuizPreset | null;
  onPresetConsumed: () => void;
  onProgressUpdated: (p: WordProgress) => void;
  onSelectMorpheme: (key: string) => void;
}

interface QuizChoice {
  id: string;
  label: string;
  word: WordEntry;
  meaningText: string;
}

interface QuizQuestion {
  word: WordEntry;
  mode: QuizMode;
  prompt: string;
  subPrompt: string | null;
  answerText: string; // canonical answer for typing
  correctChoiceId: string;
  choices: QuizChoice[];
  pronounceText: string | null;
}

function shuffle<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

function pickMeaning(word: WordEntry, scope: MeaningScope): string {
  if (scope === 'primary') {
    const p = word.meanings.find((m) => m.isPrimary) ?? word.meanings[0];
    return p?.text ?? '';
  }
  if (scope === 'secondary') {
    const secs = word.meanings.filter((m) => !m.isPrimary && m.index > 1);
    if (secs.length > 0) return secs[Math.floor(Math.random() * secs.length)].text;
    return word.meanings[word.meanings.length - 1]?.text ?? '';
  }
  return word.meanings[Math.floor(Math.random() * word.meanings.length)]?.text ?? '';
}

function blankTarget(sentence: string, target: string): string {
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(escaped, 'i');
  return re.test(sentence) ? sentence.replace(re, '______') : sentence;
}

const MODE_OPTIONS: Array<{ id: QuizMode; label: string; desc: string }> = [
  { id: 'en_to_ja', label: '英語 → 日本語 (4択)', desc: '見出し語から意味を選ぶ' },
  { id: 'ja_to_en', label: '日本語 → 英語 (4択)', desc: '意味から英単語を選ぶ' },
  { id: 'typing', label: '英語タイピング', desc: 'スペル入力・1文字ヒント付き' },
  { id: 'cloze_choice', label: '例文穴埋め (4択)', desc: '文脈の空欄を4択で解答' },
  { id: 'cloze_typing', label: '例文穴埋め (タイピング)', desc: '文脈の空欄をキーボード入力' },
  { id: 'expression', label: '頻出表現・語法ドリル', desc: 'コロケーションから出題' },
];

const CEFR_ALL: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', '未分類'];

export const QuizView: React.FC<QuizViewProps> = ({
  user,
  words,
  parts,
  categories,
  progressMap,
  preset,
  onPresetConsumed,
  onProgressUpdated,
  onSelectMorpheme,
}) => {
  // Config state
  const [mode, setMode] = useState<QuizMode>('en_to_ja');
  const [meaningScope, setMeaningScope] = useState<MeaningScope>('primary');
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
  const [selectedPart, setSelectedPart] = useState<string>('ALL');
  const [selectedCefrs, setSelectedCefrs] = useState<CefrLevel[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [targetFilter, setTargetFilter] = useState<TargetFilter>('all');
  const [questionCount, setQuestionCount] = useState<number>(10); // 0 = all
  const [shuffleOn, setShuffleOn] = useState(true);
  const [autoSpeak, setAutoSpeak] = useState(false);

  // Active session state
  const [stage, setStage] = useState<'setup' | 'playing' | 'summary'>('setup');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [hintCount, setHintCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [sessionResults, setSessionResults] = useState<Array<{ word: WordEntry; isCorrect: boolean }>>([]);
  const [modalWord, setModalWord] = useState<WordEntry | null>(null);
  const questionStartRef = useRef<number>(Date.now());
  const typingInputRef = useRef<HTMLInputElement>(null);

  const filteredPool = useMemo(() => {
    return words.filter((w) => {
      if (w.id < rangeStart || w.id > rangeEnd) return false;
      if (selectedPart !== 'ALL' && w.part !== selectedPart) return false;
      if (selectedCefrs.length > 0 && !selectedCefrs.includes(w.primaryCefr)) return false;
      if (selectedCategory !== 'ALL' && w.category !== selectedCategory) return false;

      const prog = progressMap[w.id];
      const st = prog?.status ?? 'unstudied';
      if (targetFilter === 'unmastered' && st === 'mastered') return false;
      if (targetFilter === 'review' && !(prog?.needsReview || st === 'review')) return false;

      if (meaningScope === 'secondary' && w.meanings.length < 2) return false;
      if ((mode === 'cloze_choice' || mode === 'cloze_typing') && w.examples.length === 0) return false;
      if (mode === 'expression' && w.expressions.length === 0) return false;
      return true;
    });
  }, [words, rangeStart, rangeEnd, selectedPart, selectedCefrs, selectedCategory, targetFilter, progressMap, meaningScope, mode]);

  const startSession = useCallback(
    (overridePool?: WordEntry[]) => {
      const pool = overridePool ?? filteredPool;
      if (pool.length === 0) return;

      const ordered = shuffleOn ? shuffle(pool) : [...pool];
      const sliced = questionCount === 0 ? ordered : ordered.slice(0, questionCount);
      const distractorBase = words.length >= 20 ? words : pool;

      const built: QuizQuestion[] = sliced.map((word) => {
        const meaning = pickMeaning(word, meaningScope);
        const distractors = shuffle(distractorBase.filter((d) => d.id !== word.id)).slice(0, 3);

        if (mode === 'en_to_ja') {
          const choices = shuffle([
            { id: `w_${word.id}`, label: meaning, word, meaningText: meaning },
            ...distractors.map((d) => {
              const dm = pickMeaning(d, meaningScope);
              return { id: `w_${d.id}`, label: dm, word: d, meaningText: dm };
            }),
          ]);
          return {
            word,
            mode,
            prompt: word.word,
            subPrompt: word.phonetics[0]?.ipa ?? null,
            answerText: meaning,
            correctChoiceId: `w_${word.id}`,
            choices,
            pronounceText: word.word,
          };
        }

        if (mode === 'ja_to_en') {
          const choices = shuffle([
            { id: `w_${word.id}`, label: word.word, word, meaningText: meaning },
            ...distractors.map((d) => ({
              id: `w_${d.id}`,
              label: d.word,
              word: d,
              meaningText: pickMeaning(d, meaningScope),
            })),
          ]);
          return {
            word,
            mode,
            prompt: meaning,
            subPrompt: word.meanings[0]?.pos ? `品詞: ${word.meanings[0].pos}` : null,
            answerText: word.word,
            correctChoiceId: `w_${word.id}`,
            choices,
            pronounceText: null,
          };
        }

        if (mode === 'typing') {
          return {
            word,
            mode,
            prompt: meaning,
            subPrompt: word.meanings[0]?.pos ? `品詞: ${word.meanings[0].pos}` : null,
            answerText: word.word,
            correctChoiceId: word.word.toLowerCase(),
            choices: [],
            pronounceText: null,
          };
        }

        if (mode === 'cloze_choice' || mode === 'cloze_typing') {
          const ex = word.examples.find((e) => e.highlightEn) ?? word.examples[0];
          const target = ex?.highlightEn || word.word;
          const blanked = ex ? blankTarget(ex.en, target) : `______ (${meaning})`;
          const choices =
            mode === 'cloze_choice'
              ? shuffle([
                  { id: `w_${word.id}`, label: target, word, meaningText: meaning },
                  ...distractors.map((d) => ({
                    id: `w_${d.id}`,
                    label: d.word,
                    word: d,
                    meaningText: pickMeaning(d, 'primary'),
                  })),
                ])
              : [];
          return {
            word,
            mode,
            prompt: blanked,
            subPrompt: ex?.ja || meaning,
            answerText: target,
            correctChoiceId: `w_${word.id}`,
            choices,
            pronounceText: null,
          };
        }

        // expression drill
        const exp = word.expressions[Math.floor(Math.random() * word.expressions.length)];
        const exprDistractors = shuffle(
          words.filter((d) => d.id !== word.id && d.expressions.length > 0)
        ).slice(0, 3);
        const choices = shuffle([
          { id: `w_${word.id}`, label: exp.ja || meaning, word, meaningText: exp.ja || meaning },
          ...exprDistractors.map((d) => {
            const de = d.expressions[0];
            return {
              id: `w_${d.id}`,
              label: de.ja || pickMeaning(d, 'primary'),
              word: d,
              meaningText: `${de.en}: ${de.ja}`,
            };
          }),
        ]);
        return {
          word,
          mode,
          prompt: exp.en,
          subPrompt: `見出し語: ${word.word}`,
          answerText: exp.ja || meaning,
          correctChoiceId: `w_${word.id}`,
          choices,
          pronounceText: exp.en.replace(/[～()\[\]]/g, ''),
        };
      });

      setQuestions(built);
      setCurrentIdx(0);
      setAnswered(false);
      setSelectedChoiceId(null);
      setIsCorrect(false);
      setTypedInput('');
      setHintCount(0);
      setCombo(0);
      setSessionResults([]);
      questionStartRef.current = Date.now();
      setStage('playing');
    },
    [filteredPool, shuffleOn, questionCount, words, meaningScope, mode]
  );

  // Apply external preset from Dashboard heatmap / quick review button
  useEffect(() => {
    if (!preset) return;
    if (preset.rangeStart !== undefined) { setRangeStart(preset.rangeStart); setRangeStartText(String(preset.rangeStart)); }
    if (preset.rangeEnd !== undefined) { setRangeEnd(preset.rangeEnd); setRangeEndText(String(preset.rangeEnd)); }
    if (preset.targetFilter !== undefined) {
      setTargetFilter(preset.targetFilter);
      if (preset.targetFilter === 'review') {
        setRangeStart(1);
        setRangeEnd(words.length || 2300);
        setSelectedPart('ALL');
        setSelectedCefrs([]);
        setSelectedCategory('ALL');
      }
    }
    if (preset.autoStart && preset.targetFilter === 'review') {
      const reviewPool = words.filter((w) => {
        const p = progressMap[w.id];
        return p?.needsReview || p?.status === 'review';
      });
      if (reviewPool.length > 0) {
        startSession(reviewPool);
      }
    }
    onPresetConsumed();
  }, [preset, words, progressMap, startSession, onPresetConsumed]);

  const currentQ = questions[currentIdx];

  useEffect(() => {
    if (stage !== 'playing' || !currentQ) return;
    questionStartRef.current = Date.now();
    if (autoSpeak && currentQ.pronounceText) {
      speakEnglish(currentQ.pronounceText);
    }
    if ((currentQ.mode === 'typing' || currentQ.mode === 'cloze_typing') && !answered) {
      setTimeout(() => typingInputRef.current?.focus(), 60);
    }
  }, [stage, currentIdx, currentQ, autoSpeak, answered]);

  const submitResult = useCallback(
    async (correct: boolean, choiceId: string | null) => {
      if (!currentQ || answered) return;
      const elapsed = Date.now() - questionStartRef.current;
      setAnswered(true);
      setSelectedChoiceId(choiceId);
      setIsCorrect(correct);
      setSessionResults((prev) => [...prev, { word: currentQ.word, isCorrect: correct }]);

      if (correct) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setBurstKey((k) => k + 1);
        if (nextCombo >= 3) {
          soundEngine.playCombo(nextCombo);
          triggerGrandEffect({ kind: 'combo', combo: nextCombo });
        } else {
          soundEngine.playCorrect();
          triggerGrandEffect({ kind: 'correct' });
        }
      } else {
        setCombo(0);
        soundEngine.playWrong();
      }

      if (autoSpeak) {
        speakEnglish(currentQ.word.word);
      }

      try {
        const res = await api.recordAnswer(currentQ.word.id, currentQ.mode, correct, elapsed);
        onProgressUpdated(res.progress);
        if (correct && res.progress.status === 'mastered') {
          soundEngine.playMastered();
          triggerGrandEffect({ kind: 'mastered', label: `MASTERED: ${currentQ.word.word.toUpperCase()}` });
        }
      } catch {
        // ignore network error
      }
    },
    [currentQ, answered, combo, autoSpeak, onProgressUpdated]
  );

  const handleTypingSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentQ || answered) return;
    const normalizedInput = typedInput.trim().toLowerCase();
    const normalizedAns = currentQ.answerText.trim().toLowerCase();
    const altAns = currentQ.word.word.trim().toLowerCase();
    submitResult(normalizedInput === normalizedAns || normalizedInput === altAns, null);
  };

  const handleNext = useCallback(() => {
    if (!answered) return;
    if (currentIdx + 1 >= questions.length) {
      setStage('summary');
    } else {
      setCurrentIdx((i) => i + 1);
      setAnswered(false);
      setSelectedChoiceId(null);
      setIsCorrect(false);
      setTypedInput('');
      setHintCount(0);
    }
  }, [answered, currentIdx, questions.length]);

  // Keyboard shortcuts: 1-4, 0 (わからない), Enter (次へ), R (音声再生)
  useEffect(() => {
    if (stage !== 'playing' || !currentQ || modalWord) return;
    const isTypingMode = currentQ.mode === 'typing' || currentQ.mode === 'cloze_typing';

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === 'Enter' && answered) {
        e.preventDefault();
        handleNext();
        return;
      }

      if ((e.key === 'r' || e.key === 'R') && (!inInput || answered)) {
        e.preventDefault();
        speakEnglish(currentQ.word.word);
        return;
      }

      if (answered || isTypingMode || inInput) return;

      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const ch = currentQ.choices[idx];
        if (ch) {
          e.preventDefault();
          submitResult(ch.id === currentQ.correctChoiceId, ch.id);
        }
      } else if (e.key === '0') {
        e.preventDefault();
        submitResult(false, '__unknown__');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, currentQ, answered, modalWord, handleNext, submitResult]);

  const toggleCefr = (level: CefrLevel) => {
    setSelectedCefrs((prev) =>
      prev.includes(level) ? prev.filter((l) => l !== level) : [...prev, level]
    );
  };

  const applyPartPreset = (part: string) => {
    setSelectedPart(part);
    if (part === 'ALL') {
      setRangeStart(1);
      setRangeEnd(words.length || 2300);
    } else {
      const partWords = words.filter((w) => w.part === part);
      if (partWords.length > 0) {
        setRangeStart(partWords[0].id);
        setRangeEnd(partWords[partWords.length - 1].id);
      }
    }
  };

  // ==================== SETUP SCREEN ====================
  if (stage === 'setup') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">ソロ学習クイズ設定</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              出題形式・語義・範囲・CEFRを自由に組み合わせて特訓できます
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold tabular-nums dark:border-slate-800 dark:bg-slate-900">
            <span className="text-slate-500 dark:text-slate-400">該当単語数:</span>
            <span className="text-base font-extrabold text-teal-600 dark:text-teal-400">
              {filteredPool.length.toLocaleString()}
            </span>
            <span className="text-slate-500 dark:text-slate-400">語</span>
          </div>
        </div>

        {/* Mode Selection */}
        <div className="surface-card p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Settings2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            出題形式（5モード＋穴埋め切替）
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {MODE_OPTIONS.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  id={`quiz-mode-${m.id}`}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20 dark:border-teal-400 dark:bg-teal-950/50'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-slate-700'
                  }`}
                >
                  <div className={`text-sm font-bold ${active ? 'text-teal-800 dark:text-teal-200' : 'text-slate-800 dark:text-slate-200'}`}>
                    {m.label}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{m.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scope, Range & Filters */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="surface-card space-y-5 p-5 lg:col-span-7">
            {/* Meaning Scope */}
            <div>
              <div className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">出題する語義</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'primary' as MeaningScope, label: '第1義のみ' },
                  { id: 'secondary' as MeaningScope, label: '第2義以降 (多義語)' },
                  { id: 'all' as MeaningScope, label: '全語義ランダム' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMeaningScope(opt.id)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      meaningScope === opt.id
                        ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Range + Part Presets */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">番号範囲・Partプリセット</div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">No.</span>
                <input
                  type="number"
                  min={1}
                  max={2300}
                  value={rangeStartText}
                  onChange={(e) => { setRangeStartText(e.target.value); const n = parseInt(e.target.value, 10); if (!Number.isNaN(n)) setRangeStart(Math.max(1, Math.min(2300, n))); }}
                  onBlur={() => commitRange(rangeStartText, 1, setRangeStart, setRangeStartText)}
                  className="input-field w-24 py-1.5 font-mono text-xs tabular-nums"
                />
                <span className="text-xs text-slate-500">〜</span>
                <input
                  type="number"
                  min={1}
                  max={2300}
                  value={rangeEndText}
                  onChange={(e) => { setRangeEndText(e.target.value); const n = parseInt(e.target.value, 10); if (!Number.isNaN(n)) setRangeEnd(Math.max(1, Math.min(2300, n))); }}
                  onBlur={() => commitRange(rangeEndText, 2300, setRangeEnd, setRangeEndText)}
                  className="input-field w-24 py-1.5 font-mono text-xs tabular-nums"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['ALL', ...parts].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => applyPartPreset(p)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      selectedPart === p
                        ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {p === 'ALL' ? '全Part' : p}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  [1, 100],
                  [101, 200],
                  [201, 300],
                  [301, 400],
                  [401, 600],
                  [601, 1000],
                  [1001, 1400],
                  [1401, 2000],
                  [2001, 2300],
                ].map(([s, e]) => (
                  <button
                    key={`${s}-${e}`}
                    type="button"
                    onClick={() => {
                      setSelectedPart('ALL');
                      setRangeStart(s);
                      setRangeEnd(e);
                    }}
                    className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-[11px] font-medium text-slate-600 tabular-nums transition hover:bg-teal-100 hover:text-teal-800 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-teal-950 dark:hover:text-teal-300"
                  >
                    {s}-{e}
                  </button>
                ))}
              </div>
            </div>

            {/* CEFR & Category */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                  CEFRレベル（複数選択可）
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CEFR_ALL.map((lv) => {
                    const active = selectedCefrs.includes(lv);
                    return (
                      <button
                        key={lv}
                        type="button"
                        onClick={() => toggleCefr(lv)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          active
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {lv}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">テーマカテゴリ</div>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="input-field py-2 text-xs"
                >
                  <option value="ALL">すべてのカテゴリ</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Right Config Column */}
          <div className="surface-card flex flex-col justify-between space-y-5 p-5 lg:col-span-5">
            <div className="space-y-5">
              <div>
                <div className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">対象フィルタ</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'all' as TargetFilter, label: 'すべて' },
                    { id: 'unmastered' as TargetFilter, label: '未習得のみ' },
                    { id: 'review' as TargetFilter, label: '要復習のみ' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTargetFilter(f.id)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                        targetFilter === f.id
                          ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                          : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">出題問題数</div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {[5, 10, 20, 30, 50, 0].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setQuestionCount(n)}
                      className={`rounded-xl border py-2 text-xs font-bold tabular-nums transition ${
                        questionCount === n
                          ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                          : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {n === 0 ? '全問' : `${n}問`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={shuffleOn}
                    onChange={(e) => setShuffleOn(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  出題をシャッフル
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={autoSpeak}
                    onChange={(e) => setAutoSpeak(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  英単語を自動発音
                </label>
              </div>
            </div>

            <button
              id="quiz-start-btn"
              type="button"
              disabled={filteredPool.length === 0}
              onClick={() => startSession()}
              className="btn-primary w-full py-3.5 text-sm"
            >
              <Play className="h-4 w-4" />
              クイズを開始する（{Math.min(filteredPool.length, questionCount || filteredPool.length)}問）
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== SUMMARY SCREEN ====================
  if (stage === 'summary') {
    const correctCount = sessionResults.filter((r) => r.isCorrect).length;
    const pct = sessionResults.length > 0 ? Math.round((correctCount / sessionResults.length) * 100) : 0;
    const wrongWords = sessionResults.filter((r) => !r.isCorrect).map((r) => r.word);

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="surface-card p-6 text-center sm:p-8">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
            <Sparkles className="h-7 w-7" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">セッション完了</h2>
          <div className="mt-4 flex justify-center gap-8 tabular-nums">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">正解数</div>
              <div className="text-3xl font-extrabold text-teal-600 dark:text-teal-400">
                {correctCount} / {sessionResults.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">正答率</div>
              <div className="text-3xl font-extrabold text-sky-600 dark:text-sky-400">{pct}%</div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {wrongWords.length > 0 && (
              <button
                type="button"
                onClick={() => startSession(wrongWords)}
                className="btn-primary bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:text-white"
              >
                <RotateCcw className="h-4 w-4" />
                間違えた {wrongWords.length} 語だけ復習
              </button>
            )}
            <button type="button" onClick={() => startSession()} className="btn-primary">
              <Play className="h-4 w-4" />
              同じ設定でもう一度
            </button>
            <button type="button" onClick={() => setStage('setup')} className="btn-secondary">
              設定に戻る
            </button>
          </div>
        </div>

        <div className="surface-card p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">出題単語一覧</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sessionResults.map((item, i) => (
              <div key={i} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex items-center gap-3">
                  {item.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  )}
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {String(item.word.id).padStart(4, '0')}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">{item.word.word}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {item.word.meanings[0]?.text}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakEnglish(item.word.word)}
                    className="btn-ghost p-1.5"
                    title="音声再生"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalWord(item.word)}
                    className="btn-ghost px-2 py-1 text-xs"
                  >
                    詳細
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== PLAYING SCREEN ====================
  if (!currentQ) return null;
  const isTypingMode = currentQ.mode === 'typing' || currentQ.mode === 'cloze_typing';
  const progressPct = ((currentIdx + (answered ? 1 : 0)) / questions.length) * 100;
  const hintPreview =
    hintCount > 0
      ? currentQ.answerText.slice(0, hintCount) +
        '•'.repeat(Math.max(0, currentQ.answerText.length - hintCount))
      : '';

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Top Quiz HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => setStage('setup')} className="btn-ghost text-xs">
          設定に戻る
        </button>

        <div className="flex items-center gap-3">
          {combo >= 2 && (
            <motion.div
              key={combo}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800 tabular-nums dark:bg-amber-950 dark:text-amber-300"
            >
              <Flame className="h-3.5 w-3.5" />
              {combo} COMBO
            </motion.div>
          )}
          <span className="font-mono text-xs font-bold text-slate-600 tabular-nums dark:text-slate-300">
            {currentIdx + 1} / {questions.length}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-teal-500 to-sky-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Card with Micro-interaction */}
      <motion.div
        key={`${currentIdx}-${answered ? (isCorrect ? 'ok' : 'ng') : 'q'}`}
        initial={user.animationsEnabled ? { opacity: 0.9, y: 6 } : false}
        animate={
          user.animationsEnabled && answered && !isCorrect
            ? { x: [0, -7, 7, -5, 5, 0], opacity: 1, y: 0 }
            : { x: 0, opacity: 1, y: 0 }
        }
        transition={{ duration: 0.3 }}
        className="surface-card relative overflow-hidden p-4 sm:p-8"
      >
        {/* Subtle SVG ripple burst on correct */}
        <AnimatePresence>
          {user.animationsEnabled && answered && isCorrect && (
            <motion.svg
              key={burstKey}
              viewBox="0 0 200 200"
              initial={{ opacity: 0.7, scale: 0.4 }}
              animate={{ opacity: 0, scale: 1.9 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="pointer-events-none absolute right-6 top-6 h-28 w-28 text-emerald-500"
            >
              <circle cx="100" cy="100" r="60" fill="none" stroke="currentColor" strokeWidth="4" />
              <circle cx="100" cy="100" r="85" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="8 10" />
            </motion.svg>
          )}
        </AnimatePresence>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
              No.{String(currentQ.word.id).padStart(4, '0')}
            </span>
            <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              {MODE_OPTIONS.find((m) => m.id === currentQ.mode)?.label}
            </span>
          </div>

          <button
            type="button"
            onClick={() => speakEnglish(currentQ.pronounceText || currentQ.word.word)}
            className="btn-ghost px-2.5 py-1 text-xs"
            title="音声再生 (R)"
          >
            <Volume2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            音声 (R)
          </button>
        </div>

        <div className="my-4 space-y-2 text-center sm:my-5">
          <div className="break-words text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {currentQ.prompt}
          </div>
          {currentQ.subPrompt && (
            <div className="text-sm text-slate-500 dark:text-slate-400">{currentQ.subPrompt}</div>
          )}
        </div>

        {/* 4-Choice Area */}
        {!isTypingMode && (
          <div className="mt-5 grid gap-2.5 sm:mt-6 sm:grid-cols-2 sm:gap-3">
            {currentQ.choices.map((ch, idx) => {
              const isRight = ch.id === currentQ.correctChoiceId;
              const isPicked = ch.id === selectedChoiceId;
              let cls =
                'border-slate-200 bg-white text-slate-800 hover:border-teal-400 hover:bg-teal-50/40 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:hover:border-teal-500';
              if (answered) {
                if (isRight) {
                  cls =
                    'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-200';
                } else if (isPicked) {
                  cls =
                    'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-400 dark:bg-rose-950/50 dark:text-rose-200';
                } else {
                  cls = 'border-slate-200/70 bg-slate-50/60 text-slate-500 opacity-75 dark:border-slate-800 dark:bg-slate-900/50';
                }
              }

              return (
                <button
                  key={ch.id}
                  id={`quiz-choice-${idx + 1}`}
                  type="button"
                  disabled={answered}
                  onClick={() => submitResult(isRight, ch.id)}
                  className={`flex min-h-[54px] items-center gap-3 rounded-xl border p-3.5 text-left transition-all active:scale-[0.985] sm:p-4 ${cls}`}
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                    {idx + 1}
                  </span>
                  <span className="flex-1 text-[15px] font-semibold leading-snug sm:text-sm">{ch.label}</span>
                  {answered && isRight && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                  {answered && isPicked && !isRight && <XCircle className="h-5 w-5 shrink-0 text-rose-600" />}
                </button>
              );
            })}
          </div>
        )}

        {/* Typing Area */}
        {isTypingMode && (
          <form onSubmit={handleTypingSubmit} className="mx-auto mt-6 max-w-md space-y-3">
            <div className="flex items-center gap-2">
              <input
                ref={typingInputRef}
                id="quiz-typing-input"
                type="text"
                disabled={answered}
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="英単語を入力して Enter..."
                autoComplete="off"
                spellCheck={false}
                className="input-field py-3 text-center font-mono text-lg font-bold"
              />
              {!answered && (
                <button type="submit" className="btn-primary shrink-0 px-5 py-3">
                  解答
                </button>
              )}
            </div>

            {!answered && (
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setHintCount((c) => Math.min(currentQ.answerText.length, c + 1))}
                  className="btn-ghost px-2.5 py-1 text-xs text-sky-700 dark:text-sky-400"
                >
                  <Eye className="h-3.5 w-3.5" />
                  1文字ヒントを開く ({hintCount}/{currentQ.answerText.length})
                </button>
                {hintPreview && (
                  <span className="rounded-lg bg-sky-50 px-2.5 py-1 font-mono text-xs font-bold tracking-widest text-sky-800 dark:bg-sky-950 dark:text-sky-200">
                    {hintPreview}
                  </span>
                )}
              </div>
            )}

            {answered && (
              <div
                className={`rounded-xl border px-4 py-3 text-center text-sm font-bold ${
                  isCorrect
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                    : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                }`}
              >
                {isCorrect ? '正解！' : `不正解 — 正解: ${currentQ.answerText}`}
              </div>
            )}
          </form>
        )}

        {/* Footer Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:mt-6">
          {!answered ? (
            <>
              <button
                id="quiz-unknown-btn"
                type="button"
                onClick={() => submitResult(false, '__unknown__')}
                className="btn-secondary w-full text-xs text-slate-600 dark:text-slate-300 sm:w-auto"
              >
                <HelpCircle className="h-4 w-4" />
                分からない (要復習に記録) [0]
              </button>
              <div className="hidden items-center gap-2 text-[11px] text-slate-400 sm:flex">
                <Keyboard className="h-3.5 w-3.5" />
                <span>1-4: 選択 / 0: 分からない / R: 音声 / Enter: 次へ</span>
              </div>
            </>
          ) : (
            <div className="flex w-full flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-sm font-bold">
                {isCorrect ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" /> 正解
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                    <XCircle className="h-5 w-5" /> 要復習に登録しました
                  </span>
                )}
              </div>
              <button
                id="quiz-next-btn"
                type="button"
                onClick={handleNext}
                className="btn-primary min-h-[48px] w-full px-6 sm:min-h-[42px] sm:w-auto"
              >
                <span>{currentIdx + 1 >= questions.length ? '結果を見る' : '次の問題へ (Enter)'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Post-Answer: All 4 Choices Breakdown (including distractors!) */}
      {answered && !isTypingMode && currentQ.choices.length > 0 && (
        <div className="surface-card p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Info className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            選択肢に登場した全単語の復習（ダミー選択肢含む）
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {currentQ.choices.map((ch) => {
              const isTarget = ch.id === currentQ.correctChoiceId;
              return (
                <div
                  key={ch.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                    isTarget
                      ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/30'
                      : 'border-slate-200/80 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        No.{ch.word.id}
                      </span>
                      <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {ch.word.word}
                      </span>
                      {isTarget && (
                        <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          正解
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-400">
                      {ch.word.meanings[0]?.text}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => speakEnglish(ch.word.word)}
                      className="btn-ghost p-1.5"
                      title="発音を再生"
                    >
                      <Volume2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalWord(ch.word)}
                      className="btn-secondary px-2.5 py-1 text-xs"
                    >
                      詳細
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Post-Answer: Full Rich Explanation Card for Target Word */}
      {answered && (
        <motion.div
          initial={user.animationsEnabled ? { opacity: 0, y: 10 } : false}
          animate={{ opacity: 1, y: 0 }}
          className="surface-card p-5 sm:p-6"
        >
          <WordDetailCard
            word={currentQ.word}
            progress={progressMap[currentQ.word.id]}
            onSelectMorpheme={onSelectMorpheme}
          />
        </motion.div>
      )}

      {/* Distractor / Word Detail Modal */}
      <AnimatePresence>
        {modalWord && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
            onClick={() => setModalWord(null)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="surface-card max-h-[85vh] w-full max-w-2xl overflow-y-auto p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex justify-end">
                <button type="button" onClick={() => setModalWord(null)} className="btn-ghost p-1.5">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <WordDetailCard
                word={modalWord}
                progress={progressMap[modalWord.id]}
                onSelectMorpheme={(key) => {
                  setModalWord(null);
                  onSelectMorpheme(key);
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
