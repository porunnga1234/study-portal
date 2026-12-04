import { useState, useMemo } from 'react';
import {
  Copy,
  Check,
  Crown,
  Users,
  Play,
  LogOut,
  SlidersHorizontal,
  BookMarked,
  Gauge,
  AlertOctagon,
  RefreshCw,
  Trophy,
  Bot,
  Globe,
  Lock,
} from 'lucide-react';
import { getAllUnits, getQuestionsByUnits } from '../../lib/quizUtils';
import {
  ANSWER_FORMAT_LABELS,
  OTETSUKI_LABELS,
  TEXT_SPEED_LABELS,
  type AnswerFormat,
  type OtetsukiPenalty,
  type RoomSettings,
  type RoomState,
  type TextSpeed,
  type WinRuleType,
} from '../../types/room';

import { RoomChat } from './RoomChat';

interface RoomLobbyProps {
  room: RoomState;
  playerId: string;
  isDemoMode: boolean;
  onUpdateSettings: (settings: RoomSettings) => Promise<void>;
  onUpdateVisibility: (isPublic: boolean) => Promise<void>;
  onSendChat: (text: string) => Promise<void>;
  onStartMatch: (settings: RoomSettings) => Promise<void>;
  onLeave: () => Promise<void>;
}

const POINT_TARGETS = [3, 5, 7, 10];
const QUESTION_TARGETS = [5, 10, 15, 20];

export function RoomLobby({
  room,
  playerId,
  isDemoMode,
  onUpdateSettings,
  onUpdateVisibility,
  onSendChat,
  onStartMatch,
  onLeave,
}: RoomLobbyProps) {
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);

  const isHost = room.hostId === playerId;
  const settings = room.settings;
  const allUnits = useMemo(() => getAllUnits(), []);
  const matchingCount = useMemo(
    () => getQuestionsByUnits(settings.units).length,
    [settings.units]
  );

  const players = useMemo(
    () =>
      Object.values(room.players).sort((a, b) => a.joinedAt - b.joinedAt),
    [room.players]
  );

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const patchSettings = (partial: Partial<RoomSettings>) => {
    if (!isHost) return;
    void onUpdateSettings({ ...settings, ...partial });
  };

  const toggleUnit = (unitName: string) => {
    if (!isHost) return;
    const current = settings.units;
    if (current.includes(unitName)) {
      patchSettings({ units: current.filter((u) => u !== unitName) });
    } else {
      patchSettings({ units: [...current, unitName] });
    }
  };

  const handleWinRuleTypeChange = (winRuleType: WinRuleType) => {
    if (!isHost) return;
    const defaultTarget = winRuleType === 'points' ? 5 : 10;
    patchSettings({ winRuleType, winTarget: defaultTarget });
  };

  const handleStart = async () => {
    if (!isHost || matchingCount === 0 || starting) return;
    setStarting(true);
    try {
      await onStartMatch(settings);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="animate-fade-slide-up mx-auto max-w-5xl space-y-5">
      {/* Top Room Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              {isDemoMode ? 'オフライン模擬対戦ロビー' : 'オンライン対戦ロビー'}
            </span>
            {!isDemoMode && (
              <button
                type="button"
                disabled={!isHost}
                onClick={() => void onUpdateVisibility(room.isPublic === false)}
                title={isHost ? 'クリックして公開／非公開を切り替え' : undefined}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 transition ${
                  room.isPublic !== false
                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30'
                    : 'bg-slate-100 text-slate-700 ring-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
                } disabled:cursor-default disabled:opacity-90`}
              >
                {room.isPublic !== false ? (
                  <>
                    <Globe className="h-3 w-3" />
                    <span>公開ルーム{isHost ? '（切替可）' : ''}</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3" />
                    <span>非公開{isHost ? '（切替可）' : ''}</span>
                  </>
                )}
              </button>
            )}
            {isDemoMode && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
                <Bot className="h-3 w-3" />
                CPU対戦デモ
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-2xl font-extrabold tracking-[0.18em] text-sky-600 sm:text-3xl dark:text-cyan-300">
              {room.code}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-700"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>コピー済み</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>コードをコピー</span>
                </>
              )}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void onLeave()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-700 hover:ring-rose-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 dark:hover:ring-rose-500/30"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>ルームを退出</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Players Panel */}
        <section className="space-y-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 lg:col-span-4 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Users className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
              <span>参加メンバー ({players.length}人)</span>
            </h2>
          </div>

          <ul className="space-y-2">
            {players.map((p) => {
              const isMe = p.id === playerId;
              const isRoomHost = p.id === room.hostId;
              return (
                <li
                  key={p.id}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 ring-1 ${
                    isMe
                      ? 'bg-sky-50/70 ring-sky-200 dark:bg-cyan-500/10 dark:ring-cyan-500/30'
                      : 'bg-slate-50 ring-slate-200/70 dark:bg-slate-950/70 dark:ring-slate-800'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        p.connected !== false ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    />
                    <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {p.name}
                    </span>
                    {isMe && (
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-cyan-500/20 dark:text-cyan-300">
                        自分
                      </span>
                    )}
                  </div>
                  {isRoomHost && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                      <Crown className="h-3 w-3" />
                      ホスト
                    </span>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Start Match CTA */}
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            {isHost ? (
              <button
                type="button"
                disabled={matchingCount === 0 || starting}
                onClick={() => void handleStart()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-sky-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none dark:bg-cyan-500 dark:text-slate-950 dark:shadow-lg dark:shadow-cyan-500/10 dark:hover:bg-cyan-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>
                  {starting
                    ? '対戦を準備中...'
                    : `対戦を開始する（対象 ${matchingCount}問）`}
                </span>
              </button>
            ) : (
              <div className="rounded-xl bg-slate-50 p-3.5 text-center text-xs font-medium text-slate-500 ring-1 ring-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800">
                ホストがルールを設定し、対戦を開始するのを待っています...
              </div>
            )}
          </div>
        </section>

        {/* Right: Host Room Settings Panel (All 6 Settings) */}
        <section className="space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 lg:col-span-8 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <SlidersHorizontal className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
              <span>部屋設定（6項目）</span>
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isHost ? 'ホストはリアルタイムで変更できます' : 'ホストの設定が自動同期されます'}
            </span>
          </div>

          {/* 1. 解答形式 */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              1. 解答形式
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['choice4', 'panel', 'text'] as AnswerFormat[]).map((fmt) => {
                const active = settings.answerFormat === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    disabled={!isHost}
                    onClick={() => patchSettings({ answerFormat: fmt })}
                    className={`rounded-xl px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
                      active
                        ? 'bg-sky-50 text-sky-700 ring-2 ring-sky-500 dark:bg-cyan-500/20 dark:text-cyan-200 dark:ring-cyan-400'
                        : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 hover:text-slate-900 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                    } disabled:cursor-default`}
                  >
                    {ANSWER_FORMAT_LABELS[fmt]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. 勝敗ルール */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Trophy className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
              <span>2. 勝敗ルール</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!isHost}
                onClick={() => handleWinRuleTypeChange('points')}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                  settings.winRuleType === 'points'
                    ? 'bg-sky-50 text-sky-700 ring-2 ring-sky-500 dark:bg-cyan-500/20 dark:text-cyan-200 dark:ring-cyan-400'
                    : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800'
                } disabled:cursor-default`}
              >
                先取ポイント制
              </button>
              <button
                type="button"
                disabled={!isHost}
                onClick={() => handleWinRuleTypeChange('questions')}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                  settings.winRuleType === 'questions'
                    ? 'bg-sky-50 text-sky-700 ring-2 ring-sky-500 dark:bg-cyan-500/20 dark:text-cyan-200 dark:ring-cyan-400'
                    : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800'
                } disabled:cursor-default`}
              >
                問題数固定制
              </button>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {(settings.winRuleType === 'points'
                ? POINT_TARGETS
                : QUESTION_TARGETS
              ).map((val) => {
                const active = settings.winTarget === val;
                return (
                  <button
                    key={val}
                    type="button"
                    disabled={!isHost}
                    onClick={() => patchSettings({ winTarget: val })}
                    className={`rounded-lg px-3.5 py-1.5 font-mono text-xs font-bold transition ${
                      active
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                        : 'bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-300 dark:ring-slate-800 dark:hover:bg-slate-800'
                    } disabled:cursor-default`}
                  >
                    {settings.winRuleType === 'points' ? `${val}pt 先取` : `全 ${val}問`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. 文字送り速度 */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Gauge className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
              <span>3. 文字送り速度</span>
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['slow', 'normal', 'fast', 'ultra'] as TextSpeed[]).map((spd) => {
                const active = settings.textSpeed === spd;
                return (
                  <button
                    key={spd}
                    type="button"
                    disabled={!isHost}
                    onClick={() => patchSettings({ textSpeed: spd })}
                    className={`rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                      active
                        ? 'bg-sky-50 text-sky-700 ring-2 ring-sky-500 dark:bg-cyan-500/20 dark:text-cyan-200 dark:ring-cyan-400'
                        : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800'
                    } disabled:cursor-default`}
                  >
                    {TEXT_SPEED_LABELS[spd]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. お手つき & 5. エンドレスチャンス */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <AlertOctagon className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                <span>4. お手つきペナルティ</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(
                  ['none', 'minus1', 'skip1', 'dq2', 'dq3'] as OtetsukiPenalty[]
                ).map((pen) => {
                  const active = settings.otetsukiPenalty === pen;
                  return (
                    <button
                      key={pen}
                      type="button"
                      disabled={!isHost}
                      onClick={() => patchSettings({ otetsukiPenalty: pen })}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-400 dark:bg-rose-500/20 dark:text-rose-200 dark:ring-rose-400'
                          : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800'
                      } disabled:cursor-default`}
                    >
                      {OTETSUKI_LABELS[pen]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <RefreshCw className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>5. エンドレスチャンス</span>
              </label>
              <button
                type="button"
                disabled={!isHost}
                onClick={() =>
                  patchSettings({ endlessChance: !settings.endlessChance })
                }
                className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left transition ${
                  settings.endlessChance
                    ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/40'
                    : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800'
                } disabled:cursor-default`}
              >
                <div>
                  <div className="text-xs font-bold">
                    {settings.endlessChance ? 'ON（解答権を引き継ぐ）' : 'OFF（1誤答で終了）'}
                  </div>
                  <div className="text-[11px] opacity-80">
                    誤答時に他プレイヤーが続きから早押し可能
                  </div>
                </div>
                <span
                  className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                    settings.endlessChance ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      settings.endlessChance ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          {/* 6. 出題単元 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <BookMarked className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>6. 出題単元（対象: {matchingCount}問）</span>
              </label>
              {isHost && settings.units.length > 0 && (
                <button
                  type="button"
                  onClick={() => patchSettings({ units: [] })}
                  className="text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-cyan-400 dark:hover:text-cyan-300"
                >
                  全単元に戻す
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={!isHost}
                onClick={() => patchSettings({ units: [] })}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  settings.units.length === 0
                    ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-400 dark:bg-cyan-500/20 dark:text-cyan-200 dark:ring-cyan-400'
                    : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800'
                } disabled:cursor-default`}
              >
                全単元
              </button>
              {allUnits.map((u) => {
                const selected = settings.units.includes(u.name);
                return (
                  <button
                    key={u.name}
                    type="button"
                    disabled={!isHost}
                    onClick={() => toggleUnit(u.name)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      selected
                        ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-400 dark:bg-indigo-500/25 dark:text-indigo-200 dark:ring-indigo-400'
                        : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 hover:text-slate-900 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                    } disabled:cursor-default`}
                  >
                    {u.name}
                    <span className="ml-1 font-mono text-[10px] opacity-70">
                      ({u.count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Room Chat */}
      <RoomChat
        chatMap={room.chat}
        playerId={playerId}
        onSendChat={onSendChat}
        variant="card"
      />
    </div>
  );
}
