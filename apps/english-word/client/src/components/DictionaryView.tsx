import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  GitBranch,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import type {
  CefrLevel,
  EtymologyGraphData,
  EtymologyGraphNode,
  WordEntry,
  WordProgress,
} from '@shared/types';
import { speakEnglish } from '../lib/audio';
import { WordDetailCard } from './WordDetailCard';

interface DictionaryViewProps {
  words: WordEntry[];
  parts: string[];
  progressMap: Record<number, WordProgress>;
  etymologyGraph: EtymologyGraphData | null;
  initialMorpheme: string | null;
  onInitialMorphemeConsumed: () => void;
}

const KIND_COLOR: Record<EtymologyGraphNode['kind'], { fill: string; stroke: string; badge: string; label: string }> = {
  prefix: { fill: '#0d9488', stroke: '#115e59', badge: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300', label: '接頭辞' },
  root: { fill: '#0284c7', stroke: '#075985', badge: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300', label: '語根' },
  suffix: { fill: '#d97706', stroke: '#92400e', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300', label: '接尾辞' },
};

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  words,
  parts,
  progressMap,
  etymologyGraph,
  initialMorpheme,
  onInitialMorphemeConsumed,
}) => {
  const [subTab, setSubTab] = useState<'list' | 'etymology'>('list');
  const [query, setQuery] = useState('');
  const [partFilter, setPartFilter] = useState('ALL');
  const [cefrFilter, setCefrFilter] = useState<'ALL' | CefrLevel>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'mastered' | 'learning' | 'review' | 'unstudied'>('ALL');
  const [page, setPage] = useState(1);
  const [selectedWord, setSelectedWord] = useState<WordEntry | null>(null);

  // Etymology map state
  const [morphQuery, setMorphQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'ALL' | 'prefix' | 'root' | 'suffix'>('ALL');
  const [activeMorphemeKey, setActiveMorphemeKey] = useState<string | null>(null);

  const wordById = useMemo(() => {
    const m = new Map<number, WordEntry>();
    for (const w of words) m.set(w.id, w);
    return m;
  }, [words]);

  useEffect(() => {
    if (initialMorpheme) {
      setSubTab('etymology');
      setActiveMorphemeKey(initialMorpheme);
      setKindFilter('ALL');
      setMorphQuery('');
      onInitialMorphemeConsumed();
    }
  }, [initialMorpheme, onInitialMorphemeConsumed]);

  // Select default top morpheme when opening etymology map
  useEffect(() => {
    if (subTab === 'etymology' && !activeMorphemeKey && etymologyGraph && etymologyGraph.nodes.length > 0) {
      setActiveMorphemeKey(etymologyGraph.nodes[0].key);
    }
  }, [subTab, activeMorphemeKey, etymologyGraph]);

  const filteredWords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return words.filter((w) => {
      if (partFilter !== 'ALL' && w.part !== partFilter) return false;
      if (cefrFilter !== 'ALL' && w.primaryCefr !== cefrFilter) return false;
      if (statusFilter !== 'ALL') {
        const st = progressMap[w.id]?.status ?? 'unstudied';
        if (st !== statusFilter) return false;
      }
      if (!q) return true;
      if (String(w.id) === q || w.word.toLowerCase().includes(q)) return true;
      if (w.meanings.some((m) => m.text.toLowerCase().includes(q))) return true;
      if (w.etymology?.breakdown.toLowerCase().includes(q)) return true;
      if (w.expressions.some((e) => e.en.toLowerCase().includes(q) || e.ja.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [words, query, partFilter, cefrFilter, statusFilter, progressMap]);

  const pageSize = 40;
  const totalPages = Math.max(1, Math.ceil(filteredWords.length / pageSize));
  const pagedWords = filteredWords.slice((page - 1) * pageSize, page * pageSize);

  // Interactive Etymology Network Graph Layout (ego-centric radial + top hubs)
  const visibleNodes = useMemo(() => {
    if (!etymologyGraph) return [];
    const mq = morphQuery.trim().toLowerCase();
    let list = etymologyGraph.nodes.filter((n) => {
      if (kindFilter !== 'ALL' && n.kind !== kindFilter) return false;
      if (mq && !n.key.toLowerCase().includes(mq) && !n.meaning.toLowerCase().includes(mq)) return false;
      return true;
    });
    const top = list.slice(0, 34);
    if (activeMorphemeKey && !top.some((n) => n.key === activeMorphemeKey)) {
      const found = etymologyGraph.nodes.find((n) => n.key === activeMorphemeKey);
      if (found) top.unshift(found);
    }
    return top;
  }, [etymologyGraph, morphQuery, kindFilter, activeMorphemeKey]);

  const graphLayout = useMemo(() => {
    const width = 680;
    const height = 460;
    const cx = width / 2;
    const cy = height / 2;

    if (!etymologyGraph || visibleNodes.length === 0) {
      return { width, height, positioned: [], edges: [] };
    }

    const activeKey = activeMorphemeKey ?? visibleNodes[0].key;
    const visibleKeySet = new Set(visibleNodes.map((n) => n.key));
    const relatedEdges = etymologyGraph.edges.filter(
      (e) => visibleKeySet.has(e.source) && visibleKeySet.has(e.target)
    );

    const neighborSet = new Set<string>();
    for (const e of relatedEdges) {
      if (e.source === activeKey) neighborSet.add(e.target);
      if (e.target === activeKey) neighborSet.add(e.source);
    }

    const centerNode = visibleNodes.find((n) => n.key === activeKey) ?? visibleNodes[0];
    const ring1 = visibleNodes.filter((n) => n.key !== centerNode.key && neighborSet.has(n.key));
    const ring2 = visibleNodes.filter((n) => n.key !== centerNode.key && !neighborSet.has(n.key));

    const posMap = new Map<string, { node: EtymologyGraphNode; x: number; y: number; r: number; isCenter: boolean; isNeighbor: boolean }>();
    const calcR = (count: number) => Math.max(15, Math.min(28, 12 + Math.sqrt(count) * 2.2));

    posMap.set(centerNode.key, {
      node: centerNode,
      x: cx,
      y: cy,
      r: calcR(centerNode.count) + 5,
      isCenter: true,
      isNeighbor: true,
    });

    ring1.forEach((n, idx) => {
      const angle = (idx / Math.max(1, ring1.length)) * Math.PI * 2 - Math.PI / 2;
      posMap.set(n.key, {
        node: n,
        x: cx + Math.cos(angle) * 125,
        y: cy + Math.sin(angle) * 105,
        r: calcR(n.count),
        isCenter: false,
        isNeighbor: true,
      });
    });

    ring2.forEach((n, idx) => {
      const angle = (idx / Math.max(1, ring2.length)) * Math.PI * 2 + 0.3;
      const rx = 265 + (idx % 2 === 0 ? 18 : -18);
      const ry = 188 + (idx % 2 === 0 ? 10 : -10);
      posMap.set(n.key, {
        node: n,
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
        r: Math.max(13, calcR(n.count) - 2),
        isCenter: false,
        isNeighbor: false,
      });
    });

    return {
      width,
      height,
      positioned: Array.from(posMap.values()),
      edges: relatedEdges
        .map((e) => ({
          ...e,
          from: posMap.get(e.source),
          to: posMap.get(e.target),
          highlighted: e.source === centerNode.key || e.target === centerNode.key,
        }))
        .filter((e) => e.from && e.to),
    };
  }, [etymologyGraph, visibleNodes, activeMorphemeKey]);

  const activeMorphemeNode = useMemo(() => {
    if (!etymologyGraph || !activeMorphemeKey) return null;
    return etymologyGraph.nodes.find((n) => n.key === activeMorphemeKey) ?? null;
  }, [etymologyGraph, activeMorphemeKey]);

  const activeMorphemeWords = useMemo(() => {
    if (!activeMorphemeNode) return [];
    return activeMorphemeNode.wordIds
      .map((id) => wordById.get(id))
      .filter((w): w is WordEntry => Boolean(w));
  }, [activeMorphemeNode, wordById]);

  return (
    <div className="space-y-5">
      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            id="dict-tab-list"
            type="button"
            onClick={() => setSubTab('list')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
              subTab === 'list'
                ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            単語帳検索 ({words.length.toLocaleString()})
          </button>
          <button
            id="dict-tab-etymology"
            type="button"
            onClick={() => setSubTab('etymology')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
              subTab === 'etymology'
                ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <GitBranch className="h-4 w-4" />
            インタラクティブ語源マップ ({etymologyGraph?.nodes.length ?? 0}パーツ)
          </button>
        </div>
      </div>

      {/* ==================== TAB 1: SEARCHABLE WORD LIST ==================== */}
      {subTab === 'list' && (
        <div className="space-y-4">
          <div className="surface-card grid gap-3 p-4 sm:grid-cols-12">
            <div className="relative sm:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="単語・日本語訳・番号・語源・頻出表現で検索..."
                className="input-field pl-9 text-xs"
              />
            </div>

            <select
              value={partFilter}
              onChange={(e) => {
                setPartFilter(e.target.value);
                setPage(1);
              }}
              className="input-field py-2 text-xs sm:col-span-2"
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
              onChange={(e) => {
                setCefrFilter(e.target.value as 'ALL' | CefrLevel);
                setPage(1);
              }}
              className="input-field py-2 text-xs sm:col-span-2"
            >
              <option value="ALL">全CEFR</option>
              {(['A1', 'A2', 'B1', 'B2', '未分類'] as CefrLevel[]).map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setPage(1);
              }}
              className="input-field py-2 text-xs sm:col-span-3"
            >
              <option value="ALL">全ステータス</option>
              <option value="mastered">習得済み</option>
              <option value="learning">学習中</option>
              <option value="review">要復習</option>
              <option value="unstudied">未学習</option>
            </select>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums dark:text-slate-400">
            <span>{filteredWords.length.toLocaleString()} 語がヒット</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                前へ
              </button>
              <span>
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                次へ
              </button>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {pagedWords.map((w) => {
              const st = progressMap[w.id]?.status ?? 'unstudied';
              const dot =
                st === 'mastered'
                  ? 'bg-emerald-500'
                  : st === 'review'
                  ? 'bg-rose-500'
                  : st === 'learning'
                  ? 'bg-sky-500'
                  : 'bg-slate-300 dark:bg-slate-700';

              return (
                <div
                  key={w.id}
                  onClick={() => setSelectedWord(w)}
                  className="surface-card flex cursor-pointer items-start justify-between gap-2 p-3.5 transition hover:border-teal-400 dark:hover:border-teal-500"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {String(w.id).padStart(4, '0')}
                      </span>
                      <span className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                        {w.word}
                      </span>
                      {w.primaryCefr !== '未分類' && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {w.primaryCefr}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                      {w.meanings.map((m) => m.text).join(' / ')}
                    </p>
                    {w.etymology && (
                      <p className="truncate text-[11px] text-teal-700/80 dark:text-teal-400/80">
                        {w.etymology.breakdown}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakEnglish(w.word);
                    }}
                    className="btn-ghost shrink-0 p-1.5"
                    title="発音を再生"
                  >
                    <Volume2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: INTERACTIVE ETYMOLOGY MAP ==================== */}
      {subTab === 'etymology' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="surface-card space-y-4 p-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={morphQuery}
                  onChange={(e) => setMorphQuery(e.target.value)}
                  placeholder="語源パーツを検索 (例: con-, -pos-, 運ぶ)..."
                  className="input-field py-2 pl-8 text-xs"
                />
              </div>
              <div className="flex gap-1.5">
                {(['ALL', 'prefix', 'root', 'suffix'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKindFilter(k)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      kindFilter === k
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {k === 'ALL' ? 'すべて' : KIND_COLOR[k].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive SVG Network */}
            <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70">
              <svg
                id="etymology-svg-map"
                viewBox={`0 0 ${graphLayout.width} ${graphLayout.height}`}
                className="h-[420px] w-full select-none"
              >
                {/* Edges */}
                {graphLayout.edges.map((e, idx) => (
                  <line
                    key={idx}
                    x1={e.from!.x}
                    y1={e.from!.y}
                    x2={e.to!.x}
                    y2={e.to!.y}
                    stroke={e.highlighted ? '#0d9488' : '#94a3b8'}
                    strokeOpacity={e.highlighted ? 0.65 : 0.18}
                    strokeWidth={e.highlighted ? Math.min(4, 1.5 + e.weight * 0.5) : 1}
                  />
                ))}

                {/* Nodes */}
                {graphLayout.positioned.map((item) => {
                  const style = KIND_COLOR[item.node.kind];
                  const opacity = item.isCenter || item.isNeighbor ? 1 : 0.65;
                  return (
                    <g
                      key={item.node.key}
                      transform={`translate(${item.x}, ${item.y})`}
                      onClick={() => setActiveMorphemeKey(item.node.key)}
                      className="cursor-pointer transition-opacity hover:opacity-100"
                      opacity={opacity}
                    >
                      {item.isCenter && (
                        <circle
                          r={item.r + 7}
                          fill="none"
                          stroke={style.fill}
                          strokeWidth="2"
                          strokeDasharray="4 4"
                          opacity="0.6"
                        />
                      )}
                      <circle
                        r={item.r}
                        fill={style.fill}
                        stroke={item.isCenter ? '#ffffff' : style.stroke}
                        strokeWidth={item.isCenter ? 3 : 1.5}
                      />
                      <text
                        textAnchor="middle"
                        dy="0.35em"
                        fill="#ffffff"
                        fontSize={item.isCenter ? 12 : 10}
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {item.node.label}
                      </text>
                      <text
                        textAnchor="middle"
                        y={item.r + 12}
                        className="fill-slate-600 dark:fill-slate-300"
                        fontSize="9.5"
                        fontWeight="600"
                      >
                        {item.node.meaning.slice(0, 8)} ({item.node.count})
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> 接頭辞 (Prefix)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> 語根 (Root)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> 接尾辞 (Suffix)
              </span>
              <span>ノードをクリックすると中心に展開し、同じ語源を共有する単語一覧が表示されます</span>
            </div>
          </div>

          {/* Right Panel: Selected Morpheme Words */}
          <div className="surface-card flex flex-col p-4 lg:col-span-4">
            {activeMorphemeNode ? (
              <>
                <div className="border-b border-slate-200/80 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${KIND_COLOR[activeMorphemeNode.kind].badge}`}>
                      {KIND_COLOR[activeMorphemeNode.kind].label}
                    </span>
                    <span className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                      {activeMorphemeNode.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                    コアイメージ: 「{activeMorphemeNode.meaning}」 — {activeMorphemeWords.length}語が共有
                  </p>
                </div>

                <div className="mt-3 max-h-[400px] flex-1 space-y-2 overflow-y-auto pr-1">
                  {activeMorphemeWords.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedWord(w)}
                      className="surface-subtle flex w-full items-start justify-between gap-2 p-2.5 text-left transition hover:border-teal-400 dark:hover:border-teal-500"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                            {String(w.id).padStart(4, '0')}
                          </span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">{w.word}</span>
                        </div>
                        <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                          {w.meanings[0]?.text}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-teal-700 dark:text-teal-400">
                          {w.etymology?.breakdown}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                語源ノードを選択してください
              </div>
            )}
          </div>
        </div>
      )}

      {/* Slide-over Word Detail Drawer */}
      <AnimatePresence>
        {selectedWord && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setSelectedWord(null)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="h-full w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-2xl dark:bg-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">単語詳細パネル</span>
                <button type="button" onClick={() => setSelectedWord(null)} className="btn-ghost p-1.5">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <WordDetailCard
                word={selectedWord}
                progress={progressMap[selectedWord.id]}
                onSelectMorpheme={(key) => {
                  setSelectedWord(null);
                  setSubTab('etymology');
                  setActiveMorphemeKey(key);
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
