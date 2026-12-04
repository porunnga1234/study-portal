import { useState, useEffect, useMemo } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { getWrongChoiceExplanations } from '../lib/quizUtils';
import type { Question } from '../types/question';

interface WrongChoicesExplanationProps {
  question: Question;
  /** Optional user-submitted answer to highlight if it matches a wrong choice */
  submittedAnswer?: string | null;
  /** Whether the section starts expanded */
  defaultOpen?: boolean;
  /** Compact style for dictionary cards */
  compact?: boolean;
}

export function WrongChoicesExplanation({
  question,
  submittedAnswer,
  defaultOpen = true,
  compact = false,
}: WrongChoicesExplanationProps) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    setOpen(defaultOpen);
  }, [question.id, defaultOpen]);

  const items = useMemo(
    () => getWrongChoiceExplanations(question),
    [question]
  );

  if (items.length === 0) return null;

  return (
    <div
      className={`rounded-xl ring-1 ${
        compact
          ? 'bg-slate-50/80 ring-slate-200/80 dark:bg-slate-950/60 dark:ring-slate-800'
          : 'bg-slate-50 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-2 text-left transition ${
          compact ? 'px-3 py-2' : 'px-4 py-2.5'
        }`}
      >
        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
          <Info className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
          <span>他の選択肢（誤答）の解説 ({items.length})</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          className={`space-y-2 border-t border-slate-200/80 dark:border-slate-800 ${
            compact ? 'p-3' : 'p-3.5 sm:p-4'
          }`}
        >
          {items.map((item) => {
            const isPicked =
              Boolean(submittedAnswer) && submittedAnswer === item.choice;
            return (
              <li
                key={item.choice}
                className={`rounded-lg px-3 py-2 text-xs leading-relaxed ring-1 ${
                  isPicked
                    ? 'bg-rose-50/80 ring-rose-300 dark:bg-rose-500/10 dark:ring-rose-500/40'
                    : 'bg-white ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800'
                }`}
              >
                <div className="mb-0.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`font-bold ${
                      isPicked
                        ? 'text-rose-700 dark:text-rose-300'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {item.choice}
                  </span>
                  {isPicked && (
                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                      あなたの解答
                    </span>
                  )}
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  {item.explanation}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
