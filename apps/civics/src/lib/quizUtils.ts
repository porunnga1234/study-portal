import rawQuestions from '../data/questions.json';
import rawChoiceExplanations from '../data/choiceExplanations.json';
import type { Question } from '../types/question';
import type { AnswerFormat } from '../types/room';

export const ALL_QUESTIONS: Question[] = rawQuestions as Question[];
const CHOICE_EXPLANATIONS: Record<string, string> =
  rawChoiceExplanations as Record<string, string>;

const QUESTION_MAP = new Map<string, Question>(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

const ANSWER_EXPLANATION_MAP = new Map<string, string>();
for (const q of ALL_QUESTIONS) {
  if (!ANSWER_EXPLANATION_MAP.has(q.answer)) {
    ANSWER_EXPLANATION_MAP.set(q.answer, q.explanation);
  }
  for (const alias of q.aliases ?? []) {
    if (!ANSWER_EXPLANATION_MAP.has(alias)) {
      ANSWER_EXPLANATION_MAP.set(alias, q.explanation);
    }
  }
}

export function getQuestionById(id: string): Question | undefined {
  return QUESTION_MAP.get(id);
}

export interface UnitSummary {
  name: string;
  count: number;
}

export function getAllUnits(): UnitSummary[] {
  const counts = new Map<string, number>();
  for (const q of ALL_QUESTIONS) {
    counts.set(q.unit, (counts.get(q.unit) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
}

export function getQuestionsByUnits(units: string[]): Question[] {
  if (!units || units.length === 0) return [...ALL_QUESTIONS];
  const set = new Set(units);
  return ALL_QUESTIONS.filter((q) => set.has(q.unit));
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Deterministic shuffle using a seed string (e.g. roomCode + questionId) so all clients see consistent order if desired */
export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const j = Math.abs(hash) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Normalize user input for tolerant comparison (katakana->hiragana, fullwidth->halfwidth, ignore spaces/punctuation) */
export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .normalize('NFKC')
    .replace(/[\u30a1-\u30f6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60)
    )
    .replace(/[\s・･\-ー―−‐_.,、。()（）「」『』]/g, '')
    .toLowerCase();
}

export function checkAnswer(
  question: Question,
  submitted: string,
  format: AnswerFormat
): boolean {
  const trimmed = submitted.trim();
  if (!trimmed) return false;

  if (format === 'choice4') {
    return trimmed === question.answer;
  }

  if (format === 'panel') {
    return (
      normalizeAnswer(trimmed) === normalizeAnswer(question.panelAnswer) ||
      normalizeAnswer(trimmed) === normalizeAnswer(question.answer)
    );
  }

  // 'text' format: match against answer, panelAnswer, and all aliases
  const norm = normalizeAnswer(trimmed);
  if (norm === normalizeAnswer(question.answer)) return true;
  if (norm === normalizeAnswer(question.panelAnswer)) return true;
  return question.aliases.some((alias) => normalizeAnswer(alias) === norm);
}

const HIRAGANA_POOL =
  'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだでどばびぶべぼぱぴぷぺぽゃゅょっ';
const ALPHA_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGIT_POOL = '0123456789';

export interface PanelTile {
  id: string;
  char: string;
}

export interface PanelBoard {
  tiles: PanelTile[];
  reusable: boolean;
}

/**
 * Build character panel tiles for a question.
 * - Normal answers (<= 12 chars): one-use shuffled tiles (target chars + distractors).
 * - Long answers (> 12 chars, e.g. up to 35 chars): reusable unique-char keyboard so mobile portrait stays spacious and readable.
 */
export function generatePanelTiles(question: Question, seed: string): PanelBoard {
  const targetChars = Array.from(question.panelAnswer);
  const hasHiragana = targetChars.some((c) => /[\u3040-\u309f]/.test(c));
  const hasAlpha = targetChars.some((c) => /[A-Za-z]/.test(c));
  const hasDigit = targetChars.some((c) => /[0-9]/.test(c));

  const distractorPool: string[] = [];
  if (hasHiragana) distractorPool.push(...Array.from(HIRAGANA_POOL));
  if (hasAlpha) distractorPool.push(...Array.from(ALPHA_POOL));
  if (hasDigit) distractorPool.push(...Array.from(DIGIT_POOL));
  if (distractorPool.length === 0) {
    distractorPool.push(...Array.from(HIRAGANA_POOL));
  }

  const reusable = targetChars.length > 12;
  const baseChars = reusable ? Array.from(new Set(targetChars)) : targetChars;
  const baseSet = new Set(baseChars);

  const desiredTotal = reusable
    ? Math.max(baseChars.length + 3, Math.ceil((baseChars.length + 3) / 4) * 4)
    : Math.max(
        baseChars.length + 4,
        Math.min(16, Math.ceil((baseChars.length + 4) / 4) * 4)
      );

  const shuffledPool = seededShuffle(distractorPool, `${seed}-pool`);
  const extraChars: string[] = [];
  for (const ch of shuffledPool) {
    if (baseChars.length + extraChars.length >= desiredTotal) break;
    if (reusable && baseSet.has(ch)) continue;
    extraChars.push(ch);
  }

  const allChars = [...baseChars, ...extraChars].map((char, idx) => ({
    id: `tile-${idx}`,
    char,
  }));

  return {
    tiles: seededShuffle(allChars, `${seed}-tiles`),
    reusable,
  };
}

/** Compute fair answer time limit (ms) based on format and panel length */
export function getAnswerTimeLimitMs(
  question: Question | undefined,
  format: AnswerFormat
): number {
  if (format === 'choice4') return 10000;
  if (format === 'text') return 15000;
  const len = question ? Array.from(question.panelAnswer).length : 8;
  return Math.min(25000, 12000 + Math.max(0, len - 10) * 450);
}

/** Download embedded questions.json as a formatted JSON file */
export function downloadQuestionsJson(): void {
  const json = JSON.stringify(ALL_QUESTIONS, null, 2) + '\n';
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'questions.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface ChoiceExplanationItem {
  choice: string;
  explanation: string;
}

/** Return explanations for all wrong (distractor) choices of a question */
export function getWrongChoiceExplanations(
  question: Question
): ChoiceExplanationItem[] {
  return question.choices
    .filter((c) => c !== question.answer)
    .map((choice) => ({
      choice,
      explanation:
        CHOICE_EXPLANATIONS[choice] ??
        ANSWER_EXPLANATION_MAP.get(choice) ??
        'この問題の正解とは異なる用語・概念です。',
    }));
}
