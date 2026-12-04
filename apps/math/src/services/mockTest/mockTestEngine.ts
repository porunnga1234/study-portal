import type { CatalogManifest, SubjectId, UnitCatalogEntry } from '../../types/question';
import type {
  MockRubricItem,
  MockTestPaper,
  MockTestQuestion,
  MockTestRound,
} from '../../types/mockTest';
import { createRng, hashStringToSeed } from '../../lib/mathFormat';
import { MATH2_GENERATORS } from './generatorsMath2';
import { MATHB_GENERATORS } from './generatorsMathB';
import { MATHC_GENERATORS } from './generatorsMathC';

const ALL_UNIT_GENERATORS = {
  ...MATH2_GENERATORS,
  ...MATHB_GENERATORS,
  ...MATHC_GENERATORS,
};

export function hasUnitMockGenerator(unitId: string): boolean {
  return unitId in ALL_UNIT_GENERATORS;
}

export function getRoundLabel(round: MockTestRound): string {
  if (round === 1) return '第1回';
  if (round === 2) return '第2回';
  if (round === 3) return '第3回';
  return 'ランダム模試';
}

export function getRoundBadgeText(round: MockTestRound): string {
  if (round === 1) return '第1回（基礎〜標準）';
  if (round === 2) return '第2回（標準）';
  if (round === 3) return '第3回（実戦）';
  return 'ランダム新規生成';
}

/**
 * Rescale a question's rubric items so they sum to exact targetPoints.
 */
function rescaleQuestionPoints(
  q: MockTestQuestion,
  targetPoints: number,
  questionNumber: number
): MockTestQuestion {
  const oldTotal = q.rubric.reduce((acc, r) => acc + r.points, 0) || q.points;
  const scaled: MockRubricItem[] = q.rubric.map((r) => ({
    ...r,
    points: Math.max(1, Math.round((r.points / oldTotal) * targetPoints)),
  }));
  const currentSum = scaled.reduce((acc, r) => acc + r.points, 0);
  const diff = targetPoints - currentSum;
  if (diff !== 0 && scaled.length > 0) {
    scaled[scaled.length - 1] = {
      ...scaled[scaled.length - 1],
      points: Math.max(1, scaled[scaled.length - 1].points + diff),
    };
  }
  return {
    ...q,
    questionNumber,
    points: targetPoints,
    rubric: scaled,
  };
}

/**
 * Generate a unit-level original mock test paper (100 points).
 */
export function generateUnitMockTest(
  unit: UnitCatalogEntry,
  round: MockTestRound,
  customSeed?: number
): MockTestPaper {
  const gen = ALL_UNIT_GENERATORS[unit.unitId];
  if (!gen) {
    throw new Error(`模擬テストジェネレータが見つかりません: ${unit.unitId}`);
  }

  const seed =
    customSeed ??
    (round === 'random'
      ? Math.floor(Date.now() % 2147483647) ^ hashStringToSeed(unit.unitId + Math.random())
      : hashStringToSeed(`${unit.unitId}::round-${round}::v1`));

  const rng = createRng(seed);
  const roundIdx = round === 'random' ? rng.int(1, 99) : round;
  const questions = gen(rng, roundIdx);

  const timeLimitMinutes = questions.length <= 3 ? 20 : 25;
  const testId =
    round === 'random'
      ? `unit:${unit.unitId}:random:${seed}`
      : `unit:${unit.unitId}:r${round}`;

  return {
    testId,
    scope: 'unit',
    unitId: unit.unitId,
    subjectId: unit.subjectId,
    round,
    seed,
    title: `${unit.sectionNumber}. ${unit.sectionTitle} — ${getRoundLabel(round)} 模擬テスト`,
    subtitle: `${unit.chapterTitle} ／ オリジナル記述問題 ${questions.length}題・100点満点`,
    timeLimitMinutes,
    totalPoints: questions.reduce((acc, q) => acc + q.points, 0),
    questions,
  };
}

/**
 * Generate a subject-wide or all-subject comprehensive mock test paper (100 points).
 */
export function generateComprehensiveMockTest(
  catalog: CatalogManifest,
  subjectId: SubjectId | 'all',
  round: MockTestRound = 'random',
  customSeed?: number
): MockTestPaper {
  const seed =
    customSeed ??
    (round === 'random'
      ? Math.floor(Date.now() % 2147483647) ^ hashStringToSeed(`comp:${subjectId}:${Math.random()}`)
      : hashStringToSeed(`comp:${subjectId}:r${round}:v1`));

  const rng = createRng(seed);
  const roundIdx = round === 'random' ? rng.int(1, 99) : round;

  const eligibleUnits = catalog.units.filter(
    (u) =>
      hasUnitMockGenerator(u.unitId) &&
      (subjectId === 'all' || u.subjectId === subjectId)
  );

  const targetCount = subjectId === 'all' ? 5 : subjectId === 'math2' ? 5 : 4;
  const chosenUnits = rng.shuffle(eligibleUnits).slice(0, targetCount);

  // Pick 1 representative question from each chosen unit
  const rawQuestions: MockTestQuestion[] = chosenUnits.map((unit, idx) => {
    const unitQs = ALL_UNIT_GENERATORS[unit.unitId](rng, roundIdx + idx);
    return rng.pick(unitQs);
  });

  const pointsPerQ = Math.floor(100 / rawQuestions.length);
  const questions = rawQuestions.map((q, idx) =>
    rescaleQuestionPoints(q, pointsPerQ, idx + 1)
  );

  const subjectLabel =
    subjectId === 'all'
      ? '全科目ミックス（数II・B・C）'
      : subjectId === 'math2'
        ? '数学II（微分・積分）'
        : subjectId === 'mathB'
          ? '数学B（統計的な推測）'
          : '数学C（ベクトル・空間図形）';

  return {
    testId: `comp:${subjectId}:${round}:${seed}`,
    scope: subjectId === 'all' ? 'all' : 'subject',
    subjectId: subjectId === 'all' ? undefined : subjectId,
    round,
    seed,
    title: `${subjectLabel} 総合模擬テスト`,
    subtitle: `複数単元から出題 ／ オリジナル記述問題 ${questions.length}題・100点満点`,
    timeLimitMinutes: questions.length * 8,
    totalPoints: questions.reduce((acc, q) => acc + q.points, 0),
    questions,
  };
}
