import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BookCheck,
  BookOpen,
  Download,
  Flame,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardStats, PublicUser, WordProgress } from '@shared/types';
import { api } from '../lib/api';

interface DashboardViewProps {
  user: PublicUser;
  stats: DashboardStats | null;
  onStartQuizPreset: (preset: {
    rangeStart?: number;
    rangeEnd?: number;
    targetFilter?: 'all' | 'unmastered' | 'review';
    autoStart?: boolean;
  }) => void;
  onGoBattle: () => void;
  onUserUpdated: (user: PublicUser) => void;
  onDataChanged: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  stats,
  onStartQuizPreset,
  onGoBattle,
  onUserUpdated,
  onDataChanged,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const totalWords = stats?.totalWords ?? 2300;
  const mastered = stats?.masteredCount ?? 0;
  const learning = stats?.learningCount ?? 0;
  const review = stats?.reviewCount ?? 0;
  const unstudied = stats?.unstudiedCount ?? totalWords;
  const masteryPct = totalWords > 0 ? Math.round((mastered / totalWords) * 1000) / 10 : 0;

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.min(100, masteryPct) / 100) * circumference;

  const recent14 = (stats?.dailyActivity ?? []).slice(-14).map((d) => ({
    ...d,
    shortDate: d.date.slice(5),
  }));

  const handleToggleSetting = async (
    patch: Partial<{ masteryThreshold: number; soundEnabled: boolean; animationsEnabled: boolean }>
  ) => {
    try {
      const res = await api.updateSettings(patch);
      onUserUpdated(res.user);
      if (patch.masteryThreshold !== undefined) {
        onDataChanged();
      }
    } catch {
      // ignore
    }
  };

  const handleExport = async () => {
    try {
      const data = await api.exportProgress();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leap_progress_${user.username}_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice('学習データをJSONファイルとしてエクスポートしました。');
    } catch {
      setNotice('エクスポートに失敗しました。');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { records?: WordProgress[] };
      if (!Array.isArray(parsed.records)) {
        throw new Error('無効なJSON形式です。');
      }
      const res = await api.importProgress(parsed.records);
      setNotice(`${res.importedCount}件の学習記録をインポートしました。`);
      onDataChanged();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'インポートに失敗しました。');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReset = async () => {
    if (!window.confirm('学習履歴と習熟度をすべてリセットしますか？（この操作は取り消せません）')) return;
    setBusy(true);
    try {
      await api.resetProgress();
      setNotice('学習履歴をリセットしました。');
      onDataChanged();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-medium text-teal-800 dark:border-teal-900 dark:bg-teal-950/60 dark:text-teal-200">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-bold opacity-70 hover:opacity-100">
            閉じる
          </button>
        </div>
      )}

      {/* Top Hero Row: SVG Mastery Ring + 4 Status Cards + CTAs */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="surface-card flex flex-col items-center justify-between gap-6 p-6 sm:flex-row lg:col-span-5">
          <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
            <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                className="text-slate-100 dark:text-slate-800"
              />
              <motion.circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="url(#masteryGrad)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: user.animationsEnabled ? 0.9 : 0, ease: 'easeOut' }}
              />
              <defs>
                <linearGradient id="masteryGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0d9488" />
                  <stop offset="100%" stopColor="#0284c7" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
                {masteryPct}%
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">習得率</span>
            </div>
          </div>

          <div className="flex-1 space-y-3 text-center sm:text-left">
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {user.username} の学習ステータス
              </div>
              <div className="mt-0.5 text-xl font-extrabold text-slate-900 tabular-nums dark:text-white">
                {mastered.toLocaleString()} <span className="text-sm font-medium text-slate-400">/ {totalWords.toLocaleString()} 語</span>
              </div>
              <div className="mt-1 flex flex-wrap justify-center gap-3 text-xs text-slate-500 tabular-nums dark:text-slate-400 sm:justify-start">
                <span>今日: <strong className="text-slate-800 dark:text-slate-200">{stats?.todayAnswers ?? 0}問</strong></span>
                <span>正答率: <strong className="text-slate-800 dark:text-slate-200">{stats?.accuracy ?? 0}%</strong></span>
                <span>レート: <strong className="text-teal-600 dark:text-teal-400">{user.rating}</strong></span>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
              <button
                type="button"
                onClick={() => onStartQuizPreset({ targetFilter: 'all' })}
                className="btn-primary px-3.5 py-2 text-xs"
              >
                <Play className="h-3.5 w-3.5" />
                ソロ学習へ
              </button>
              <button
                type="button"
                disabled={review === 0}
                onClick={() => onStartQuizPreset({ targetFilter: 'review', autoStart: true })}
                className="btn-secondary border-rose-200 px-3.5 py-2 text-xs text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                要復習だけ即復習 ({review})
              </button>
              <button type="button" onClick={onGoBattle} className="btn-secondary px-3.5 py-2 text-xs">
                <Swords className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                対戦アリーナ
              </button>
            </div>
          </div>
        </div>

        {/* 4 Status Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
          <div className="surface-card flex flex-col justify-between p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">習得済み</span>
              <BookCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-3 text-3xl font-extrabold text-emerald-600 tabular-nums dark:text-emerald-400">
              {mastered.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              連続{user.masteryThreshold}回正解で達成
            </div>
          </div>

          <div className="surface-card flex flex-col justify-between p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">学習中</span>
              <Flame className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="mt-3 text-3xl font-extrabold text-sky-600 tabular-nums dark:text-sky-400">
              {learning.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">あと1〜2回で習得</div>
          </div>

          <button
            type="button"
            onClick={() => review > 0 && onStartQuizPreset({ targetFilter: 'review', autoStart: true })}
            className="surface-card flex flex-col justify-between p-4 text-left transition hover:border-rose-300 dark:hover:border-rose-800"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">要復習</span>
              <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="mt-3 text-3xl font-extrabold text-rose-600 tabular-nums dark:text-rose-400">
              {review.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-rose-600/80 dark:text-rose-400">
              {review > 0 ? 'タップで即復習' : '要復習なし'}
            </div>
          </button>

          <div className="surface-card flex flex-col justify-between p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">未学習</span>
              <BookOpen className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 text-3xl font-extrabold text-slate-700 tabular-nums dark:text-slate-300">
              {unstudied.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">残りの未着手単語</div>
          </div>
        </div>
      </div>

      {/* 100-word Interactive Heatmap */}
      <div className="surface-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              100語ブロック別 習熟度ヒートマップ
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ブロックをクリックすると、その番号範囲を出題設定に即反映します
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-200 dark:bg-slate-800" /> 0%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-teal-200 dark:bg-teal-900" /> 25%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-teal-500" /> 70%+
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" /> 100%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8">
          {(stats?.blocks ?? []).map((b) => {
            const pct = b.total > 0 ? Math.round((b.mastered / b.total) * 100) : 0;
            let bg = 'bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700';
            if (pct === 100) {
              bg = 'bg-emerald-600 text-white border-emerald-600';
            } else if (pct >= 60) {
              bg = 'bg-teal-500 text-white border-teal-500';
            } else if (pct >= 25) {
              bg = 'bg-teal-200/90 text-teal-950 border-teal-300 dark:bg-teal-900/70 dark:text-teal-100 dark:border-teal-800';
            } else if (pct > 0 || b.learning > 0 || b.review > 0) {
              bg = 'bg-sky-100/90 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-900';
            }

            return (
              <button
                key={b.startId}
                type="button"
                onClick={() => onStartQuizPreset({ rangeStart: b.startId, rangeEnd: b.endId })}
                className={`rounded-xl border p-2.5 text-left transition hover:scale-[1.02] hover:shadow-sm ${bg}`}
                title={`No.${b.startId}-${b.endId}: 習得 ${b.mastered}/${b.total}, 要復習 ${b.review}`}
              >
                <div className="font-mono text-[11px] font-bold tabular-nums opacity-85">
                  {b.startId}-{b.endId}
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-base font-extrabold tabular-nums">{pct}%</span>
                  {b.review > 0 && (
                    <span className="rounded bg-rose-500/90 px-1 text-[10px] font-bold text-white tabular-nums">
                      !{b.review}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Charts Row: Recent 14-day Trend + CEFR & Category Bars */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="surface-card p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">直近14日間の学習推移</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">日別の解答数と正解数</p>
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
              累計 {stats?.totalAnswers ?? 0} 問
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={recent14} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="totalFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(148,163,184,0.25)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="解答数"
                  stroke="#0d9488"
                  strokeWidth={2.2}
                  fill="url(#totalFill)"
                />
                <Area
                  type="monotone"
                  dataKey="correct"
                  name="正解数"
                  stroke="#0284c7"
                  strokeWidth={2}
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CEFR Achievement */}
        <div className="surface-card p-5 lg:col-span-5">
          <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">CEFRレベル別 達成率</h2>
          <div className="space-y-3.5">
            {(stats?.cefrStats ?? []).map((c) => {
              const pct = c.total > 0 ? Math.round((c.mastered / c.total) * 1000) / 10 : 0;
              return (
                <div key={c.level} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{c.level}</span>
                    <span className="text-slate-500 tabular-nums dark:text-slate-400">
                      {c.mastered} / {c.total} 語 ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-500 to-sky-500 transition-all duration-500"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Progress + 90-day Activity Calendar */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="surface-card p-5 lg:col-span-6">
          <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">主要カテゴリ別 達成率</h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(stats?.categoryStats ?? []).slice(0, 10).map((cat) => {
              const pct = cat.total > 0 ? Math.round((cat.mastered / cat.total) * 100) : 0;
              return (
                <div key={cat.category} className="surface-subtle p-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-semibold text-slate-700 dark:text-slate-200">{cat.category}</span>
                    <span className="ml-2 shrink-0 text-slate-500 tabular-nums dark:text-slate-400">
                      {cat.mastered}/{cat.total}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-teal-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="surface-card p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">日別学習カレンダー（直近90日）</h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">1マス = 1日</span>
          </div>
          <div className="grid grid-cols-15 gap-1.5" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>
            {(stats?.dailyActivity ?? []).map((day) => {
              let cls = 'bg-slate-100 dark:bg-slate-800';
              if (day.total >= 40) cls = 'bg-emerald-600';
              else if (day.total >= 20) cls = 'bg-teal-500';
              else if (day.total >= 5) cls = 'bg-teal-300 dark:bg-teal-700';
              else if (day.total > 0) cls = 'bg-teal-100 dark:bg-teal-900';

              return (
                <div
                  key={day.date}
                  className={`aspect-square rounded-[4px] ${cls}`}
                  title={`${day.date}: ${day.total}問 (正答率 ${day.accuracy}%)`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Preferences & Data Backup */}
      <div className="surface-card p-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Sliders className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          学習設定・データ管理
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700">
              <span className="font-medium text-slate-600 dark:text-slate-400">習得条件:</span>
              {[2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleToggleSetting({ masteryThreshold: n })}
                  className={`rounded-lg px-2 py-0.5 font-bold tabular-nums transition ${
                    user.masteryThreshold === n
                      ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  連続{n}回
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleToggleSetting({ soundEnabled: !user.soundEnabled })}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              {user.soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-teal-600" /> : <VolumeX className="h-3.5 w-3.5 text-slate-400" />}
              効果音: {user.soundEnabled ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => handleToggleSetting({ animationsEnabled: !user.animationsEnabled })}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              演出: {user.animationsEnabled ? 'リッチ' : '軽量'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleExport} className="btn-secondary px-3 py-1.5 text-xs">
              <Download className="h-3.5 w-3.5" />
              JSONエクスポート
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <Upload className="h-3.5 w-3.5" />
              インポート
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleReset}
              className="btn-secondary border-rose-200 px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              リセット
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
