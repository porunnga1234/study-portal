import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Heart,
  ImagePlus,
  Link2,
  LogOut,
  Play,
  RotateCcw,
  Shield,
  Swords,
  Trophy,
  Users,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Socket } from 'socket.io-client';
import type {
  AiDifficulty,
  BattleQuizMode,
  BattleRoomPublic,
  BattleRule,
  BattleSettings,
  MeaningScope,
  PublicUser,
} from '@shared/types';
import { api, IS_STATIC_MODE } from '../lib/api';
import { soundEngine, speakEnglish } from '../lib/audio';
import {
  clearFirebaseConfig,
  FirebaseBattleClient,
  getBattlePlayerId,
  getFirebaseConfig,
  LocalAiBattleSession,
  saveFirebaseConfig,
  type FirebaseConfig,
} from '../lib/firebaseBattle';
import { triggerGrandEffect } from './GrandEffectsOverlay';
import type { WordEntry } from '@shared/types';

interface BattleViewProps {
  user: PublicUser;
  socket: Socket | null;
  words: WordEntry[];
  parts: string[];
  onlineCount: number;
  initialRoomCode: string | null;
  onInitialRoomCodeConsumed: () => void;
  onBattleFinishedRefresh: () => void;
}

const RULE_LABELS: Record<BattleRule, string> = {
  speed: 'スピードスコアバトル',
  survival: 'HPサバイバル対戦 (1vs1)',
};

const MODE_LABELS: Record<BattleQuizMode, string> = {
  en_to_ja: '英 → 日 (4択)',
  ja_to_en: '日 → 英 (4択)',
  cloze_choice: '例文穴埋め (4択)',
  typing: '英語タイピング',
};

const STATUS_TEXT: Record<string, { label: string; cls: string }> = {
  waiting: { label: '待機中', cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  answering: { label: '回答中...', cls: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300' },
  answered: { label: '回答済', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  correct: { label: '正解', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
  wrong: { label: '不正解', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
  timeout: { label: '時間切れ', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
};

export const BattleView: React.FC<BattleViewProps> = ({
  user,
  socket,
  words,
  parts,
  onlineCount,
  initialRoomCode,
  onInitialRoomCodeConsumed,
  onBattleFinishedRefresh,
}) => {
  const [room, setRoom] = useState<BattleRoomPublic | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'code' | 'url' | null>(null);

  // Transport mode: Socket.IO (when server connected) or Firebase RTDB (always available if configured)
  const [fbConfig, setFbConfig] = useState<FirebaseConfig | null>(() => getFirebaseConfig());
  const [showFbSetup, setShowFbSetup] = useState(false);
  const [fbJsonInput, setFbJsonInput] = useState('');
  const [transport, setTransport] = useState<'socket' | 'firebase'>(() =>
    IS_STATIC_MODE || !socket ? 'firebase' : 'socket'
  );
  const fbClientRef = useRef<FirebaseBattleClient | null>(null);
  const localAiRef = useRef<LocalAiBattleSession | null>(null);
  const activeEngineRef = useRef<'socket' | 'firebase' | 'local_ai'>('socket');

  // Quick match state
  const [quickRule, setQuickRule] = useState<BattleRule>('speed');
  const [quickMode, setQuickMode] = useState<BattleQuizMode>('en_to_ja');
  const [quickWaiting, setQuickWaiting] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('intermediate');

  // Playing state
  const [nowMs, setNowMs] = useState(Date.now());
  const [myPickedChoice, setMyPickedChoice] = useState<string | null>(null);
  const [typedText, setTypedText] = useState('');
  const [reviewAddedCount, setReviewAddedCount] = useState<number | null>(null);
  const prevPhaseRef = useRef<string | null>(null);
  // 対戦専用の永続ランダムID（ローカル連番IDの端末間衝突を避ける）
  const battleUserId = useMemo(() => getBattlePlayerId(), []);
  const BATTLE_AVATAR_KEY = 'leap_battle_avatar_v1';
  const BATTLE_ICON_PRESETS = ['🦉', '🦊', '🐻', '🐱', '🐧', '🐶', '🐉', '⚡', '🔥', '👑', '🚀', '🎯', '🌸', '💎'];
  const BATTLE_COLOR_PRESETS = ['#0D9488', '#0284C7', '#7C3AED', '#E11D48', '#EA580C', '#D97706', '#059669', '#1E293B'];

  const [battleIcon, setBattleIcon] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BATTLE_AVATAR_KEY) || '{}') as { icon?: string };
      if (saved.icon) return saved.icon;
    } catch {}
    return user.avatarInitials;
  });
  const [battleColor, setBattleColor] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BATTLE_AVATAR_KEY) || '{}') as { color?: string };
      if (saved.color) return saved.color;
    } catch {}
    return user.avatarColor;
  });
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  // アイコン文字入力は入力中に空文字を許容する（null=未編集で保存済みアイコンを表示。
  // 空のまま確定したら保存済みアイコンに戻す。全消しで旧値が即座に戻らないように）
  const [avatarIconText, setAvatarIconText] = useState<string | null>(null);

  const saveBattleAvatar = (icon: string, color: string) => {
    setBattleIcon(icon);
    setBattleColor(color);
    try {
      localStorage.setItem(BATTLE_AVATAR_KEY, JSON.stringify({ icon, color }));
    } catch {}
  };

  const handleAvatarImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 96;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        let dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        if (dataUrl.length > 24000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.55);
        }
        setAvatarIconText(null);
        saveBattleAvatar(dataUrl, battleColor);
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const renderAvatarContent = (initials?: string) => {
    if (initials && initials.startsWith('data:image/')) {
      return <img src={initials} alt="" className="h-full w-full rounded-full object-cover" />;
    }
    return initials ?? '?';
  };

  const recordedRevealRef = useRef<Set<string>>(new Set());
  // 番号範囲は入力中に空文字を許容する（確定時にだけルーム設定へ反映）
  const [rangeStartText, setRangeStartText] = useState<string | null>(null);
  const [rangeEndText, setRangeEndText] = useState<string | null>(null);

  useEffect(() => {
    if (!socket && transport === 'socket') setTransport('firebase');
  }, [socket, transport]);

  // Initialize Firebase & Local AI clients (once; user/words refresh must not leave the room)
  useEffect(() => {
    const battleUser = { ...user, id: battleUserId, avatarInitials: battleIcon, avatarColor: battleColor };
    fbClientRef.current = new FirebaseBattleClient(
      battleUser,
      words,
      (r) => {
        if (activeEngineRef.current === 'firebase') {
          setQuickWaiting(false);
          setRoom(r);
          setError(null);
        }
      },
      (w) => {
        if (activeEngineRef.current === 'firebase') setQuickWaiting(w);
      }
    );
    localAiRef.current = new LocalAiBattleSession(battleUser, words, (r) => {
      if (activeEngineRef.current === 'local_ai') {
        setRoom(r);
        setError(null);
      }
    });
    return () => {
      fbClientRef.current?.leave();
      localAiRef.current?.leave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 対戦終了時のユーザー再読み込み等でeffectが再実行されて退出しないよう、参照更新だけ行う
  useEffect(() => {
    const battleUser = { ...user, id: battleUserId, avatarInitials: battleIcon, avatarColor: battleColor };
    fbClientRef.current?.updateIdentity(battleUser, words);
    localAiRef.current?.updateIdentity(battleUser, words);
  }, [user, words, battleUserId, battleIcon, battleColor]);

  // Socket event bindings
  useEffect(() => {
    if (!socket) return;

    const onRoomState = (nextRoom: BattleRoomPublic) => {
      setQuickWaiting(false);
      setRoom(nextRoom);
      setError(null);
    };
    const onQuickWaiting = (payload: { waiting: boolean }) => {
      setQuickWaiting(payload.waiting);
      if (!payload.waiting) setWaitSeconds(0);
    };

    socket.on('battle:room_state', onRoomState);
    socket.on('battle:quick_waiting', onQuickWaiting);

    return () => {
      socket.off('battle:room_state', onRoomState);
      socket.off('battle:quick_waiting', onQuickWaiting);
    };
  }, [socket]);

  // Auto-join from invite URL `?room=XXXXXX`
  useEffect(() => {
    if (!initialRoomCode || room) return;
    if (transport === 'firebase') {
      setJoinCode(initialRoomCode);
      if (!fbConfig) {
        setShowFbSetup(true);
        setError('Firebase対戦を使うには先にFirebase Realtime Database設定を登録してください。');
        onInitialRoomCodeConsumed();
        return;
      }
      if (!fbClientRef.current) return;
      activeEngineRef.current = 'firebase';
      fbClientRef.current.joinRoom(initialRoomCode).then((res) => {
        if (!res.ok && res.error) setError(res.error);
      });
      onInitialRoomCodeConsumed();
      return;
    }
    if (socket) {
      setJoinCode(initialRoomCode);
      activeEngineRef.current = 'socket';
      socket.emit('battle:join_room', initialRoomCode, (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) setError(res.error);
      });
      onInitialRoomCodeConsumed();
    }
  }, [initialRoomCode, socket, room, transport, fbConfig, onInitialRoomCodeConsumed]);

  // Quick match wait counter
  useEffect(() => {
    if (!quickWaiting) {
      setWaitSeconds(0);
      return;
    }
    const id = setInterval(() => setWaitSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [quickWaiting]);

  // Question timer & phase sound triggers
  useEffect(() => {
    if (!room) {
      prevPhaseRef.current = null;
      return;
    }

    if (room.phase === 'countdown') {
      if (prevPhaseRef.current !== 'countdown') recordedRevealRef.current.clear();
      soundEngine.playTick(room.countdownSeconds === 1);
    } else if (room.phase === 'playing' && prevPhaseRef.current !== 'playing') {
      setMyPickedChoice(null);
      setTypedText('');
      setReviewAddedCount(null);
      if (room.currentQuestion?.pronunciationWord) {
        speakEnglish(room.currentQuestion.pronunciationWord);
      }
    } else if (room.phase === 'reveal' && prevPhaseRef.current !== 'reveal') {
      const myRes = room.lastReveal?.playerResults.find((p) => p.userId === battleUserId);
      // オンライン対戦の解答を学習記録・ランキングへ反映（自分の分だけ1回）
      if (activeEngineRef.current === 'firebase' && room.lastReveal && myRes) {
        const key = `${room.code}:${room.lastReveal.index}:${room.lastReveal.wordId}`;
        if (!recordedRevealRef.current.has(key)) {
          recordedRevealRef.current.add(key);
          api
            .recordAnswer(
              room.lastReveal.wordId,
              `battle_${room.settings.quizMode}`,
              myRes.isCorrect,
              myRes.answerMs ?? room.currentQuestion?.timeLimitMs ?? 10000
            )
            .catch(() => {});
        }
      }
      if (myRes?.isCorrect) {
        soundEngine.playCorrect();
        triggerGrandEffect({ kind: myRes.combo >= 3 ? 'combo' : 'correct', combo: myRes.combo });
      } else {
        soundEngine.playWrong();
      }
    } else if (room.phase === 'finished' && prevPhaseRef.current !== 'finished') {
      const winnerId = room.result?.winnerUserId;
      if (winnerId === battleUserId) {
        soundEngine.playVictory();
        triggerGrandEffect({ kind: 'victory', label: 'ARENA VICTORY' });
      } else if (winnerId !== null) soundEngine.playDefeat();
      onBattleFinishedRefresh();
    }

    prevPhaseRef.current = room.phase;
  }, [room, battleUserId, onBattleFinishedRefresh]);

  // Smooth countdown progress ticker during playing
  useEffect(() => {
    if (room?.phase !== 'playing') return;
    const id = setInterval(() => setNowMs(Date.now()), 80);
    return () => clearInterval(id);
  }, [room?.phase]);

  const handleSaveFirebaseJson = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsed = JSON.parse(fbJsonInput) as FirebaseConfig;
      if (!parsed.databaseURL || !parsed.apiKey || !parsed.projectId) {
        throw new Error('apiKey, databaseURL, projectId が必須です。');
      }
      saveFirebaseConfig(parsed);
      setFbConfig(parsed);
      setTransport('firebase');
      setShowFbSetup(false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Firebase JSONの形式が正しくありません。');
    }
  };

  const handleCreateRoom = async () => {
    setError(null);
    if (transport === 'firebase') {
      if (!fbConfig) {
        setShowFbSetup(true);
        setError('Firebase対戦を使うには先にFirebase Realtime Database設定を登録してください。');
        return;
      }
      activeEngineRef.current = 'firebase';
      const res = await fbClientRef.current!.createRoom();
      if (!res.ok && res.error) setError(res.error);
      return;
    }
    if (!socket) return;
    activeEngineRef.current = 'socket';
    socket.emit('battle:create_room', undefined, (res: { ok: boolean; code?: string; error?: string }) => {
      if (!res.ok && res.error) setError(res.error);
    });
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length !== 6) {
      setError('6桁のルームコードを入力してください。');
      return;
    }
    setError(null);
    if (transport === 'firebase') {
      if (!fbConfig) {
        setShowFbSetup(true);
        setError('Firebase対戦を使うには先にFirebase Realtime Database設定を登録してください。');
        return;
      }
      activeEngineRef.current = 'firebase';
      const res = await fbClientRef.current!.joinRoom(cleaned);
      if (!res.ok && res.error) setError(res.error);
      return;
    }
    if (!socket) return;
    activeEngineRef.current = 'socket';
    socket.emit('battle:join_room', cleaned, (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) setError(res.error);
    });
  };

  const handleLeave = () => {
    if (activeEngineRef.current === 'firebase') fbClientRef.current?.leave();
    else if (activeEngineRef.current === 'local_ai') localAiRef.current?.leave();
    else socket?.emit('battle:leave');
    setRoom(null);
    setQuickWaiting(false);
    setReviewAddedCount(null);
  };

  const handleCopy = (type: 'code' | 'url') => {
    if (!room) return;
    const text =
      type === 'code'
        ? room.code
        : `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(type);
    setTimeout(() => setCopied(null), 1800);
  };

  const handleUpdateSettings = (patch: Partial<BattleSettings>) => {
    if (activeEngineRef.current === 'firebase') fbClientRef.current?.updateSettings(patch);
    else socket?.emit('battle:update_settings', patch);
  };

  const handleToggleReady = () => {
    if (activeEngineRef.current === 'firebase') fbClientRef.current?.toggleReady();
    else socket?.emit('battle:toggle_ready');
  };

  const handleForceStart = () => {
    if (activeEngineRef.current === 'firebase') fbClientRef.current?.forceStart();
    else socket?.emit('battle:start');
  };

  const handleRematch = () => {
    if (activeEngineRef.current === 'firebase') fbClientRef.current?.rematch();
    else if (activeEngineRef.current === 'local_ai') localAiRef.current?.rematch();
    else socket?.emit('battle:rematch');
  };

  const handleAbortToLobby = () => {
    if (activeEngineRef.current === 'firebase') {
      void fbClientRef.current?.abortToLobby();
    } else if (activeEngineRef.current === 'local_ai') {
      localAiRef.current?.abortToLobby();
      setRoom(null);
    } else {
      socket?.emit('battle:leave');
      setRoom(null);
    }
    setQuickWaiting(false);
    setReviewAddedCount(null);
  };

  const handleNextRound = () => {
    if (activeEngineRef.current === 'firebase') fbClientRef.current?.nextRound();
    else if (activeEngineRef.current === 'local_ai') localAiRef.current?.nextRound();
    else socket?.emit('battle:next');
  };

  const handleQuickJoin = () => {
    if (transport === 'firebase') {
      if (!fbConfig) {
        setShowFbSetup(true);
        setError('クイックマッチをFirebaseで使うにはFirebase設定が必要です。');
        return;
      }
      activeEngineRef.current = 'firebase';
      fbClientRef.current?.quickJoin(quickRule, quickMode);
    } else {
      activeEngineRef.current = 'socket';
      socket?.emit('battle:quick_join', { rule: quickRule, quizMode: quickMode });
    }
  };

  const handleQuickCancel = () => {
    if (activeEngineRef.current === 'firebase') fbClientRef.current?.cancelQuick();
    else socket?.emit('battle:quick_cancel');
  };

  const handleStartAiBattle = () => {
    if (socket && transport === 'socket') {
      activeEngineRef.current = 'socket';
      socket.emit('battle:switch_to_ai', {
        difficulty: aiDifficulty,
        settings: { rule: quickRule, quizMode: quickMode },
      });
    } else {
      activeEngineRef.current = 'local_ai';
      localAiRef.current?.start(aiDifficulty, { rule: quickRule, quizMode: quickMode });
    }
  };

  const handleSubmitChoice = (choiceId: string) => {
    // 判定が出るまで何度でも選択を変更できる
    setMyPickedChoice(choiceId);
    if (activeEngineRef.current === 'firebase') fbClientRef.current?.submitAnswer({ choiceId });
    else if (activeEngineRef.current === 'local_ai') localAiRef.current?.submitAnswer({ choiceId });
    else socket?.emit('battle:answer', { choiceId });
  };

  const handleSubmitTyping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedText.trim()) return;
    setMyPickedChoice(typedText.trim());
    if (activeEngineRef.current === 'firebase') fbClientRef.current?.submitAnswer({ typedText: typedText.trim() });
    else if (activeEngineRef.current === 'local_ai') localAiRef.current?.submitAnswer({ typedText: typedText.trim() });
    else socket?.emit('battle:answer', { typedText: typedText.trim() });
  };

  const handleAddMistakesToReview = async () => {
    if (!room?.result) return;
    const wrongIds = room.result.words
      .filter((w) => w.resultsByUser[battleUserId] === false)
      .map((w) => w.wordId);
    if (wrongIds.length === 0) return;
    try {
      const res = await api.markReviewBatch(wrongIds);
      setReviewAddedCount(res.count);
      onBattleFinishedRefresh();
    } catch {
      // ignore
    }
  };

  // ==================== HUB (NO ACTIVE ROOM) ====================
  if (!room) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              オンライン対戦アリーナ
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Socket.IO リアルタイム同期対戦。フレンド戦・クイックマッチ・AIライバル戦に対応
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold tabular-nums dark:border-slate-800 dark:bg-slate-900">
              オンライン: <strong className="text-emerald-600 dark:text-emerald-400">{onlineCount}人</strong>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold tabular-nums dark:border-slate-800 dark:bg-slate-900">
              現在レート: <strong className="text-teal-600 dark:text-teal-400">{user.rating}</strong>
            </div>
          </div>
        </div>

        {/* Transport Switcher (Firebase RTDB / Socket.IO) & Firebase Setup */}
        <div className="surface-card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-300">対戦通信エンジン:</span>
            {!IS_STATIC_MODE && socket && (
              <button
                type="button"
                onClick={() => setTransport('socket')}
                className={`rounded-lg border px-3 py-1.5 font-bold transition ${
                  transport === 'socket'
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                Socket.IO (ローカルサーバー)
              </button>
            )}
            <button
              type="button"
              onClick={() => setTransport('firebase')}
              className={`rounded-lg border px-3 py-1.5 font-bold transition ${
                transport === 'firebase'
                  ? 'border-amber-600 bg-amber-500 text-slate-950'
                  : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              Firebase Realtime DB ({fbConfig ? '接続設定済み' : '未設定'})
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              id="firebase-setup-toggle"
              type="button"
              onClick={() => setShowFbSetup((s) => !s)}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              Firebase設定 {fbConfig ? 'を変更' : 'を登録'}
            </button>
            {fbConfig && (
              <button
                type="button"
                onClick={() => {
                  clearFirebaseConfig();
                  setFbConfig(getFirebaseConfig());
                }}
                className="btn-ghost px-2 py-1.5 text-xs text-rose-600"
              >
                既定に戻す
              </button>
            )}
          </div>
        </div>

        {showFbSetup && (
          <form onSubmit={handleSaveFirebaseJson} className="surface-card space-y-3 p-5">
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              Firebase Realtime Database 接続設定（GitHub Pages対応）
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Firebase コンソールで Realtime Database を有効化し、Webアプリ設定JSON（
              <code className="font-mono">apiKey</code>, <code className="font-mono">databaseURL</code>,{' '}
              <code className="font-mono">projectId</code> を含むオブジェクト）を貼り付けてください。ブラウザに安全に保存され、GitHub Pages 上でも他端末とリアルタイム対戦できます。
            </p>
            <textarea
              rows={4}
              value={fbJsonInput}
              onChange={(e) => setFbJsonInput(e.target.value)}
              placeholder='{"apiKey":"...","databaseURL":"https://your-app-default-rtdb.firebaseio.com","projectId":"your-app"}'
              className="input-field font-mono text-xs"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowFbSetup(false)} className="btn-secondary px-3 py-1.5 text-xs">
                閉じる
              </button>
              <button type="submit" className="btn-primary px-4 py-1.5 text-xs">
                保存してFirebase接続
              </button>
            </div>
          </form>
        )}

        {/* Battle Avatar Customizer */}
        <div className="surface-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-lg font-extrabold text-white shadow-sm"
                style={{ backgroundColor: battleColor }}
              >
                {renderAvatarContent(battleIcon)}
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  対戦アイコン設定（相手にも表示されます）
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  好きな絵文字・文字・ローカル画像・背景色を自由に選べます
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAvatarPicker((s) => !s)}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              {showAvatarPicker ? '閉じる' : 'アイコンを変更'}
            </button>
          </div>

          {showAvatarPicker && (
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">アイコンを選ぶ</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {BATTLE_ICON_PRESETS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => { setAvatarIconText(null); saveBattleAvatar(ic, battleColor); }}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg transition ${
                        battleIcon === ic
                          ? 'border-teal-500 bg-teal-50 ring-2 ring-teal-500/30 dark:bg-teal-950/60'
                          : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900'
                      }`}
                    >
                      {ic}
                    </button>
                  ))}
                  <input
                    type="text"
                    maxLength={2}
                    value={avatarIconText ?? (battleIcon.startsWith('data:image/') ? '' : battleIcon)}
                    onChange={(e) => {
                      setAvatarIconText(e.target.value);
                      const v = e.target.value.trim();
                      if (v) saveBattleAvatar(v, battleColor);
                    }}
                    onBlur={() => {
                      // 空のまま確定したら保存済みアイコン表示に戻す
                      if (!(avatarIconText ?? '').trim()) setAvatarIconText(null);
                    }}
                    placeholder="絵文字"
                    aria-label="好きな絵文字や文字を入力"
                    className="input-field h-10 w-20 px-2 text-center text-base font-bold"
                  />
                  <label className="btn-secondary inline-flex h-10 cursor-pointer items-center gap-1.5 px-3 text-xs font-bold">
                    <ImagePlus className="h-4 w-4" />
                    <span>画像を選ぶ</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">背景カラー</div>
                <div className="flex flex-wrap gap-2">
                  {BATTLE_COLOR_PRESETS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => saveBattleAvatar(battleIcon, col)}
                      className={`h-7 w-7 rounded-full border-2 transition ${
                        battleColor === col ? 'scale-110 border-slate-900 dark:border-white' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: col }}
                      aria-label={`背景色 ${col}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Friend Match Card */}
          <div className="surface-card flex flex-col justify-between space-y-5 p-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                <Users className="h-3.5 w-3.5" />
                フレンド対戦（カスタムルーム）
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                6桁の招待コードでリアルタイム対決
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                ホストが出題範囲（番号・Part・CEFR）、語義モード、形式、スピード／HPサバイバルルールを自由に設定して対戦できます。
              </p>
            </div>

            <div className="space-y-4">
              <button
                id="battle-create-room-btn"
                type="button"
                onClick={handleCreateRoom}
                className="btn-primary w-full py-3"
              >
                <Swords className="h-4 w-4" />
                新しく対戦ルームを作成する
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                <span className="mx-3 shrink text-[11px] font-semibold text-slate-400">またはコードで参加</span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              </div>

              <form onSubmit={handleJoinRoom} className="flex gap-2">
                <input
                  id="battle-join-code-input"
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="6桁コード (例: A7K9P2)"
                  className="input-field font-mono text-center text-sm font-bold uppercase tracking-widest"
                />
                <button id="battle-join-room-btn" type="submit" className="btn-secondary shrink-0 px-5">
                  参加する
                </button>
              </form>
            </div>
          </div>

          {/* Quick Match + AI Rival Card */}
          <div className="surface-card flex flex-col justify-between space-y-5 p-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                <Zap className="h-3.5 w-3.5" />
                クイックマッチ ＆ AIライバル戦
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                オンライン自動マッチング / AI即対戦
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                待機中のプレイヤーと自動マッチングします。AIライバル戦はGitHub Pages上でもサーバーレスで即プレイ可能です。
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {(['speed', 'survival'] as BattleRule[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setQuickRule(r)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      quickRule === r
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {RULE_LABELS[r]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(['en_to_ja', 'ja_to_en', 'cloze_choice', 'typing'] as BattleQuizMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setQuickMode(m)}
                    className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                      quickMode === m
                        ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950 dark:text-teal-200'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
                    }`}
                  >
                    {MODE_LABELS[m]}
                  </button>
                ))}
              </div>

              {!quickWaiting ? (
                <button
                  id="battle-quick-match-btn"
                  type="button"
                  onClick={handleQuickJoin}
                  className="btn-primary w-full bg-sky-600 py-3 hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950"
                >
                  <Zap className="h-4 w-4" />
                  クイックマッチを探す
                </button>
              ) : (
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-center dark:border-sky-900 dark:bg-sky-950/40">
                  <div className="text-sm font-bold text-sky-900 dark:text-sky-200">
                    対戦相手を探しています... ({waitSeconds}秒)
                  </div>
                  <p className="mt-1 text-xs text-sky-700/80 dark:text-sky-300/80">
                    {waitSeconds >= 10
                      ? '相手が見つかりません。下からAIライバル戦へ即切替できます！'
                      : '同じルールで待機中のプレイヤーと自動マッチングします'}
                  </p>
                  <button
                    type="button"
                    onClick={handleQuickCancel}
                    className="btn-secondary mt-3 px-4 py-1.5 text-xs"
                  >
                    キャンセル
                  </button>
                </div>
              )}

              {/* AI Rival Instant Battle */}
              <div className="surface-subtle flex flex-wrap items-center justify-between gap-2 p-3">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">AIライバル</span>
                  <div className="flex gap-1">
                    {(
                      [
                        ['beginner', '初級'],
                        ['intermediate', '中級'],
                        ['advanced', '上級'],
                      ] as Array<[AiDifficulty, string]>
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setAiDifficulty(id)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                          aiDifficulty === id
                            ? 'bg-teal-600 text-white'
                            : 'bg-white text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  id="battle-ai-start-btn"
                  type="button"
                  onClick={handleStartAiBattle}
                  className="btn-primary px-3.5 py-1.5 text-xs"
                >
                  AIと即対戦
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const me = room.players.find((p) => p.userId === battleUserId) ?? room.players[0];
  const opp = room.players.find((p) => p.userId !== battleUserId) ?? null;

  // ==================== LOBBY SCREEN ====================
  if (room.phase === 'lobby') {
    const isHost = Boolean(me?.isHost);
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">フレンド対戦ロビー</div>
            <div className="mt-1 flex items-center gap-3">
              <span
                id="battle-room-code"
                className="font-mono text-3xl font-extrabold tracking-[0.18em] text-teal-600 dark:text-teal-400"
              >
                {room.code}
              </span>
              <button
                type="button"
                onClick={() => handleCopy('code')}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {copied === 'code' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                コードコピー
              </button>
              <button
                type="button"
                onClick={() => handleCopy('url')}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {copied === 'url' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Link2 className="h-3.5 w-3.5" />}
                招待URLコピー
              </button>
            </div>
          </div>
          <button type="button" onClick={handleLeave} className="btn-ghost text-xs text-rose-600">
            <LogOut className="h-4 w-4" />
            退出する
          </button>
        </div>

        {/* Players */}
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((slot) => {
            const p = room.players[slot];
            return (
              <div key={slot} className="surface-card flex items-center justify-between p-5">
                {p ? (
                  <>
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full text-sm font-extrabold text-white"
                        style={{ backgroundColor: p.avatarColor }}
                      >
                        {renderAvatarContent(p.avatarInitials)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">{p.username}</span>
                          {p.isHost && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              HOST
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          Rating {p.rating}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        p.ready
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {p.ready ? 'READY' : '準備中'}
                    </span>
                  </>
                ) : (
                  <div className="flex w-full items-center justify-center py-3 text-xs font-semibold text-slate-400">
                    対戦相手の参加を待っています...（招待コードを共有してください）
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Settings Panel */}
        <div className="surface-card space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              対戦ルール設定 {!isHost && <span className="text-xs font-normal text-slate-400">（ホストのみ変更可）</span>}
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">対戦ルール</label>
              <select
                disabled={!isHost}
                value={room.settings.rule}
                onChange={(e) => handleUpdateSettings({ rule: e.target.value as BattleRule })}
                className="input-field py-2 text-xs"
              >
                <option value="speed">スピードスコアバトル</option>
                <option value="survival">HPサバイバル対戦</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">出題形式</label>
              <select
                disabled={!isHost}
                value={room.settings.quizMode}
                onChange={(e) => handleUpdateSettings({ quizMode: e.target.value as BattleQuizMode })}
                className="input-field py-2 text-xs"
              >
                <option value="en_to_ja">英語 → 日本語 (4択)</option>
                <option value="ja_to_en">日本語 → 英語 (4択)</option>
                <option value="cloze_choice">例文穴埋め (4択)</option>
                <option value="typing">英語タイピング</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">問題数</label>
              <select
                disabled={!isHost}
                value={room.settings.questionCount}
                onChange={(e) => handleUpdateSettings({ questionCount: Number(e.target.value) as 10 | 20 })}
                className="input-field py-2 text-xs"
              >
                <option value={10}>10問</option>
                <option value={20}>20問</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">語義モード</label>
              <select
                disabled={!isHost}
                value={room.settings.meaningScope}
                onChange={(e) => handleUpdateSettings({ meaningScope: e.target.value as MeaningScope })}
                className="input-field py-2 text-xs"
              >
                <option value="primary">第1義のみ</option>
                <option value="secondary">第2義以降</option>
                <option value="all">全語義</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Part / CEFR</label>
              <div className="flex gap-2">
                <select
                  disabled={!isHost}
                  value={room.settings.part}
                  onChange={(e) => handleUpdateSettings({ part: e.target.value })}
                  className="input-field py-2 text-xs"
                >
                  <option value="ALL">全Part</option>
                  {parts.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <select
                  disabled={!isHost}
                  value={room.settings.cefr}
                  onChange={(e) => handleUpdateSettings({ cefr: e.target.value })}
                  className="input-field py-2 text-xs"
                >
                  <option value="ALL">全CEFR</option>
                  {['A1', 'A2', 'B1', 'B2'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">番号範囲</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  disabled={!isHost}
                  min={1}
                  max={2300}
                  value={rangeStartText ?? room.settings.rangeStart}
                  onChange={(e) => setRangeStartText(e.target.value)}
                  onBlur={() => { const n = parseInt(rangeStartText ?? '', 10); handleUpdateSettings({ rangeStart: Number.isNaN(n) ? 1 : Math.max(1, Math.min(2300, n)) }); setRangeStartText(null); }}
                  className="input-field py-2 font-mono text-xs tabular-nums"
                />
                <span className="text-xs text-slate-400">〜</span>
                <input
                  type="number"
                  disabled={!isHost}
                  min={1}
                  max={2300}
                  value={rangeEndText ?? room.settings.rangeEnd}
                  onChange={(e) => setRangeEndText(e.target.value)}
                  onBlur={() => { const n = parseInt(rangeEndText ?? '', 10); handleUpdateSettings({ rangeEnd: Number.isNaN(n) ? 2300 : Math.max(1, Math.min(2300, n)) }); setRangeEndText(null); }}
                  className="input-field py-2 font-mono text-xs tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              id="battle-ready-btn"
              type="button"
              onClick={handleToggleReady}
              className={me?.ready ? 'btn-secondary border-emerald-400 text-emerald-700 dark:text-emerald-300' : 'btn-primary'}
            >
              <Check className="h-4 w-4" />
              {me?.ready ? '準備完了を解除' : '準備完了 (Ready)'}
            </button>
            {isHost && (
              <button
                id="battle-force-start-btn"
                type="button"
                disabled={room.players.length < 2}
                onClick={handleForceStart}
                className="btn-primary bg-sky-600 hover:bg-sky-700"
              >
                <Play className="h-4 w-4" />
                対戦開始
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== VS COUNTDOWN SPLASH ====================
  if (room.phase === 'countdown') {
    return (
      <div className="mx-auto flex min-h-[420px] max-w-3xl flex-col items-center justify-center space-y-8 text-center">
        <div className="grid w-full grid-cols-3 items-center gap-4">
          <motion.div initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="surface-card p-5">
            <div
              className="mx-auto flex h-14 w-14 items-center justify-center overflow-hidden rounded-full text-lg font-extrabold text-white"
              style={{ backgroundColor: me?.avatarColor }}
            >
              {renderAvatarContent(me?.avatarInitials)}
            </div>
            <div className="mt-2 font-bold text-slate-900 dark:text-white">{me?.username}</div>
            <div className="font-mono text-xs text-slate-500 tabular-nums">Rating {me?.rating}</div>
          </motion.div>

          <div className="flex flex-col items-center justify-center">
            <Swords className="h-10 w-10 text-teal-600 dark:text-teal-400" />
            <span className="mt-1 text-2xl font-black tracking-widest text-slate-900 dark:text-white">VS</span>
          </div>

          <motion.div initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="surface-card p-5">
            <div
              className="mx-auto flex h-14 w-14 items-center justify-center overflow-hidden rounded-full text-lg font-extrabold text-white"
              style={{ backgroundColor: opp?.avatarColor ?? '#64748b' }}
            >
              {renderAvatarContent(opp?.avatarInitials)}
            </div>
            <div className="mt-2 font-bold text-slate-900 dark:text-white">{opp?.username ?? 'Opponent'}</div>
            <div className="font-mono text-xs text-slate-500 tabular-nums">Rating {opp?.rating ?? 1500}</div>
          </motion.div>
        </div>

        <motion.div
          key={room.countdownSeconds}
          initial={{ scale: 1.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-7xl font-black text-teal-600 tabular-nums dark:text-teal-400"
        >
          {room.countdownSeconds}
        </motion.div>
        <div className="text-xs font-bold uppercase tracking-widest text-slate-500">
          {RULE_LABELS[room.settings.rule]} / {MODE_LABELS[room.settings.quizMode]}
        </div>
        <button type="button" onClick={handleAbortToLobby} className="btn-secondary px-4 py-2 text-xs">
          <LogOut className="h-3.5 w-3.5" />
          対戦を中断してロビーへ戻る
        </button>
      </div>
    );
  }

  // ==================== FINISHED / RESULT SCREEN ====================
  if (room.phase === 'finished' && room.result) {
    const res = room.result;
    const mySummary = res.players.find((p) => p.userId === battleUserId);
    const oppSummary = res.players.find((p) => p.userId !== battleUserId);
    const isWin = res.winnerUserId === battleUserId;
    const isDraw = res.winnerUserId === null;
    const myMistakeCount = res.words.filter((w) => w.resultsByUser[battleUserId] === false).length;

    const chartData = useMemo(() => {
      const len = Math.max(mySummary?.scoreHistory.length ?? 0, oppSummary?.scoreHistory.length ?? 0);
      return Array.from({ length: len }, (_, i) => ({
        round: i === 0 ? 'Start' : `Q${i}`,
        me: res.rule === 'survival' ? mySummary?.hpHistory[i] ?? 0 : mySummary?.scoreHistory[i] ?? 0,
        opp: res.rule === 'survival' ? oppSummary?.hpHistory[i] ?? 0 : oppSummary?.scoreHistory[i] ?? 0,
      }));
    }, [res, mySummary, oppSummary]);

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="surface-card p-6 text-center sm:p-8"
        >
          <div
            className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl ${
              isWin
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                : isDraw
                ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
            }`}
          >
            {isWin ? <Trophy className="h-7 w-7" /> : <Shield className="h-7 w-7" />}
          </div>
          <h2 id="battle-result-heading" className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            {isWin ? 'VICTORY' : isDraw ? 'DRAW' : 'DEFEAT'}
          </h2>
          {mySummary && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 font-mono text-sm font-bold tabular-nums dark:border-slate-700 dark:bg-slate-950">
              <span>Rating {mySummary.ratingBefore}</span>
              <span>→</span>
              <span className="text-teal-600 dark:text-teal-400">{mySummary.ratingAfter}</span>
              <span className={mySummary.ratingDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                ({mySummary.ratingDelta >= 0 ? `+${mySummary.ratingDelta}` : mySummary.ratingDelta})
              </span>
            </div>
          )}

          {/* Player Comparison */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {res.players.map((p) => (
              <div key={p.userId} className="surface-subtle p-4 text-left">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-xs font-extrabold text-white"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {renderAvatarContent(p.avatarInitials)}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{p.username}</div>
                      <div className="text-[11px] text-slate-500">最大コンボ {p.maxCombo}</div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-xl font-extrabold text-teal-600 dark:text-teal-400">
                      {res.rule === 'survival' ? `HP ${p.hp}` : `${p.score.toLocaleString()} pt`}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      正答率 {p.accuracy}% / 平均 {(p.avgTimeMs / 1000).toFixed(2)}s
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {myMistakeCount > 0 && (
              <button
                id="battle-add-review-btn"
                type="button"
                disabled={reviewAddedCount !== null}
                onClick={handleAddMistakesToReview}
                className="btn-primary bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:text-white"
              >
                <RotateCcw className="h-4 w-4" />
                {reviewAddedCount !== null
                  ? `${reviewAddedCount}語を要復習へ登録済み`
                  : `間違えた ${myMistakeCount} 語を要復習へ登録`}
              </button>
            )}
            <button
              id="battle-rematch-btn"
              type="button"
              onClick={handleRematch}
              className="btn-primary"
            >
              <Swords className="h-4 w-4" />
              もう一度再戦（リマッチ）
            </button>
            <button type="button" onClick={handleLeave} className="btn-secondary">
              ロビー一覧へ戻る
            </button>
          </div>
        </motion.div>

        {/* Score/HP Progression Chart */}
        <div className="surface-card p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
            {res.rule === 'survival' ? 'HP推移グラフ' : 'スコア推移グラフ'}
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="round" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="me" name={mySummary?.username ?? 'You'} stroke="#0d9488" strokeWidth={2.5} dot={{ r: 3 }} />
                {oppSummary && (
                  <Line type="monotone" dataKey="opp" name={oppSummary.username} stroke="#0284c7" strokeWidth={2.5} dot={{ r: 3 }} />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* All Battle Words List */}
        <div className="surface-card p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
            対戦で出題された全単語 ({res.words.length}語)
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {res.words.map((w, idx) => {
              const ok = w.resultsByUser[battleUserId];
              return (
                <div key={idx} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="flex items-center gap-3">
                    {ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                    )}
                    <span className="font-mono text-xs text-slate-400 tabular-nums">No.{w.wordId}</span>
                    <span className="font-bold text-slate-900 dark:text-white">{w.word}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{w.primaryMeaning}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakEnglish(w.word)}
                    className="btn-ghost p-1.5"
                    title="発音を再生"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ==================== PLAYING & REVEAL SCREEN ====================
  const q = room.currentQuestion;
  const rev = room.lastReveal;
  const timeLimit = q?.timeLimitMs ?? 10000;
  const elapsed = q ? Math.max(0, nowMs - q.startedAt) : 0;
  const remainingPct = q ? Math.max(0, Math.min(100, ((timeLimit - elapsed) / timeLimit) * 100)) : 0;
  const remainingSec = q ? Math.max(0, (timeLimit - elapsed) / 1000).toFixed(1) : '0.0';

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex justify-end">
        <button type="button" onClick={handleAbortToLobby} className="btn-secondary px-3 py-1.5 text-xs">
          <LogOut className="h-3.5 w-3.5" />
          対戦を中断してロビーへ戻る
        </button>
      </div>
      {/* Dual Player HUD */}
      <div className="grid gap-3 sm:grid-cols-2">
        {[me, opp].map((p, idx) => {
          if (!p) return null;
          const st = STATUS_TEXT[p.status] ?? STATUS_TEXT.waiting;
          return (
            <div key={p.userId} className="surface-card space-y-2.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-xs font-extrabold text-white"
                    style={{ backgroundColor: p.avatarColor }}
                  >
                    {renderAvatarContent(p.avatarInitials)}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{p.username}</span>
                      {idx === 0 && (
                        <span className="rounded bg-teal-600 px-1 py-0.5 text-[10px] font-bold text-white">YOU</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] tabular-nums">
                      <span className={`rounded px-1.5 py-0.5 font-semibold ${st.cls}`}>{st.label}</span>
                      {p.combo >= 2 && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-600 dark:text-amber-400">
                          <Flame className="h-3 w-3" /> {p.combo}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right tabular-nums">
                  {room.settings.rule === 'survival' ? (
                    <div className="flex items-center gap-1 text-lg font-extrabold text-rose-600 dark:text-rose-400">
                      <Heart className="h-4 w-4 fill-current" />
                      {p.hp}
                    </div>
                  ) : (
                    <div className="text-lg font-extrabold text-teal-600 dark:text-teal-400">
                      {p.score.toLocaleString()} <span className="text-xs font-medium">pt</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Animated HP or Score Gauge */}
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    room.settings.rule === 'survival'
                      ? p.hp > 40
                        ? 'bg-emerald-500'
                        : 'bg-rose-500'
                      : idx === 0
                      ? 'bg-teal-500'
                      : 'bg-sky-500'
                  }`}
                  style={{
                    width:
                      room.settings.rule === 'survival'
                        ? `${Math.max(0, Math.min(100, p.hp))}%`
                        : `${Math.min(100, Math.round((p.score / Math.max(1000, room.settings.questionCount * 220)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Playing Phase */}
      {room.phase === 'playing' && q && (
        <div className="surface-card space-y-5 p-6">
          <div className="flex items-center justify-between text-xs font-bold tabular-nums">
            <span className="text-slate-500">
              Question {q.index + 1} / {q.total}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-sm text-teal-700 dark:text-teal-300">
              <Clock className="h-4 w-4" />
              {remainingSec}s
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full transition-all duration-75 ${remainingPct < 30 ? 'bg-rose-500' : 'bg-teal-500'}`}
              style={{ width: `${remainingPct}%` }}
            />
          </div>

          <div className="py-4 text-center">
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">{q.prompt}</div>
            {q.subPrompt && <div className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{q.subPrompt}</div>}
          </div>

          {myPickedChoice && (
            <div className="text-center text-[11px] font-semibold text-slate-400">
              判定が出るまで選択を変更できます
            </div>
          )}
          {q.mode !== 'typing' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {q.choices.map((ch, idx) => {
                const picked = myPickedChoice === ch.id;
                return (
                  <button
                    key={ch.id}
                    id={`battle-choice-${idx + 1}`}
                    type="button"
                    onClick={() => handleSubmitChoice(ch.id)}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left text-sm font-semibold transition ${
                      picked
                        ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/20 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-100'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-teal-400 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
                    }`}
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {idx + 1}
                    </span>
                    <span>{ch.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <form onSubmit={handleSubmitTyping} className="mx-auto flex max-w-md gap-2">
              <input
                type="text"
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder={`頭文字 "${q.firstChar}" (${q.answerLength}文字)`}
                className="input-field text-center font-mono text-lg font-bold"
                autoFocus
              />
              <button type="submit" className="btn-primary px-5">
                {myPickedChoice ? '変更する' : '送信'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Reveal Interval Phase */}
      {room.phase === 'reveal' && rev && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="surface-card space-y-4 p-6 text-center"
        >
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Round {rev.index + 1} 結果
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{rev.word}</span>
              <button type="button" onClick={() => speakEnglish(rev.word)} className="btn-ghost p-1.5">
                <Volume2 className="h-4 w-4 text-teal-600" />
              </button>
            </div>
            {rev.phonetic && <div className="font-mono text-xs text-slate-500">{rev.phonetic}</div>}
            <div className="text-sm font-bold text-teal-700 dark:text-teal-300">正解: {rev.correctLabel}</div>
          </div>

          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            {rev.playerResults.map((pr) => (
              <div
                key={pr.userId}
                className={`rounded-xl border p-3.5 text-left ${
                  pr.isCorrect
                    ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30'
                    : 'border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/30'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>{pr.username}</span>
                  <span className="tabular-nums">
                    {pr.answerMs !== null ? `${(pr.answerMs / 1000).toFixed(2)}s` : '—'}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs tabular-nums">
                  <span className={pr.isCorrect ? 'font-bold text-emerald-700 dark:text-emerald-300' : 'font-bold text-rose-700 dark:text-rose-300'}>
                    {pr.isCorrect ? '正解' : '不正解 / 時間切れ'}
                  </span>
                  <span className="font-mono font-bold">
                    {room.settings.rule === 'survival'
                      ? pr.hpDelta !== 0
                        ? `HP ${pr.hpDelta}`
                        : 'HP ±0'
                      : `+${pr.scoreDelta} pt`}
                  </span>
                </div>
              </div>
            ))}
          </div>
          {me?.isHost ? (
            <button type="button" onClick={handleNextRound} className="btn-primary px-8 py-2.5">
              次へ
            </button>
          ) : (
            <div className="text-[11px] text-slate-400">ホストが「次へ」を押すのを待っています...</div>
          )}
        </motion.div>
      )}
    </div>
  );
};
