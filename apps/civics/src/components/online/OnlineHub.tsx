import { useState } from 'react';
import {
  Zap,
  Users,
  Plus,
  LogIn,
  User,
  ShieldCheck,
  Bot,
  AlertCircle,
  Globe,
  Lock,
  Copy,
  Check,
  ArrowRight,
} from 'lucide-react';
import { isFirebaseConfigured } from '../../lib/firebase';
import type { PublicRoomSummary } from '../../lib/onlineRoomService';
import { ANSWER_FORMAT_LABELS } from '../../types/room';
import { FirebaseFallbackBanner } from './FirebaseFallbackBanner';

interface OnlineHubProps {
  nickname: string;
  onChangeNickname: (name: string) => void;
  loading: boolean;
  error: string | null;
  onClearError: () => void;
  publicRooms: PublicRoomSummary[];
  publicRoomsDenied: boolean;
  onCreateRoom: (nickname: string, isPublic: boolean) => Promise<void>;
  onJoinRoom: (code: string, nickname: string) => Promise<void>;
  onStartDemoBattle: (nickname: string) => void;
  onGoToSolo: () => void;
}

const PUBLIC_ROOMS_RULE = `{
  "rules": {
    "rooms": {
      ".read": true,
      "$roomCode": {
        ".write": true
      }
    }
  }
}`;

export function OnlineHub({
  nickname,
  onChangeNickname,
  loading,
  error,
  onClearError,
  publicRooms,
  publicRoomsDenied,
  onCreateRoom,
  onJoinRoom,
  onStartDemoBattle,
  onGoToSolo,
}: OnlineHubProps) {
  const [joinCode, setJoinCode] = useState('');
  const [createAsPublic, setCreateAsPublic] = useState(true);
  const [copiedRule, setCopiedRule] = useState(false);

  const effectiveName = nickname.trim() || 'ゲストプレイヤー';

  const handleCopyRule = async () => {
    try {
      await navigator.clipboard.writeText(PUBLIC_ROOMS_RULE);
      setCopiedRule(true);
      window.setTimeout(() => setCopiedRule(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="animate-fade-slide-up mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <section className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-sky-600 uppercase dark:text-cyan-400">
          <Zap className="h-3.5 w-3.5" />
          <span>Realtime Buzzer Battle</span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
          オンライン早押し対戦
        </h1>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          公開ルームに参加するか、ルームを作成して6桁のコードを共有できます。同時押しは{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-sky-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-cyan-300 dark:ring-slate-800">
            runTransaction
          </code>{' '}
          で厳密に排他制御されます。
        </p>
      </section>

      {/* Safe Fallback Banner when Firebase .env is unconfigured */}
      {!isFirebaseConfigured && (
        <FirebaseFallbackBanner
          onStartDemoBattle={() => onStartDemoBattle(effectiveName)}
          onGoToSolo={onGoToSolo}
        />
      )}

      {/* Error Alert */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-200 dark:ring-rose-500/30">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onClearError}
            className="text-xs font-semibold text-rose-700 hover:text-rose-900 dark:text-rose-300 dark:hover:text-rose-100"
          >
            閉じる
          </button>
        </div>
      )}

      {/* Nickname Card */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
        <label
          htmlFor="player-nickname"
          className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300"
        >
          <User className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
          <span>プレイヤー名（ニックネーム）</span>
        </label>
        <input
          id="player-nickname"
          type="text"
          maxLength={16}
          value={nickname}
          onChange={(e) => onChangeNickname(e.target.value)}
          placeholder="例: タロウ（未入力時はゲストプレイヤー）"
          className="w-full rounded-xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 placeholder-slate-400 ring-1 ring-slate-200 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500 dark:ring-slate-800 dark:focus:bg-slate-950 dark:focus:ring-cyan-400"
        />
      </section>

      {/* Public Rooms List */}
      {isFirebaseConfigured && (
        <section className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Globe className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>公開中のルーム一覧</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {publicRooms.length}
              </span>
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              リアルタイム更新
            </span>
          </div>

          {publicRoomsDenied ? (
            <div className="space-y-2.5 rounded-xl bg-amber-50/70 p-4 text-xs text-slate-700 ring-1 ring-amber-200 dark:bg-slate-950 dark:text-slate-300 dark:ring-amber-500/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-amber-800 dark:text-amber-300">
                  公開ルーム一覧を表示するには Firebase Realtime Database ルールの調整が必要です
                </span>
                <button
                  type="button"
                  onClick={handleCopyRule}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                >
                  {copiedRule ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>コピー済</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>ルールをコピー</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Firebase Console → Realtime Database → ルール で{' '}
                <code className="rounded bg-white px-1 py-0.5 font-mono text-sky-700 dark:bg-slate-900 dark:text-cyan-300">
                  &quot;rooms&quot;
                </code>{' '}
                に{' '}
                <code className="rounded bg-white px-1 py-0.5 font-mono text-sky-700 dark:bg-slate-900 dark:text-cyan-300">
                  &quot;.read&quot;: true
                </code>{' '}
                を設定すると一覧が表示されます（コード入力での参加は現在のままでも利用可能です）。
              </p>
              <pre className="overflow-x-auto rounded-lg bg-slate-900 p-2.5 font-mono text-[11px] text-slate-100">
                {PUBLIC_ROOMS_RULE}
              </pre>
            </div>
          ) : publicRooms.length === 0 ? (
            <div className="rounded-xl bg-slate-50 py-6 text-center text-xs text-slate-500 ring-1 ring-slate-200/70 dark:bg-slate-950/70 dark:text-slate-400 dark:ring-slate-800">
              現在待機中の公開ルームはありません。下の「新しいルームを作成」から公開ルームを立ててみましょう！
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {publicRooms.map((r) => (
                <div
                  key={r.code}
                  className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/80 transition hover:bg-sky-50/40 hover:ring-sky-300 dark:bg-slate-950/80 dark:ring-slate-800 dark:hover:ring-cyan-500/40"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-extrabold tracking-wider text-sky-700 dark:text-cyan-300">
                        {r.code}
                      </span>
                      <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                        {r.hostName} の部屋
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700">
                        <Users className="h-3 w-3 text-sky-600 dark:text-cyan-400" />
                        {r.playerCount}人
                      </span>
                      <span>{ANSWER_FORMAT_LABELS[r.settings.answerFormat]}</span>
                      <span>•</span>
                      <span>
                        {r.settings.winRuleType === 'points'
                          ? `${r.settings.winTarget}pt先取`
                          : `全${r.settings.winTarget}問`}
                      </span>
                      <span>•</span>
                      <span>
                        {r.settings.units.length === 0
                          ? '全単元'
                          : `${r.settings.units.length}単元`}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void onJoinRoom(r.code, effectiveName)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-sky-500 active:scale-95 disabled:opacity-50 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
                  >
                    <span>参加</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Create / Join Room Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Create Room */}
        <section className="flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200 dark:bg-cyan-500/15 dark:text-cyan-400 dark:ring-cyan-500/25">
              <Plus className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              ルームを作成する
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              ホストとして部屋を立て、解答形式・単元・勝敗ルール・文字送り速度・お手つき・エンドレスチャンスを設定できます。
            </p>

            {/* Public / Private Selector */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCreateAsPublic(true)}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  createAsPublic
                    ? 'bg-emerald-50 text-emerald-700 ring-2 ring-emerald-500 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400'
                    : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>公開ルーム</span>
              </button>
              <button
                type="button"
                onClick={() => setCreateAsPublic(false)}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  !createAsPublic
                    ? 'bg-slate-200/80 text-slate-900 ring-2 ring-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-500'
                    : 'bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span>非公開（コード限定）</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={loading || !isFirebaseConfigured}
            onClick={() => void onCreateRoom(effectiveName, createAsPublic)}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
          >
            <Plus className="h-4 w-4" />
            <span>
              {!isFirebaseConfigured
                ? 'Firebase設定後に作成可能'
                : loading
                  ? '作成中...'
                  : createAsPublic
                    ? '公開ルームを作成'
                    : '非公開ルームを作成'}
            </span>
          </button>
        </section>

        {/* Join Room by Code */}
        <section className="flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div className="space-y-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/25">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              コードで参加する
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              友人から共有された6桁のルームコードを入力して対戦ロビーに入室します（非公開ルームにも対応）。
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (joinCode.trim() && isFirebaseConfigured && !loading) {
                void onJoinRoom(joinCode, effectiveName);
              }
            }}
            className="mt-6 space-y-3"
          >
            <input
              type="text"
              maxLength={8}
              value={joinCode}
              disabled={!isFirebaseConfigured || loading}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="ルームコード（例: K8P4M2）"
              className="w-full rounded-xl bg-slate-50 px-4 py-3 font-mono text-base font-bold tracking-widest text-slate-900 placeholder-slate-400 ring-1 ring-slate-200 transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-600 dark:ring-slate-800 dark:focus:bg-slate-950 dark:focus:ring-indigo-400"
            />
            <button
              type="submit"
              disabled={loading || !isFirebaseConfigured || joinCode.trim().length < 4}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
            >
              <LogIn className="h-4 w-4" />
              <span>{loading ? '接続中...' : 'ルームに入室'}</span>
            </button>
          </form>
        </section>
      </div>

      {/* Practice CPU simulation footer bar */}
      {isFirebaseConfigured && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900/70 dark:shadow-none dark:ring-slate-800/80">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>1人で早押しルールや部屋設定を試したい場合はCPU模擬対戦も利用できます。</span>
          </div>
          <button
            type="button"
            onClick={() => onStartDemoBattle(effectiveName)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-700"
          >
            <Bot className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
            <span>CPU模擬対戦を開く</span>
          </button>
        </div>
      )}
    </div>
  );
}
