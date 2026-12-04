import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Database,
  Play,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { missingFirebaseEnvVars, firebaseInitError } from '../../lib/firebase';

interface FirebaseFallbackBannerProps {
  onStartDemoBattle: () => void;
  onGoToSolo: () => void;
}

const ENV_TEMPLATE = `VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your_project-default-rtdb.asia-southeast1.firebasedatabase.app
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=000000000000
VITE_FIREBASE_APP_ID=1:000000000000:web:xxxxxxxx`;

const RTDB_RULES_SNIPPET = `{
  "rules": {
    "rooms": {
      "$roomCode": {
        ".read": true,
        ".write": true
      }
    }
  }
}`;

export function FirebaseFallbackBanner({
  onStartDemoBattle,
  onGoToSolo,
}: FirebaseFallbackBannerProps) {
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [showSetupSteps, setShowSetupSteps] = useState(false);

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(ENV_TEMPLATE);
      setCopiedEnv(true);
      window.setTimeout(() => setCopiedEnv(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-4 rounded-2xl bg-amber-50/70 p-5 shadow-sm ring-1 ring-amber-200 sm:p-6 dark:bg-slate-900 dark:shadow-none dark:ring-amber-500/30">
      <div className="flex items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-500/30">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Firebase Realtime Database が未設定です（安全なフォールバック動作中）
          </h2>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            オンライン早押し対戦を複数端末で同期するには、プロジェクト直下に{' '}
            <code className="rounded bg-white px-1.5 py-0.5 text-xs text-sky-700 ring-1 ring-amber-200 dark:bg-slate-800 dark:text-cyan-300 dark:ring-0">
              .env.local
            </code>{' '}
            を作成して Firebase 設定を入力してください。未設定のままでもビルド・動作に支障はなく、
            下の「オフライン模擬対戦」や「ソロ学習」をすぐにお試しいただけます。
          </p>

          {missingFirebaseEnvVars.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                未設定の環境変数:
              </span>
              {missingFirebaseEnvVars.map((key) => (
                <code
                  key={key}
                  className="rounded bg-white px-2 py-0.5 font-mono text-[11px] text-amber-800 ring-1 ring-amber-200 dark:bg-slate-950 dark:text-amber-300 dark:ring-slate-800"
                >
                  {key}
                </code>
              ))}
            </div>
          )}

          {firebaseInitError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20">
              初期化エラー: {firebaseInitError}
            </p>
          )}
        </div>
      </div>

      {/* Quick Action CTAs */}
      <div className="flex flex-wrap gap-2.5 pt-1">
        <button
          type="button"
          onClick={onStartDemoBattle}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-500 active:scale-[0.98] dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
        >
          <Play className="h-4 w-4" />
          <span>オフライン模擬対戦で試す（CPU対戦）</span>
        </button>

        <button
          type="button"
          onClick={onGoToSolo}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-700"
        >
          <BookOpen className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
          <span>ソロ高速学習へ進む</span>
        </button>

        <button
          type="button"
          onClick={() => setShowSetupSteps((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-slate-700 ring-1 ring-amber-200 transition hover:bg-white dark:bg-slate-950 dark:text-slate-300 dark:ring-slate-800 dark:hover:bg-slate-800"
        >
          <Database className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          <span>Firebase セットアップ手順</span>
          {showSetupSteps ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {showSetupSteps && (
        <div className="animate-fade-slide-up space-y-4 border-t border-amber-200/80 pt-4 dark:border-slate-800">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                1. .env.local を作成して以下を貼り付け
              </span>
              <button
                type="button"
                onClick={handleCopyEnv}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-700"
              >
                {copiedEnv ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>コピー済み</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>テンプレートをコピー</span>
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-xs leading-relaxed text-slate-100 ring-1 ring-slate-800 dark:bg-slate-950 dark:text-slate-300">
              {ENV_TEMPLATE}
            </pre>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              2. Firebase Console で Realtime Database を有効化し、ルールを設定
            </span>
            <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-xs leading-relaxed text-slate-100 ring-1 ring-slate-800 dark:bg-slate-950 dark:text-slate-300">
              {RTDB_RULES_SNIPPET}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
