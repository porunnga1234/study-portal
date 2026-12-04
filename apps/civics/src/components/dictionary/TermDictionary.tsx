import { useState, useMemo } from 'react';
import {
  Search,
  Eye,
  EyeOff,
  BookmarkPlus,
  BookmarkCheck,
  CheckCircle2,
  BookMarked,
  Download,
  X,
  Flame,
} from 'lucide-react';
import {
  ALL_QUESTIONS,
  downloadQuestionsJson,
  getAllUnits,
} from '../../lib/quizUtils';
import type { QuestionMastery } from '../../types/storage';
import { WrongChoicesExplanation } from '../WrongChoicesExplanation';

interface TermDictionaryProps {
  reviewList: string[];
  mastery: Record<string, QuestionMastery>;
  onAddToReviewList: (questionIds: string[]) => void;
  onRemoveFromReviewList: (questionId: string) => void;
}

type MasteryFilter = 'all' | 'unmastered' | 'mastered' | 'review';

const DIFFICULTY_LABELS: Record<1 | 2 | 3, string> = {
  1: '基本',
  2: '標準',
  3: '発展',
};

export function TermDictionary({
  reviewList,
  mastery,
  onAddToReviewList,
  onRemoveFromReviewList,
}: TermDictionaryProps) {
  const [query, setQuery] = useState('');
  const [selectedUnit, setSelectedUnit] = useState<string>('ALL');
  const [masteryFilter, setMasteryFilter] = useState<MasteryFilter>('all');
  const [redSheetOn, setRedSheetOn] = useState(true);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const allUnits = useMemo(() => getAllUnits(), []);
  const reviewSet = useMemo(() => new Set(reviewList), [reviewList]);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return ALL_QUESTIONS.filter((item) => {
      if (selectedUnit !== 'ALL' && item.unit !== selectedUnit) return false;

      const m = mastery[item.id];
      const isMastered = (m?.streak ?? 0) >= 2;
      if (masteryFilter === 'mastered' && !isMastered) return false;
      if (masteryFilter === 'unmastered' && isMastered) return false;
      if (masteryFilter === 'review' && !reviewSet.has(item.id)) return false;

      if (!qLower) return true;
      return (
        item.answer.toLowerCase().includes(qLower) ||
        item.panelAnswer.toLowerCase().includes(qLower) ||
        item.question.toLowerCase().includes(qLower) ||
        item.explanation.toLowerCase().includes(qLower) ||
        item.unit.toLowerCase().includes(qLower) ||
        item.page.toLowerCase().includes(qLower) ||
        item.aliases.some((a) => a.toLowerCase().includes(qLower))
      );
    });
  }, [query, selectedUnit, masteryFilter, mastery, reviewSet]);

  const toggleReveal = (id: string) => {
    if (!redSheetOn) return;
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleRedSheet = () => {
    setRedSheetOn((prev) => !prev);
    setRevealedIds({});
  };

  return (
    <div className="animate-fade-slide-up mx-auto max-w-4xl space-y-5">
      {/* Header */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-rose-600 uppercase dark:text-rose-400">
            <BookMarked className="h-3.5 w-3.5" />
            <span>Red-Sheet Term Dictionary</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            赤シート付き用語辞書
          </h1>
          <p className="text-xs text-slate-600 sm:text-sm dark:text-slate-400">
            全{ALL_QUESTIONS.length}問をキーワード検索・赤シート暗記できます。赤シートON時は用語をタップしてめくれます。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleRedSheet}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold shadow-xs transition active:scale-95 ${
              redSheetOn
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
            }`}
          >
            {redSheetOn ? (
              <>
                <EyeOff className="h-4 w-4" />
                <span>赤シート ON（タップでめくる）</span>
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" />
                <span>赤シート OFF（すべて表示）</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={downloadQuestionsJson}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800"
            title="全問題データをJSON形式でダウンロード"
          >
            <Download className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
            <span>questions.json</span>
          </button>
        </div>
      </section>

      {/* Search & Filters */}
      <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 sm:p-5 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="用語・読み・問題文・解説・ページ番号で検索..."
            className="w-full rounded-xl bg-slate-50 py-2.5 pr-9 pl-10 text-sm font-medium text-slate-900 placeholder-slate-400 ring-1 ring-slate-200 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500 dark:ring-slate-800 dark:focus:bg-slate-950 dark:focus:ring-cyan-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              aria-label="検索をクリア"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'すべて' },
                { id: 'unmastered', label: '未習得のみ' },
                { id: 'mastered', label: '習得済み' },
                { id: 'review', label: `復習リスト (${reviewList.length})` },
              ] as Array<{ id: MasteryFilter; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setMasteryFilter(f.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  masteryFilter === f.id
                    ? 'bg-sky-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <select
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(e.target.value)}
            className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:bg-slate-950 dark:text-slate-200 dark:ring-slate-800"
          >
            <option value="ALL">全単元 ({ALL_QUESTIONS.length}問)</option>
            {allUnits.map((u) => (
              <option key={u.name} value={u.name}>
                {u.name} ({u.count}問)
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          該当件数: <strong className="font-mono text-slate-800 dark:text-slate-200">{filtered.length}</strong> 件
        </div>
      </section>

      {/* Term Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:shadow-none dark:ring-slate-800">
          条件に一致する用語が見つかりませんでした。
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => {
            const m = mastery[q.id];
            const streak = m?.streak ?? 0;
            const isMastered = streak >= 2;
            const inReview = reviewSet.has(q.id);
            const masked = redSheetOn && !revealedIds[q.id];

            return (
              <article
                key={q.id}
                className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 transition hover:ring-slate-300 sm:p-5 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800 dark:hover:ring-slate-700"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    {/* Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {q.unit}
                      </span>
                      <span className="font-mono text-slate-400">p.{q.page}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        {DIFFICULTY_LABELS[q.difficulty]}
                      </span>
                      {isMastered ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
                          <CheckCircle2 className="h-3 w-3" />
                          習得済
                        </span>
                      ) : streak === 1 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 font-bold text-sky-700 ring-1 ring-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-cyan-500/30">
                          <Flame className="h-3 w-3" />
                          あと1回で習得
                        </span>
                      ) : null}
                    </div>

                    {/* Question */}
                    <p className="text-sm leading-relaxed font-medium text-slate-800 dark:text-slate-200">
                      {q.question}
                    </p>

                    {/* Red-sheet Masked Answer */}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => toggleReveal(q.id)}
                        className={`touch-manipulation select-none rounded-xl px-3.5 py-1.5 text-base font-extrabold transition ${
                          masked
                            ? 'bg-rose-600 text-transparent shadow-xs hover:bg-rose-500'
                            : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30'
                        }`}
                        title={masked ? 'タップして答えを表示' : undefined}
                      >
                        {q.answer}
                      </button>
                      {masked && (
                        <span className="text-[11px] font-medium text-rose-500 dark:text-rose-400">
                          タップで表示
                        </span>
                      )}
                      {!masked && q.aliases.length > 0 && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          別表記: {q.aliases.join(' / ')}
                        </span>
                      )}
                    </div>

                    {/* Explanation */}
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {q.explanation}
                    </p>

                    <div className="pt-1">
                      <WrongChoicesExplanation
                        question={q}
                        defaultOpen={false}
                        compact
                      />
                    </div>
                  </div>

                  {/* Review List Toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      inReview
                        ? onRemoveFromReviewList(q.id)
                        : onAddToReviewList([q.id])
                    }
                    className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      inReview
                        ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 hover:bg-rose-50 hover:text-rose-700 hover:ring-rose-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30'
                        : 'bg-slate-100 text-slate-700 hover:bg-sky-50 hover:text-sky-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-cyan-500/20 dark:hover:text-cyan-200'
                    }`}
                  >
                    {inReview ? (
                      <>
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        <span>復習中</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        <span>復習追加</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
