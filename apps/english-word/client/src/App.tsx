import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  GraduationCap,
  Layers,
  Moon,
  Sparkles,
  Sun,
  Swords,
  Trophy,
} from 'lucide-react';
import type {
  DashboardStats,
  EtymologyGraphData,
  PublicUser,
  WordEntry,
  WordProgress,
} from '@shared/types';
import { api, invalidateVaultCache } from './lib/api';
import { soundEngine } from './lib/audio';
import { BattleView } from './components/BattleView';
import { DashboardView } from './components/DashboardView';
import { DictionaryView } from './components/DictionaryView';
import { FlashcardView } from './components/FlashcardView';
import {
  GrandEffectsOverlay,
  setGlobalEffectLevel,
  triggerGrandEffect,
  type EffectLevel,
} from './components/GrandEffectsOverlay';
import { LeaderboardView } from './components/LeaderboardView';
import { QuizView, type QuizPreset } from './components/QuizView';

type TabId = 'dashboard' | 'quiz' | 'flashcards' | 'dictionary' | 'battle' | 'leaderboard';

export const App: React.FC = () => {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('leap_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');

  const [words, setWords] = useState<WordEntry[]>([]);
  const [parts, setParts] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [etymologyGraph, setEtymologyGraph] = useState<EtymologyGraphData | null>(null);
  const [progressMap, setProgressMap] = useState<Record<number, WordProgress>>({});
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);

  const [quizPreset, setQuizPreset] = useState<QuizPreset | null>(null);
  const [initialMorpheme, setInitialMorpheme] = useState<string | null>(null);
  const [initialRoomCode, setInitialRoomCode] = useState<string | null>(() => {
    try {
      const p = new URLSearchParams(window.location.search).get('room');
      return p ? p.trim().toUpperCase() : null;
    } catch {
      return null;
    }
  });

  const [onlineCount, setOnlineCount] = useState<number>(1);

  const [effectLevel, setEffectLevel] = useState<EffectLevel>(() => {
    try {
      const saved = localStorage.getItem('leap_effect_level');
      if (saved === 'off' || saved === 'standard' || saved === 'grand') return saved;
    } catch {
      // ignore
    }
    return 'grand';
  });

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('leap_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Sync sound engine & effect level
  useEffect(() => {
    soundEngine.enabled = user?.soundEnabled ?? true;
    soundEngine.grandMode = effectLevel === 'grand';
    try {
      localStorage.setItem('leap_effect_level', effectLevel);
    } catch {
      // ignore
    }
  }, [user?.soundEnabled, effectLevel]);

  const refreshUserData = useCallback(async () => {
    try {
      const [meRes, wordsRes, etymRes, progRes, statsRes, ovRes] = await Promise.all([
        api.getMe(),
        api.getWords(),
        api.getEtymologyGraph(),
        api.getProgress(),
        api.getDashboardStats(),
        api.getOverview(),
      ]);
      setUser(meRes.user);
      setWords(wordsRes.words);
      setParts(wordsRes.parts);
      setCategories(wordsRes.categories);
      setEtymologyGraph(etymRes);
      setProgressMap(progRes.progress);
      setDashboardStats(statsRes);
      setOnlineCount(ovRes.onlineCount);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  // Load user & vault data on mount and whenever site-wide gate or account updates
  useEffect(() => {
    refreshUserData();

    const handleGateUnlocked = () => {
      invalidateVaultCache();
      refreshUserData();
    };
    const handleAccountChange = () => {
      refreshUserData();
    };

    window.addEventListener('studyportal:gate-unlocked', handleGateUnlocked);
    window.addEventListener('studyportal:account', handleAccountChange);
    return () => {
      window.removeEventListener('studyportal:gate-unlocked', handleGateUnlocked);
      window.removeEventListener('studyportal:account', handleAccountChange);
    };
  }, [refreshUserData]);

  // If invite link `?room=` is present, navigate to Battle tab
  useEffect(() => {
    if (user && initialRoomCode) {
      setActiveTab('battle');
    }
  }, [user, initialRoomCode]);

  const handleProgressUpdated = useCallback((p: WordProgress) => {
    setProgressMap((prev) => ({ ...prev, [p.wordId]: p }));
    api.getDashboardStats().then(setDashboardStats).catch(() => {});
  }, []);

  const navItems: Array<{ id: TabId; label: string; mobileLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'ホーム', mobileLabel: 'ホーム', icon: BarChart3 },
    { id: 'quiz', label: 'ソロ学習', mobileLabel: '学習', icon: GraduationCap },
    { id: 'flashcards', label: 'カード', mobileLabel: 'カード', icon: Layers },
    { id: 'dictionary', label: '単語帳・語源', mobileLabel: '単語帳', icon: BookOpen },
    { id: 'battle', label: '対戦', mobileLabel: '対戦', icon: Swords },
    { id: 'leaderboard', label: 'ランキング', mobileLabel: '順位', icon: Trophy },
  ];

  const cycleEffectLevel = () => {
    const next: EffectLevel =
      effectLevel === 'grand' ? 'standard' : effectLevel === 'standard' ? 'off' : 'grand';
    setEffectLevel(next);
    setGlobalEffectLevel(next);
    if (next === 'grand') {
      soundEngine.grandMode = true;
      soundEngine.playMastered();
      window.setTimeout(() => {
        triggerGrandEffect({ kind: 'combo', combo: 5, label: '✨ 荘厳エフェクト ON!' });
      }, 30);
    } else if (next === 'standard') {
      soundEngine.grandMode = false;
      soundEngine.playCorrect();
      window.setTimeout(() => {
        triggerGrandEffect({ kind: 'correct' });
      }, 30);
    }
  };

  const effectLabel = effectLevel === 'grand' ? '荘厳' : effectLevel === 'standard' ? '標準' : '軽量';

  return (
    <div className="min-h-screen bg-slate-50 pb-[calc(4.75rem+env(safe-area-inset-bottom))] text-slate-900 dark:bg-slate-950 dark:text-slate-100 md:pb-10">
      <GrandEffectsOverlay level={effectLevel} />

      {/* Slim Translucent Top Navigation Bar (below Study Portal fixed header) */}
      <header className="apple-chrome sticky top-0 z-40 border-b border-slate-200/70 dark:border-slate-800/80">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-3 sm:h-14 sm:px-6">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm dark:bg-teal-500 dark:text-slate-950">
                <GraduationCap className="h-4.5 w-4.5" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                  LEAP Vocab Arena
                </div>
                <div className="hidden text-[10px] font-semibold text-slate-500 sm:block">
                  2,300 Words Mastery &amp; Battle
                </div>
              </div>
            </button>

            <nav className="hidden items-center gap-1 md:flex" aria-label="メインナビゲーション">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-${item.id}`}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      if (item.id === 'dashboard') {
                        api.getDashboardStats().then(setDashboardStats).catch(() => {});
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      active
                        ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="effect-level-btn"
              type="button"
              onClick={cycleEffectLevel}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                effectLevel === 'grand'
                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'border-slate-200 bg-white/80 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
              title="エフェクト演出モード切替（荘厳 / 標準 / 軽量）"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">演出:</span>
              <span>{effectLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="btn-ghost p-2"
              title={darkMode ? 'ライトモードへ切替' : 'ダークモードへ切替'}
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-600" />}
            </button>

            {user && (
              <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-3 text-xs dark:border-slate-800 dark:bg-slate-900 sm:flex">
                <div
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: user.avatarColor }}
                >
                  {user.avatarInitials}
                </div>
                <span className="font-bold text-slate-800 dark:text-slate-200">{user.username}</span>
                <span className="font-mono text-[11px] font-semibold text-teal-600 tabular-nums dark:text-teal-400">
                  {user.rating}
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      {loading || !user ? (
        <div className="flex min-h-[60vh] items-center justify-center text-sm font-medium text-slate-500">
          読み込み中...
        </div>
      ) : (
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              user={user}
              stats={dashboardStats}
              onStartQuizPreset={(preset) => {
                setQuizPreset(preset);
                setActiveTab('quiz');
              }}
              onGoBattle={() => setActiveTab('battle')}
              onUserUpdated={setUser}
              onDataChanged={refreshUserData}
            />
          )}

          {activeTab === 'quiz' && (
            <QuizView
              user={user}
              words={words}
              parts={parts}
              categories={categories}
              progressMap={progressMap}
              preset={quizPreset}
              onPresetConsumed={() => setQuizPreset(null)}
              onProgressUpdated={handleProgressUpdated}
              onSelectMorpheme={(key) => {
                setInitialMorpheme(key);
                setActiveTab('dictionary');
              }}
            />
          )}

          {activeTab === 'flashcards' && (
            <FlashcardView
              user={user}
              words={words}
              parts={parts}
              progressMap={progressMap}
              onProgressUpdated={handleProgressUpdated}
              onSelectMorpheme={(key) => {
                setInitialMorpheme(key);
                setActiveTab('dictionary');
              }}
            />
          )}

          {activeTab === 'dictionary' && (
            <DictionaryView
              words={words}
              parts={parts}
              progressMap={progressMap}
              etymologyGraph={etymologyGraph}
              initialMorpheme={initialMorpheme}
              onInitialMorphemeConsumed={() => setInitialMorpheme(null)}
            />
          )}

          {activeTab === 'battle' && (
            <BattleView
              user={user}
              socket={null}
              words={words}
              parts={parts}
              onlineCount={onlineCount}
              initialRoomCode={initialRoomCode}
              onInitialRoomCodeConsumed={() => setInitialRoomCode(null)}
              onBattleFinishedRefresh={refreshUserData}
            />
          )}

          {activeTab === 'leaderboard' && <LeaderboardView user={user} />}
        </main>
      )}

      {/* Mobile Fixed Bottom Navigation */}
      {user && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-6 border-t border-slate-200 bg-white/95 px-1 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 md:hidden"
          aria-label="モバイルナビゲーション"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${
                  active
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                <span className="truncate">{item.mobileLabel}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
};
