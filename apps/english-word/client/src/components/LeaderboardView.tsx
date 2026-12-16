import React, { useEffect, useState } from 'react';
import { Award, BookCheck, Flame, Percent, Swords, Trophy, Zap } from 'lucide-react';
import type { LeaderboardCategory, LeaderboardResponse, PublicUser } from '@shared/types';
import { api } from '../lib/api';

interface LeaderboardViewProps {
  user: PublicUser;
}

const CATEGORIES: Array<{ id: LeaderboardCategory; label: string; unit: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'mastered', label: '習得単語数', unit: '語', icon: BookCheck },
  { id: 'totalAnswers', label: '累計解答数', unit: '問', icon: Zap },
  { id: 'todayAnswers', label: '今日の解答数', unit: '問', icon: Flame },
  { id: 'accuracy', label: '正答率 (10問+)', unit: '%', icon: Percent },
  { id: 'rating', label: '対戦レート', unit: 'pt', icon: Swords },
];

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({ user }) => {
  const [category, setCategory] = useState<LeaderboardCategory>('mastered');
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getLeaderboard(category)
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category]);

  const currentMeta = CATEGORIES.find((c) => c.id === category)!;
  const top3 = (data?.entries ?? []).slice(0, 3);
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">リアルタイム総合ランキング</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            5つの部門で全国の学習者と競い合えます（動物キーは非公開）
          </p>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              id={`lb-tab-${cat.id}`}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Current User Rank + Gap Bar */}
      {data?.currentUser && (
        <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-extrabold text-white"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.avatarInitials}
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                あなたの現在順位（{currentMeta.label}）
              </div>
              <div className="flex items-baseline gap-2.5 tabular-nums">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {data.currentUser.rank ? `#${data.currentUser.rank}` : '圏外'}
                </span>
                <span className="text-sm font-bold text-teal-600 dark:text-teal-400">
                  {data.currentUser.value.toLocaleString()} {currentMeta.unit}
                </span>
              </div>
            </div>
          </div>

          <div className="min-w-[220px] flex-1 max-w-sm">
            {data.currentUser.rank === 1 ? (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                <Trophy className="h-3.5 w-3.5" />
                現在この部門の1位です
              </div>
            ) : data.currentUser.gapToNext !== null && data.currentUser.nextRankValue !== null ? (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400">次の順位まであと</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {data.currentUser.gapToNext} {currentMeta.unit}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-teal-500"
                    style={{
                      width: `${
                        data.currentUser.nextRankValue > 0
                          ? Math.min(100, Math.round((data.currentUser.value / data.currentUser.nextRankValue) * 100))
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {category === 'accuracy' ? '10問以上解答するとランキングに参加できます' : '学習を進めると順位が表示されます'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top 3 Podium */}
      {!loading && podiumOrder.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          {podiumOrder.map((entry) => {
            const isFirst = entry.rank === 1;
            const badgeStyle =
              entry.rank === 1
                ? 'border-amber-300 bg-amber-50/70 dark:border-amber-700/80 dark:bg-amber-950/30'
                : entry.rank === 2
                ? 'border-slate-300 bg-slate-50/90 dark:border-slate-700 dark:bg-slate-900/80'
                : 'border-orange-200 bg-orange-50/50 dark:border-orange-900/70 dark:bg-orange-950/25';
            const rankColor =
              entry.rank === 1
                ? 'text-amber-600 dark:text-amber-400'
                : entry.rank === 2
                ? 'text-slate-500 dark:text-slate-300'
                : 'text-orange-600 dark:text-orange-400';

            return (
              <div
                key={entry.userId}
                className={`rounded-2xl border p-5 text-center shadow-sm ${badgeStyle} ${
                  isFirst ? 'sm:-translate-y-2' : ''
                }`}
              >
                <div className={`mb-2 inline-flex items-center gap-1 text-xs font-extrabold uppercase ${rankColor}`}>
                  {isFirst ? <Trophy className="h-4 w-4" /> : <Award className="h-4 w-4" />}
                  RANK #{entry.rank}
                </div>
                <div
                  className="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-sm font-extrabold text-white shadow-sm"
                  style={{ backgroundColor: entry.avatarColor }}
                >
                  {entry.avatarInitials}
                </div>
                <div className="mt-2.5 truncate text-sm font-bold text-slate-900 dark:text-white">
                  {entry.username}
                </div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
                  {entry.value.toLocaleString()}
                  <span className="ml-1 text-xs font-semibold text-slate-500">{currentMeta.unit}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Ranked Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">順位</th>
                <th className="px-4 py-3">学習者</th>
                <th className="px-4 py-3 text-right">{currentMeta.label}</th>
                <th className="hidden px-4 py-3 text-right sm:table-cell">習得語数</th>
                <th className="hidden px-4 py-3 text-right sm:table-cell">正答率</th>
                <th className="hidden px-4 py-3 text-right md:table-cell">対戦レート</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {(data?.entries ?? []).map((entry) => {
                const isMe = entry.userId === user.id;
                return (
                  <tr
                    key={entry.userId}
                    className={
                      isMe
                        ? 'bg-teal-50/70 font-semibold dark:bg-teal-950/35'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-900/50'
                    }
                  >
                    <td className="px-4 py-3 font-mono font-bold text-slate-600 tabular-nums dark:text-slate-300">
                      #{entry.rank}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                          style={{ backgroundColor: entry.avatarColor }}
                        >
                          {entry.avatarInitials}
                        </div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {entry.username}
                          {isMe && (
                            <span className="ml-2 rounded bg-teal-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              YOU
                            </span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-teal-700 tabular-nums dark:text-teal-400">
                      {entry.value.toLocaleString()} {currentMeta.unit}
                    </td>
                    <td className="hidden px-4 py-3 text-right text-slate-600 tabular-nums dark:text-slate-400 sm:table-cell">
                      {entry.masteredCount.toLocaleString()}
                    </td>
                    <td className="hidden px-4 py-3 text-right text-slate-600 tabular-nums dark:text-slate-400 sm:table-cell">
                      {entry.accuracy}%
                    </td>
                    <td className="hidden px-4 py-3 text-right font-mono text-slate-600 tabular-nums dark:text-slate-400 md:table-cell">
                      {entry.rating}
                    </td>
                  </tr>
                );
              })}
              {!loading && (data?.entries.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    まだランキング対象者がいません
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
