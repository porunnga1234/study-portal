import type { CatalogManifest, QuestionItem, SubjectId, UnitDataset } from '../types/question';

declare global {
  interface Window {
    __INLINE_DATA__?: {
      catalog: CatalogManifest;
      units: Record<string, UnitDataset>;
    };
  }
}

let cachedCatalog: CatalogManifest | null = null;
const unitCache = new Map<string, UnitDataset>();
let allQuestionsCache: QuestionItem[] | null = null;

export async function loadCatalog(): Promise<CatalogManifest> {
  if (cachedCatalog) return cachedCatalog;
  if (typeof window !== 'undefined' && window.__INLINE_DATA__?.catalog) {
    cachedCatalog = window.__INLINE_DATA__.catalog;
    return cachedCatalog;
  }
  const res = await fetch('./data/catalog.json');
  if (!res.ok) throw new Error('マスターカタログの読み込みに失敗しました。');
  cachedCatalog = (await res.json()) as CatalogManifest;
  return cachedCatalog;
}

export async function loadUnitDataset(file: string): Promise<UnitDataset> {
  if (unitCache.has(file)) return unitCache.get(file)!;
  let dataset: UnitDataset;
  if (typeof window !== 'undefined' && window.__INLINE_DATA__?.units?.[file]) {
    dataset = structuredClone(window.__INLINE_DATA__.units[file]);
  } else {
    const res = await fetch(`./data/${file}`);
    if (!res.ok) throw new Error(`単元データ (${file}) の読み込みに失敗しました。`);
    dataset = (await res.json()) as UnitDataset;
  }
  // Sort by exampleNumber so later additions (e.g. Ex 75, 76, 86) automatically slot into order
  dataset.questions.sort((a, b) => a.exampleNumber - b.exampleNumber);
  dataset.questions = dataset.questions.map((q) => ({
    ...q,
    unitId: dataset.unitId,
    subjectId: dataset.subjectId,
    sectionTitle: `${dataset.sectionNumber} ${dataset.sectionTitle}`,
  }));
  unitCache.set(file, dataset);
  return dataset;
}

export async function loadAllAvailableQuestions(): Promise<{
  catalog: CatalogManifest;
  unitDatasets: Record<string, UnitDataset>;
  allQuestions: QuestionItem[];
}> {
  const catalog = await loadCatalog();
  const availableUnits = catalog.units.filter((u) => u.available && u.file);
  const datasets = await Promise.all(availableUnits.map((u) => loadUnitDataset(u.file!)));

  const unitDatasets: Record<string, UnitDataset> = {};
  const all: QuestionItem[] = [];
  for (const ds of datasets) {
    unitDatasets[ds.unitId] = ds;
    all.push(...ds.questions);
  }
  allQuestionsCache = all;
  return { catalog, unitDatasets, allQuestions: all };
}

export function getSubjectLabel(subjectId?: SubjectId): string {
  if (subjectId === 'math2') return '数学II';
  if (subjectId === 'mathB') return '数学B';
  if (subjectId === 'mathC') return '数学C';
  return '';
}

export function getCategoryLabel(cat: QuestionItem['category']): string {
  if (cat === 'basic') return '基本例題';
  if (cat === 'important') return '重要例題';
  return '演習例題';
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getCachedQuestions(): QuestionItem[] {
  return allQuestionsCache ?? [];
}
