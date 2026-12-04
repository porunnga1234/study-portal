import { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Upload,
  Download,
  Database,
  FileJson,
} from 'lucide-react';
import { isFirebaseConfigured, missingFirebaseEnvVars } from '../../lib/firebase';
import { ALL_QUESTIONS, downloadQuestionsJson } from '../../lib/quizUtils';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  getExportCode: () => string;
  onImportCode: (code: string) => void;
}

export function SettingsModal({
  open,
  onClose,
  getExportCode,
  onImportCode,
}: SettingsModalProps) {
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  if (!open) return null;

  const exportCode = getExportCode();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleImport = () => {
    try {
      onImportCode(importText);
      setImportText('');
      setStatusMsg({
        type: 'ok',
        text: '学習履歴・復習リストを正常に取り込みました。',
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : '引き継ぎコードの読み込みに失敗しました。',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-slate-950/80">
      <div className="animate-feedback-pop max-h-[90dvh] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            データ管理・JSON出力・引き継ぎ
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* One-Click questions.json Download */}
        <div className="space-y-2.5 rounded-xl bg-sky-50/70 p-4 ring-1 ring-sky-200 dark:bg-cyan-500/10 dark:ring-cyan-500/30">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-900 dark:text-cyan-200">
            <FileJson className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
            <span>問題データ JSON 出力（全{ALL_QUESTIONS.length}問）</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            現在収録されている全{ALL_QUESTIONS.length}問をそのまま{' '}
            <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] text-sky-700 dark:bg-slate-950 dark:text-cyan-300">
              questions.json
            </code>{' '}
            としてワンクリックでダウンロードできます。
          </p>
          <button
            type="button"
            onClick={downloadQuestionsJson}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-sky-500 active:scale-[0.98] dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
          >
            <Download className="h-4 w-4" />
            <span>questions.json をダウンロード（全{ALL_QUESTIONS.length}問）</span>
          </button>
        </div>

        {/* Firebase Status */}
        <div className="space-y-1.5 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <Database className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
            <span>Firebase Realtime Database 状態</span>
          </div>
          {isFirebaseConfigured ? (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              接続設定済み（オンライン早押し対戦が利用可能です）
            </p>
          ) : (
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
              未設定（不足: {missingFirebaseEnvVars.join(', ')}）— フォールバックモードで安全に動作中
            </p>
          )}
        </div>

        {/* Export Base64 Transfer Code */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Download className="h-3.5 w-3.5 text-sky-600 dark:text-cyan-400" />
              <span>別端末へのデータ引き継ぎコード（Base64）</span>
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-700"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>コピー済</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>コピー</span>
                </>
              )}
            </button>
          </div>
          <textarea
            readOnly
            rows={2}
            value={exportCode}
            className="w-full resize-none rounded-xl bg-slate-50 p-2.5 font-mono text-[11px] text-slate-700 ring-1 ring-slate-200 focus:outline-none dark:bg-slate-950 dark:text-slate-300 dark:ring-slate-800"
          />
        </div>

        {/* Import Base64 Transfer Code */}
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Upload className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>引き継ぎコードを読み込む</span>
          </label>
          <textarea
            rows={2}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="他端末でコピーしたBase64コードを貼り付け..."
            className="w-full resize-none rounded-xl bg-slate-50 p-2.5 font-mono text-xs text-slate-900 placeholder-slate-400 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-600 dark:ring-slate-800 dark:focus:bg-slate-950 dark:focus:ring-indigo-400"
          />
          {statusMsg && (
            <p
              className={`text-xs font-medium ${
                statusMsg.type === 'ok'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {statusMsg.text}
            </p>
          )}
          <button
            type="button"
            disabled={!importText.trim()}
            onClick={handleImport}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
          >
            データを取り込む
          </button>
        </div>
      </div>
    </div>
  );
}
