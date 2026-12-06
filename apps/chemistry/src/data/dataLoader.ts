import batteryRaw from './questions_battery.json';
import electrolysisRaw from './questions_electrolysis.json';
import rateRaw from './questions_rate.json';
import memorizeRaw from './memorize_sheets.json';
import type {
  BattleRules,
  MemorizeData,
  MemorizeItem,
  Question,
  UnitId,
} from '../types/chemistry';

export const ALL_QUESTIONS: Question[] = [
  ...(batteryRaw as Question[]),
  ...(electrolysisRaw as Question[]),
  ...(rateRaw as Question[]),
];

export const QUESTION_MAP: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

export const MEMORIZE_DATA = memorizeRaw as unknown as MemorizeData;

export const MEMORIZE_ITEM_MAP: Record<
  string,
  { item: MemorizeItem; sheetTitle: string; unit: UnitId }
> = {};

for (const sheet of MEMORIZE_DATA.sheets) {
  for (const item of sheet.items) {
    MEMORIZE_ITEM_MAP[item.id] = {
      item,
      sheetTitle: sheet.title,
      unit: sheet.unit,
    };
  }
}

export const UNIT_META: Record<
  UnitId,
  { label: string; shortLabel: string; colorClass: string; badgeBg: string }
> = {
  battery: {
    label: '電池・酸化還元',
    shortLabel: '電池',
    colorClass: 'unit-battery',
    badgeBg: 'var(--accent-blue-soft)',
  },
  electrolysis: {
    label: '電気分解・金属の製錬',
    shortLabel: '電気分解',
    colorClass: 'unit-electrolysis',
    badgeBg: 'var(--accent-emerald-soft)',
  },
  rate: {
    label: '化学反応の速さ',
    shortLabel: '反応速度',
    colorClass: 'unit-rate',
    badgeBg: 'var(--accent-amber-soft)',
  },
};

export function normalizeChemAnswer(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/→|->|⟶/g, '->')
    .replace(/⇄|⇌|<=>/g, '<=>')
    .replace(/＋/g, '+')
    .replace(/－|−|⁻/g, '-')
    .replace(/₀/g, '0')
    .replace(/₁/g, '1')
    .replace(/₂/g, '2')
    .replace(/₃/g, '3')
    .replace(/₄/g, '4')
    .replace(/₅/g, '5')
    .replace(/₆/g, '6')
    .replace(/₇/g, '7')
    .replace(/₈/g, '8')
    .replace(/₉/g, '9')
    .replace(/⁰/g, '0')
    .replace(/¹/g, '1')
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/⁴/g, '4')
    .replace(/⁺/g, '+')
    .replace(/×/g, 'x')
    .toLowerCase();
}

export function checkInputAnswer(question: Question, userInput: string): boolean {
  const norm = normalizeChemAnswer(userInput);
  if (!norm) return false;
  const accepted = question.acceptedAnswers ?? [];
  return accepted.some((ans) => normalizeChemAnswer(ans) === norm);
}

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function filterQuestionsForBattle(rules: BattleRules): Question[] {
  let pool = ALL_QUESTIONS.filter((q) => q.modes.includes('battle'));

  if (rules.unit !== 'all') {
    pool = pool.filter((q) => q.unit === rules.unit);
  }
  if (rules.source !== 'all') {
    pool = pool.filter((q) => q.source === rules.source);
  }

  if (rules.mode === 'choice') {
    pool = pool.filter((q) => q.type === 'choice');
  } else if (rules.mode === 'electrode_knock') {
    pool = pool.filter(
      (q) => q.type === 'electrode_knock' || q.type === 'input'
    );
  } else {
    // mix: both choice and electrode_knock/input
    pool = pool.filter(
      (q) =>
        q.type === 'choice' ||
        q.type === 'electrode_knock' ||
        q.type === 'input'
    );
  }

  // Fallback if filter combination is too narrow (e.g., rate + electrode_knock)
  if (pool.length === 0) {
    pool = ALL_QUESTIONS.filter((q) => {
      if (rules.mode === 'choice') return q.type === 'choice';
      if (rules.mode === 'electrode_knock') {
        return q.type === 'electrode_knock' || q.type === 'input';
      }
      return q.modes.includes('battle');
    });
  }

  return shuffleArray(pool).slice(0, Math.min(rules.questionCount, pool.length));
}
