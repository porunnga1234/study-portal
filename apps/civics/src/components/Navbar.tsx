import {
  Zap,
  BookOpen,
  BookMarked,
  Volume2,
  VolumeX,
  Database,
  BookmarkCheck,
  Wifi,
  WifiOff,
  Sun,
  Moon,
} from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import type { ThemeMode } from '../types/storage';

export type AppTab = 'online' | 'solo' | 'dictionary';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  reviewCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  inActiveMatch: boolean;
}

export function Navbar({
  activeTab,
  onSelectTab,
  reviewCount,
  soundEnabled,
  onToggleSound,
  theme,
  onToggleTheme,
  onOpenSettings,
  inActiveMatch,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600 ring-1 ring-sky-200 dark:bg-cyan-500/15 dark:text-cyan-400 dark:ring-cyan-500/30">
            <Zap className="h-4 w-4" />
          </div>
          <div className="hidden leading-tight md:block">
            <span className="block text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              公共クイズアリーナ
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              高校「公共」早押し対戦 & 高速学習
            </span>
          </div>
        </div>

        <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:ring-slate-800">
          <button
            type="button"
            disabled={inActiveMatch}
            onClick={() => onSelectTab('online')}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all sm:px-3 sm:text-sm ${
              activeTab === 'online'
                ? 'bg-white text-sky-700 shadow-sm ring-1 ring-slate-200/70 dark:bg-cyan-500 dark:text-slate-950 dark:ring-0'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>対戦</span>
          </button>

          <button
            type="button"
            disabled={inActiveMatch}
            onClick={() => onSelectTab('solo')}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all sm:px-3 sm:text-sm ${
              activeTab === 'solo'
                ? 'bg-white text-sky-700 shadow-sm ring-1 ring-slate-200/70 dark:bg-cyan-500 dark:text-slate-950 dark:ring-0'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>ソロ</span>
            {reviewCount > 0 && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeTab === 'solo'
                    ? 'bg-amber-100 text-amber-800 dark:bg-slate-950/20 dark:text-slate-950'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                }`}
                title="ソロ復習リスト登録数"
              >
                <BookmarkCheck className="h-2.5 w-2.5" />
                {reviewCount}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={inActiveMatch}
            onClick={() => onSelectTab('dictionary')}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all sm:px-3 sm:text-sm ${
              activeTab === 'dictionary'
                ? 'bg-white text-rose-700 shadow-sm ring-1 ring-slate-200/70 dark:bg-rose-500 dark:text-white dark:ring-0'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <BookMarked className="h-3.5 w-3.5" />
            <span>用語辞書</span>
          </button>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`hidden items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold lg:inline-flex ${
              isFirebaseConfigured
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20'
                : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800/80 dark:text-slate-400 dark:ring-slate-700/80'
            }`}
          >
            {isFirebaseConfigured ? (
              <>
                <Wifi className="h-3 w-3" />
                <span>RTDB接続可</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" />
                <span>ローカル</span>
              </>
            )}
          </span>

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-200/70 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            aria-label={theme === 'light' ? 'ダークモードに切替' : 'ライトモードに切替'}
            title={theme === 'light' ? 'ダークモードに切替' : 'ライトモードに切替'}
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4 text-slate-700" />
            ) : (
              <Sun className="h-4 w-4 text-amber-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-200/70 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            aria-label={soundEnabled ? '効果音をオフにする' : '効果音をオンにする'}
            title={soundEnabled ? '効果音 ON' : '効果音 OFF'}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400 dark:text-slate-500" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-100 px-2.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-200/70 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800 dark:hover:bg-slate-800"
            aria-label="データ管理とJSON出力"
            title="データ管理・引き継ぎ・questions.json出力"
          >
            <Database className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
            <span className="hidden sm:inline">データ</span>
          </button>
        </div>
      </div>
    </header>
  );
}
