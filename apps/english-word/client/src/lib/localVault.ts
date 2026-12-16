import type {
  CefrItem,
  CefrLevel,
  EtymologyGraphData,
  EtymologyGraphEdge,
  EtymologyGraphNode,
  EtymologyInfo,
  EtymologyMorpheme,
  ExampleItem,
  ExpressionItem,
  MeaningItem,
  PhoneticItem,
  RelatedWordItem,
  WordEntry,
} from '@shared/types';

const DB_NAME = 'leap_vocab_vault';
const STORE_NAME = 'datasets';
const DATA_KEY = 'master_v1';

const VALID_CEFR = new Set<CefrLevel>(['A1', 'A2', 'B1', 'B2']);

function normalizeCefr(raw: unknown): CefrLevel {
  if (typeof raw === 'string') {
    const c = raw.trim().toUpperCase();
    if (VALID_CEFR.has(c as CefrLevel)) return c as CefrLevel;
  }
  return '未分類';
}

function parseMorphemes(breakdown: string): EtymologyMorpheme[] {
  const results: EtymologyMorpheme[] = [];
  const seen = new Set<string>();
  const regex = /(-?[a-zA-Z]{2,}-?)\s*\[([^\]]+)\]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(breakdown)) !== null) {
    const rawToken = match[1].trim();
    const rawMeaning = match[2].trim();
    const hasLeading = rawToken.startsWith('-');
    const hasTrailing = rawToken.endsWith('-');
    if (!hasLeading && !hasTrailing) continue;

    const kind: 'prefix' | 'root' | 'suffix' =
      hasTrailing && !hasLeading ? 'prefix' : hasLeading && hasTrailing ? 'root' : 'root';
    let canonicalKey = rawToken.toLowerCase();
    let cleanMeaning = rawMeaning;
    const eq = rawMeaning.match(/^=\s*([a-zA-Z-]+)\s*(.*)$/);
    if (eq) {
      const base = eq[1].replace(/^-|-$/g, '').toLowerCase();
      if (base.length >= 2) {
        canonicalKey = kind === 'prefix' ? `${base}-` : `-${base}-`;
      }
      if (eq[2].trim()) cleanMeaning = eq[2].trim();
    } else if (kind === 'root' && !canonicalKey.endsWith('-')) {
      canonicalKey = `${canonicalKey}-`;
    }
    if (!seen.has(canonicalKey)) {
      seen.add(canonicalKey);
      results.push({ raw: rawToken, key: canonicalKey, meaning: cleanMeaning, kind });
    }
  }
  return results;
}

function normalizeRawWord(raw: Record<string, unknown>, fallbackId: number): WordEntry {
  const id = typeof raw.id === 'number' ? raw.id : fallbackId;
  const part = typeof raw.part === 'string' && raw.part.trim() ? raw.part.trim() : 'Part 1';
  const section = part === '+α' ? '+α [最難関国公立・私大対策]' : (typeof raw.section === 'string' ? raw.section : part);
  const category = typeof raw.category === 'string' && raw.category.trim() ? raw.category.trim() : 'その他';
  const word = typeof raw.word === 'string' ? raw.word.trim() : `word_${id}`;

  const phonetics: PhoneticItem[] = Array.isArray(raw.phonetics)
    ? raw.phonetics
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .map((p) => ({ pos: typeof p.pos === 'string' ? p.pos : null, ipa: typeof p.ipa === 'string' ? p.ipa : '' }))
        .filter((p) => p.ipa.length > 0)
    : [];

  const cefr: CefrItem[] = Array.isArray(raw.cefr)
    ? raw.cefr
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
        .map((c) => ({ pos: typeof c.pos === 'string' ? c.pos : null, level: normalizeCefr(c.level) }))
        .filter((c) => c.level !== '未分類')
    : [];

  const cefrOrder: Record<CefrLevel, number> = { A1: 1, A2: 2, B1: 3, B2: 4, 未分類: 99 };
  const primaryCefr: CefrLevel =
    cefr.length > 0 ? [...cefr].sort((a, b) => cefrOrder[a.level] - cefrOrder[b.level])[0].level : '未分類';

  const meanings: MeaningItem[] = Array.isArray(raw.meanings)
    ? raw.meanings
        .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object' && typeof m.text === 'string'))
        .map((m, idx) => ({
          index: typeof m.index === 'number' ? m.index : idx + 1,
          pos: typeof m.pos === 'string' ? m.pos : null,
          isPrimary: Boolean(m.isPrimary),
          text: String(m.text).trim(),
        }))
    : [{ index: 1, pos: null, isPrimary: true, text: '(意味未登録)' }];

  const expressions: ExpressionItem[] = Array.isArray(raw.expressions)
    ? raw.expressions
        .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object' && typeof e.en === 'string'))
        .map((e) => ({
          meaningIndex: typeof e.meaningIndex === 'number' ? e.meaningIndex : null,
          en: String(e.en).trim(),
          ja: typeof e.ja === 'string' ? e.ja.trim() : '',
          note: typeof e.note === 'string' ? e.note : null,
        }))
    : [];

  let etymology: EtymologyInfo | null = null;
  if (raw.etymology && typeof raw.etymology === 'object') {
    const et = raw.etymology as Record<string, unknown>;
    const breakdown = typeof et.breakdown === 'string' ? et.breakdown.trim() : '';
    const note = typeof et.note === 'string' ? et.note : null;
    if (breakdown || note) etymology = { breakdown, note, morphemes: parseMorphemes(breakdown) };
  }

  const related: RelatedWordItem[] = Array.isArray(raw.related)
    ? raw.related
        .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && typeof r.word === 'string'))
        .map((r) => ({
          type: typeof r.type === 'string' ? r.type : '',
          word: String(r.word).trim(),
          meaning: typeof r.meaning === 'string' ? r.meaning : '',
        }))
    : [];

  const examples: ExampleItem[] = Array.isArray(raw.examples)
    ? raw.examples
        .filter((ex): ex is Record<string, unknown> => Boolean(ex && typeof ex === 'object' && typeof ex.en === 'string'))
        .map((ex) => ({
          index: typeof ex.index === 'number' ? ex.index : null,
          en: String(ex.en).trim(),
          ja: typeof ex.ja === 'string' ? ex.ja.trim() : '',
          highlightEn: typeof ex.highlightEn === 'string' ? ex.highlightEn : null,
          highlightJa: typeof ex.highlightJa === 'string' ? ex.highlightJa : null,
          note: typeof ex.note === 'string' ? ex.note : null,
        }))
    : [];

  const sp = raw.sourcePages && typeof raw.sourcePages === 'object' ? (raw.sourcePages as Record<string, unknown>) : {};

  return {
    id,
    part,
    section,
    category,
    word,
    phonetics,
    pronunciationAlert: Boolean(raw.pronunciationAlert),
    cefr,
    primaryCefr,
    meanings,
    coreImage: typeof raw.coreImage === 'string' ? raw.coreImage : null,
    comparisons: Array.isArray(raw.comparisons) ? raw.comparisons.filter((x): x is string => typeof x === 'string') : [],
    expressions,
    notes: Array.isArray(raw.notes) ? raw.notes.filter((x): x is string => typeof x === 'string') : [],
    etymology,
    related,
    examples,
    sourcePages: {
      defPage: typeof sp.defPage === 'number' ? sp.defPage : null,
      exPage: typeof sp.exPage === 'number' ? sp.exPage : null,
    },
  };
}

export interface VaultDataset {
  words: WordEntry[];
  parts: string[];
  categories: string[];
  etymologyGraph: EtymologyGraphData;
}

export function parseMasterFileContent(text: string): VaultDataset {
  const trimmed = text.trim();
  const rawList: Array<Record<string, unknown>> = [];
  if (trimmed.startsWith('[')) {
    const arr = JSON.parse(trimmed) as Array<Record<string, unknown>>;
    rawList.push(...arr);
  } else {
    for (const line of trimmed.split(/\r?\n/)) {
      const l = line.trim();
      if (!l) continue;
      rawList.push(JSON.parse(l) as Record<string, unknown>);
    }
  }

  const words = rawList.map((r, i) => normalizeRawWord(r, i + 1)).sort((a, b) => a.id - b.id);
  const partSet = new Set<string>();
  const catMap = new Map<string, number>();
  const nodeMap = new Map<string, { key: string; label: string; meanings: Map<string, number>; kind: 'prefix' | 'root' | 'suffix'; wordIds: Set<number> }>();
  const edgeMap = new Map<string, { source: string; target: string; wordIds: Set<number> }>();

  for (const w of words) {
    partSet.add(w.part);
    catMap.set(w.category, (catMap.get(w.category) ?? 0) + 1);
    const morphs = w.etymology?.morphemes ?? [];
    for (const m of morphs) {
      let node = nodeMap.get(m.key);
      if (!node) {
        node = { key: m.key, label: m.key, meanings: new Map(), kind: m.kind, wordIds: new Set() };
        nodeMap.set(m.key, node);
      }
      node.wordIds.add(w.id);
      node.meanings.set(m.meaning, (node.meanings.get(m.meaning) ?? 0) + 1);
    }
    for (let i = 0; i < morphs.length; i++) {
      for (let j = i + 1; j < morphs.length; j++) {
        const [a, b] = morphs[i].key < morphs[j].key ? [morphs[i].key, morphs[j].key] : [morphs[j].key, morphs[i].key];
        if (a === b) continue;
        const ek = `${a}::${b}`;
        const edge = edgeMap.get(ek) ?? { source: a, target: b, wordIds: new Set() };
        edge.wordIds.add(w.id);
        edgeMap.set(ek, edge);
      }
    }
  }

  const nodes: EtymologyGraphNode[] = Array.from(nodeMap.values())
    .filter((n) => n.wordIds.size >= 2)
    .map((n) => ({
      key: n.key,
      label: n.label,
      meaning: Array.from(n.meanings.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '',
      kind: n.kind,
      wordIds: Array.from(n.wordIds).sort((a, b) => a - b),
      count: n.wordIds.size,
    }))
    .sort((a, b) => b.count - a.count);

  const valid = new Set(nodes.map((n) => n.key));
  const edges: EtymologyGraphEdge[] = Array.from(edgeMap.values())
    .filter((e) => valid.has(e.source) && valid.has(e.target))
    .map((e) => ({
      source: e.source,
      target: e.target,
      weight: e.wordIds.size,
      wordIds: Array.from(e.wordIds).sort((a, b) => a - b),
    }))
    .sort((a, b) => b.weight - a.weight);

  return {
    words,
    parts: Array.from(partSet),
    categories: Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]).map(([c]) => c),
    etymologyGraph: { nodes, edges },
  };
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVaultDataset(data: VaultDataset): Promise<void> {
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(data, DATA_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadVaultDataset(): Promise<VaultDataset | null> {
  try {
    const db = await openVaultDb();
    return await new Promise<VaultDataset | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(DATA_KEY);
      req.onsuccess = () => resolve((req.result as VaultDataset | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearVaultDataset(): Promise<void> {
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(DATA_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

