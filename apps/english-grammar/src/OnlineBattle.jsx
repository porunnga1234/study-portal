import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ref,
  onValue,
  get,
  set,
  update,
  push,
  remove,
  serverTimestamp,
  onDisconnect
} from 'firebase/database';
import {
  ChevronLeft,
  ChevronRight,
  Users,
  Play,
  Trophy,
  CheckCircle2,
  XCircle,
  Send,
  Crown,
  Clock,
  Globe,
  Lock,
  RefreshCw
} from 'lucide-react';
import { rtdb, getGuestUid } from './lib/firebase';

// ============================================================================
// 英文法・語法マスター オンライン対戦（Firebase Realtime Database）
// - 地理アプリと同じプロジェクトの rooms/ 配下に、app:'grammar' と
//   'G' 始まりの5文字ルームIDで区別して保存する（地理のルームと混ざらない）
// - ホスト主導で問題を進行。全員解答 or 制限時間で正解表示 → 次の問題へ
// - 解答は通常演習と同じく onRecordAnswer 経由で進捗＆ランキングに反映
// ============================================================================

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TIME_LIMIT = 15;

function makeRoomCode() {
  let code = 'G';
  for (let i = 0; i < 4; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return code;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeRoom(raw) {
  if (!raw) return null;
  const q = raw.questionIds;
  const questionIds = Array.isArray(q) ? q : q && typeof q === 'object' ? Object.values(q) : [];
  const players = {};
  if (raw.players && typeof raw.players === 'object') {
    for (const [pid, p] of Object.entries(raw.players)) {
      if (!p || typeof p !== 'object') continue;
      players[pid] = {
        ...p,
        currentAnswer:
          typeof p.currentAnswer === 'string' && p.currentAnswer.length > 0
            ? p.currentAnswer
            : null,
        answerTimeMs: typeof p.answerTimeMs === 'number' ? p.answerTimeMs : null,
      };
    }
  }
  return {
    roomId: raw.roomId ?? '',
    hostId: raw.hostId ?? '',
    status: raw.status ?? 'waiting',
    phase: raw.phase ?? 'question',
    isPublic: raw.isPublic ?? false,
    settings: {
      dataset: 'vision',
      questionCount: 10,
      timeLimitSec: TIME_LIMIT,
      rule: 'normal',
      speedBonus: true,
      shuffleChoices: true,
      ...(raw.settings ?? {}),
    },
    questionIds,
    currentQuestionIndex: raw.currentQuestionIndex ?? 0,
    questionStartedAt: raw.questionStartedAt ?? null,
    players,
  };
}

export default function OnlineBattle({
  visionQuestions,
  scrambleQuestions,
  initialDataset = 'vision',
  dm = false,
  onExit,
  onRecordAnswer
}) {
  const db = rtdb;
  const uid = useMemo(() => getGuestUid(), []);
  const [name, setName] = useState(() => {
    try {
      return localStorage.getItem('grammar_player_name_v1') || '';
    } catch {
      return '';
    }
  });
  const me = name.trim() || 'ゲスト';

  const [createDataset, setCreateDataset] = useState(initialDataset);
  const [createCount, setCreateCount] = useState(10);
  const [createTimeLimit, setCreateTimeLimit] = useState(15);
  const [createRule, setCreateRule] = useState('normal');
  const [createSpeedBonus, setCreateSpeedBonus] = useState(true);
  const [createShuffleChoices, setCreateShuffleChoices] = useState(true);
  const [makePublic, setMakePublic] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const [roomId, setRoomId] = useState(null);
  const [room, setRoom] = useState(null);
  const [pubRooms, setPubRooms] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');

  const [myAnswer, setMyAnswer] = useState(null);
  const [displayChoices, setDisplayChoices] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [myResults, setMyResults] = useState({});
  const revealHandledRef = useRef(-1);
  const recordedRef = useRef({});
  const messagesEndRef = useRef(null);

  const cardCls = dm
    ? 'bg-slate-900/90 border-slate-800/90 text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-sm';
  const subTextCls = dm ? 'text-slate-400' : 'text-slate-500';
  const mutedBgCls = dm ? 'bg-slate-800/70' : 'bg-slate-100';
  const inputCls = dm
    ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  const questionById = useMemo(() => {
    const map = new Map();
    visionQuestions.forEach((q) => map.set(q.id, q));
    scrambleQuestions.forEach((q) => map.set(q.id, q));
    return map;
  }, [visionQuestions, scrambleQuestions]);

  const isHost = room?.hostId === uid;
  const myPlayer = room?.players?.[uid];
  const playersList = useMemo(() => {
    if (!room) return [];
    return Object.entries(room.players).map(([id, p]) => ({ uid: id, ...p }));
  }, [room]);
  const currentQ =
    room && room.status !== 'waiting'
      ? questionById.get(room.questionIds[room.currentQuestionIndex])
      : undefined;
  const startedAtMs = room?.questionStartedAt ?? null;
  const timeLimitSec = room?.settings?.timeLimitSec ?? TIME_LIMIT;
  const timeLeft =
    timeLimitSec === 0
      ? Infinity
      : startedAtMs
        ? Math.max(0, timeLimitSec - (nowMs - startedAtMs) / 1000)
        : timeLimitSec;
  const datasetLabel = (d) => (d === 'scramble' ? 'スクランブル 修行プリント②' : 'Vision Quest 修行プリント①');

  /* ---------- 購読: 公開ルーム一覧 ---------- */
  useEffect(() => {
    if (!db || roomId) return;
    const unsub = onValue(
      ref(db, 'rooms'),
      (snap) => {
        const val = snap.val() ?? {};
        const list = Object.entries(val)
          .filter(([, data]) => data && data.app === 'grammar' && data.isPublic && data.status === 'waiting')
          .map(([code, data]) => {
            const r = normalizeRoom(data);
            return {
              code,
              hostName: r.players[r.hostId]?.name ?? '不明',
              dataset: r.settings.dataset,
              count: r.settings.questionCount,
              members: Object.keys(r.players).length
            };
          });
        setPubRooms(list);
      },
      () => setPubRooms([])
    );
    return unsub;
  }, [db, roomId]);

  /* ---------- 購読: ルーム本体 ---------- */
  useEffect(() => {
    if (!db || !roomId) return;
    const unsub = onValue(
      ref(db, `rooms/${roomId}`),
      (snap) => {
        if (!snap.exists()) {
          setRoom(null);
          setRoomId(null);
          setError('ルームが解散されました。');
          return;
        }
        setRoom(normalizeRoom(snap.val()));
      },
      () => {}
    );
    const disc = onDisconnect(ref(db, `rooms/${roomId}/players/${uid}`));
    disc.remove().catch(() => {});
    return () => {
      unsub();
      disc.cancel().catch(() => {});
    };
  }, [db, roomId, uid]);

  /* ---------- 購読: チャット ---------- */
  useEffect(() => {
    if (!db || !roomId) return;
    const unsub = onValue(
      ref(db, `rooms/${roomId}/messages`),
      (snap) => {
        const val = snap.val() ?? {};
        const list = Object.entries(val)
          .map(([id, m]) => ({ id, ...m }))
          .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
        setMessages(list);
      },
      () => {}
    );
    return unsub;
  }, [db, roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  /* ---------- 問題が変わったらローカル状態をリセット ---------- */
  useEffect(() => {
    if (!room || room.status === 'waiting') return;
    setMyAnswer(null);
    if (currentQ) {
      setDisplayChoices(
        room?.settings?.shuffleChoices === false ? [...currentQ.choices] : shuffle(currentQ.choices)
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.currentQuestionIndex, room?.status]);

  /* ---------- タイマー ---------- */
  useEffect(() => {
    if (!room || room.status !== 'playing') return;
    const t = setInterval(() => setNowMs(Date.now()), 200);
    return () => clearInterval(t);
  }, [room?.status]);

  /* ---------- ホスト進行: 全員解答 or 時間切れ → reveal / 次問 ---------- */
  useEffect(() => {
    if (!db || !room || !roomId || !isHost || room.status !== 'playing') return;
    const idx = room.currentQuestionIndex;
    if (room.phase === 'question') {
      const active = playersList.filter((p) => p.joinedDuringGame !== true);
      const allAnswered = active.length > 0 && active.every((p) => p.currentAnswer != null);
      if (allAnswered || timeLeft <= 0) {
        update(ref(db, `rooms/${roomId}`), { phase: 'reveal' }).catch(() => {});
      }
    } else if (room.phase === 'reveal') {
      if (revealHandledRef.current === idx) return;
      revealHandledRef.current = idx;
      const t = setTimeout(() => {
        const updates = {};
        if (idx + 1 >= room.questionIds.length) {
          updates.status = 'finished';
        } else {
          updates.currentQuestionIndex = idx + 1;
          updates.questionStartedAt = serverTimestamp();
          updates.phase = 'question';
          Object.keys(room.players).forEach((pid) => {
            updates[`players/${pid}/currentAnswer`] = null;
            updates[`players/${pid}/answerTimeMs`] = null;
          });
        }
        update(ref(db, `rooms/${roomId}`), updates).catch(() => {});
      }, 3000);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, room, roomId, isHost, timeLeft]);

  /* ---------- アクション ---------- */
  const postMessage = useCallback(
    async (targetRoomId, text, type = 'text', senderName = me, senderId = uid) => {
      if (!db) return;
      try {
        await push(ref(db, `rooms/${targetRoomId}/messages`), {
          senderId,
          senderName,
          text: String(text).slice(0, 100),
          type,
          createdAt: serverTimestamp()
        });
      } catch (e) {
        console.warn(e);
      }
    },
    [db, me, uid]
  );

  const newPlayer = (joinedDuringGame = false) => ({
    name: me,
    score: 0,
    combo: 0,
    isReady: false,
    currentAnswer: null,
    answerTimeMs: null,
    joinedDuringGame,
    joinedAt: serverTimestamp()
  });

  const createRoom = async () => {
    if (!db || busy) return;
    setBusy(true);
    setError(null);
    try {
      let code = makeRoomCode();
      for (let i = 0; i < 5; i++) {
        const snap = await get(ref(db, `rooms/${code}`));
        if (!snap.exists()) break;
        code = makeRoomCode();
      }
      const data = {
        app: 'grammar',
        roomId: code,
        hostId: uid,
        status: 'waiting',
        phase: 'question',
        isPublic: makePublic,
        settings: {
          dataset: createDataset,
          questionCount: createCount,
          timeLimitSec: createTimeLimit,
          rule: createRule,
          speedBonus: createSpeedBonus,
          shuffleChoices: createShuffleChoices,
        },
        questionIds: [],
        currentQuestionIndex: 0,
        questionStartedAt: null,
        players: { [uid]: newPlayer(false) },
        createdAt: serverTimestamp()
      };
      await set(ref(db, `rooms/${code}`), data);
      setRoomId(code);
      await postMessage(code, `${me} がルームを作成しました`, 'system', 'システム', 'system');
    } catch (e) {
      console.warn(e);
      setError('ルームを作成できませんでした。通信環境を確認してください。');
    } finally {
      setBusy(false);
    }
  };

  const joinRoom = async (rawCode) => {
    if (!db || busy) return;
    const code = rawCode.trim().toUpperCase();
    if (!code) return;
    setBusy(true);
    setError(null);
    try {
      const roomRef = ref(db, `rooms/${code}`);
      const snap = await get(roomRef);
      if (!snap.exists() || snap.val()?.app !== 'grammar') {
        setError('そのルームIDの英文法ルームは見つかりませんでした。');
        return;
      }
      const data = normalizeRoom(snap.val());
      if (data.status === 'finished') {
        setError('そのルームはすでに対戦が終了しています。');
        return;
      }
      if (!data.players[uid]) {
        await update(roomRef, { [`players/${uid}`]: newPlayer(data.status === 'playing') });
        await postMessage(code, `${me} が入室しました`, 'system', 'システム', 'system');
      }
      setRoomId(code);
    } catch (e) {
      console.warn(e);
      setError('入室できませんでした。通信環境を確認してください。');
    } finally {
      setBusy(false);
    }
  };

  const leaveRoom = async () => {
    if (!db || !roomId) {
      setRoomId(null);
      setRoom(null);
      return;
    }
    const code = roomId;
    try {
      if (isHost) {
        await remove(ref(db, `rooms/${code}`));
      } else {
        await postMessage(code, `${me} が退出しました`, 'system', 'システム', 'system');
        await set(ref(db, `rooms/${code}/players/${uid}`), null);
      }
    } catch (e) {
      console.warn(e);
    }
    setRoomId(null);
    setRoom(null);
    setMyResults({});
    recordedRef.current = {};
    revealHandledRef.current = -1;
  };

  const backToLobby = async () => {
    if (!db || !roomId || !room) return;
    const updates = { status: 'waiting', phase: 'question', currentQuestionIndex: 0, questionIds: [], questionStartedAt: null };
    Object.keys(room.players || {}).forEach((pid) => {
      updates[`players/${pid}/score`] = 0;
      updates[`players/${pid}/combo`] = 0;
      updates[`players/${pid}/currentAnswer`] = null;
    });
    setMyResults({});
    recordedRef.current = {};
    revealHandledRef.current = -1;
    await update(ref(db, `rooms/${roomId}`), updates).catch(() => {});
  };

  const startGame = async () => {
    if (!db || !room || !roomId || !isHost) return;
    const pool = room.settings.dataset === 'scramble' ? scrambleQuestions : visionQuestions;
    const ids = shuffle(pool).slice(0, room.settings.questionCount).map((q) => q.id);
    const updates = {
      status: 'playing',
      phase: 'question',
      questionIds: ids,
      currentQuestionIndex: 0,
      questionStartedAt: serverTimestamp()
    };
    Object.keys(room.players).forEach((pid) => {
      updates[`players/${pid}/score`] = 0;
      updates[`players/${pid}/combo`] = 0;
      updates[`players/${pid}/currentAnswer`] = null;
      updates[`players/${pid}/answerTimeMs`] = null;
      updates[`players/${pid}/joinedDuringGame`] = false;
    });
    setMyResults({});
    recordedRef.current = {};
    revealHandledRef.current = -1;
    try {
      await update(ref(db, `rooms/${roomId}`), updates);
      await postMessage(roomId, '対戦スタート！', 'system', 'システム', 'system');
    } catch (e) {
      console.warn(e);
    }
  };

  const answerQuestion = async (choice) => {
    if (!db || !room || !roomId || !currentQ || myAnswer !== null || room.phase !== 'question') return;
    setMyAnswer(choice);
    const correct = choice === currentQ.answer;
    const refMs = timeLimitSec > 0 ? timeLimitSec * 1000 : 15000;
    const elapsed = startedAtMs ? Math.max(0, Date.now() - startedAtMs) : refMs;
    const bonus =
      correct && room?.settings?.speedBonus !== false
        ? Math.max(0, Math.round(50 * (1 - elapsed / refMs)))
        : 0;
    const isLastDouble =
      room?.settings?.rule === 'double_last' &&
      room.currentQuestionIndex === room.questionIds.length - 1;
    const gained = correct ? (100 + bonus) * (isLastDouble ? 2 : 1) : 0;
    const nextCombo = correct ? (myPlayer?.combo ?? 0) + 1 : 0;
    setMyResults((prev) => ({
      ...prev,
      [currentQ.id]: { userAnswer: choice, correct }
    }));
    if (!recordedRef.current[currentQ.id]) {
      recordedRef.current[currentQ.id] = true;
      onRecordAnswer?.(currentQ, correct);
    }
    try {
      await update(ref(db, `rooms/${roomId}/players/${uid}`), {
        currentAnswer: choice,
        answerTimeMs: elapsed,
        score: (myPlayer?.score ?? 0) + gained,
        combo: nextCombo
      });
    } catch (e) {
      console.warn(e);
    }
  };

  const sendChat = async () => {
    const text = chatInput.trim();
    if (!text || !roomId) return;
    setChatInput('');
    await postMessage(roomId, text, 'text');
  };

  const backToPortal = async () => {
    if (roomId) await leaveRoom();
    onExit?.();
  };

  /* ---------- 描画 ---------- */
  if (!db) {
    return (
      <div className="max-w-3xl mx-auto pb-12 animate-fadeIn">
        <div className={`rounded-3xl border p-6 sm:p-8 ${cardCls}`}>
          <h1 className="font-extrabold text-xl mb-2">オンライン対戦は現在利用できません</h1>
          <p className={`text-sm ${subTextCls}`}>データベースに接続できませんでした。CPU対戦バトルはそのまま遊べます。</p>
          <button
            onClick={onExit}
            className="mt-5 inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 text-white font-bold text-sm"
          >
            <ChevronLeft className="w-4 h-4" />
            ホームへ戻る
          </button>
        </div>
      </div>
    );
  }

  // ===== ロビー（ルーム未参加） =====
  if (!roomId) {
    return (
      <div className="max-w-3xl mx-auto space-y-5 pb-12 animate-fadeIn">
        <button
          onClick={backToPortal}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            dm ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
          ホームへ戻る
        </button>

        <div className={`rounded-3xl border p-6 sm:p-8 space-y-6 ${cardCls}`}>
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-sky-500/15 text-sky-500">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-extrabold text-xl sm:text-2xl">オンライン対戦</h1>
              <p className={`text-xs sm:text-sm ${subTextCls}`}>友達とリアルタイムで英文法バトル（最大4人）</p>
            </div>
          </div>

          <div>
            <label className={`block text-xs font-bold mb-1.5 ${subTextCls}`}>プレイヤー名</label>
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                try {
                  localStorage.setItem('grammar_player_name_v1', e.target.value);
                } catch {}
              }}
              maxLength={12}
              placeholder="名前を入力（例: たろう）"
              className={`w-full px-4 py-3 rounded-2xl border text-sm font-bold outline-none focus:border-sky-500 ${inputCls}`}
            />
          </div>

          {error && (
            <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 px-4 py-3 text-xs sm:text-sm font-bold">
              {error}
            </div>
          )}

          {/* ルーム作成 */}
          <div className="space-y-3">
            <h2 className="font-bold text-sm">ルームを作る</h2>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'vision', label: 'Vision Quest', sub: '修行プリント①' },
                { id: 'scramble', label: 'スクランブル', sub: '修行プリント②' }
              ].map((d) => (
                <button
                  key={d.id}
                  onClick={() => setCreateDataset(d.id)}
                  className={`px-3 py-2.5 rounded-xl border text-left transition ${
                    createDataset === d.id
                      ? 'bg-sky-600 text-white border-sky-500'
                      : dm
                      ? 'bg-slate-800/80 border-slate-700 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <span className="block text-sm font-extrabold">{d.label}</span>
                  <span className={`block text-[11px] ${createDataset === d.id ? 'text-sky-100' : subTextCls}`}>{d.sub}</span>
                </button>
              ))}
            </div>
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs font-bold ${subTextCls} w-16`}>問題数</span>
                {[5, 10, 15, 20].map((n) => (
                  <button
                    key={n}
                    onClick={() => setCreateCount(n)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      createCount === n
                        ? 'bg-sky-600 text-white border-sky-500'
                        : dm
                        ? 'bg-slate-800/80 border-slate-700 text-slate-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {n}問
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs font-bold ${subTextCls} w-16`}>制限時間</span>
                {[
                  { v: 10, l: '10秒' },
                  { v: 15, l: '15秒' },
                  { v: 20, l: '20秒' },
                  { v: 30, l: '30秒' },
                  { v: 0, l: '無制限' },
                ].map((opt) => (
                  <button
                    key={opt.v}
                    onClick={() => setCreateTimeLimit(opt.v)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      createTimeLimit === opt.v
                        ? 'bg-sky-600 text-white border-sky-500'
                        : dm
                        ? 'bg-slate-800/80 border-slate-700 text-slate-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {opt.l}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs font-bold ${subTextCls} w-16`}>ルール</span>
                {[
                  { id: 'normal', label: '通常' },
                  { id: 'double_last', label: '最終問題2倍' },
                ].map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setCreateRule(r.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      createRule === r.id
                        ? 'bg-sky-600 text-white border-sky-500'
                        : dm
                        ? 'bg-slate-800/80 border-slate-700 text-slate-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  onClick={() => setCreateSpeedBonus((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    createSpeedBonus
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-600'
                      : dm
                      ? 'bg-slate-800/80 border-slate-700 text-slate-400'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  ⚡ 早押しボーナス {createSpeedBonus ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => setCreateShuffleChoices((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    createShuffleChoices
                      ? 'bg-sky-500/15 border-sky-500/40 text-sky-600'
                      : dm
                      ? 'bg-slate-800/80 border-slate-700 text-slate-400'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  🔀 選択肢シャッフル {createShuffleChoices ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => setMakePublic((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${
                    makePublic
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600'
                      : dm
                      ? 'bg-slate-800/80 border-slate-700 text-slate-400'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  {makePublic ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {makePublic ? '公開ルーム' : 'コードのみ'}
                </button>
                <button
                  onClick={createRoom}
                  disabled={busy}
                  className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-sky-500/20 active:scale-[0.98] transition"
                >
                  <Play className="w-4 h-4" />
                  作成する
                </button>
              </div>
            </div>
          </div>

          {/* コード参加 */}
          <div className="space-y-3">
            <h2 className="font-bold text-sm">コードで参加する</h2>
            <div className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={5}
                placeholder="ルームID（例: GAB12）"
                className={`flex-1 px-4 py-3 rounded-2xl border text-sm font-bold tracking-widest outline-none focus:border-sky-500 ${inputCls}`}
              />
              <button
                onClick={() => joinRoom(joinCode)}
                disabled={busy || joinCode.trim().length < 5}
                className="px-5 py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm disabled:opacity-50 active:scale-[0.98] transition"
              >
                参加
              </button>
            </div>
          </div>

          {/* 公開ルーム一覧 */}
          <div className="space-y-3">
            <h2 className="font-bold text-sm">公開ルーム</h2>
            {pubRooms.length === 0 ? (
              <p className={`text-xs sm:text-sm ${subTextCls}`}>現在公開中のルームはありません。自分で作って友達を招待しよう。</p>
            ) : (
              <div className="space-y-2">
                {pubRooms.map((r) => (
                  <button
                    key={r.code}
                    onClick={() => joinRoom(r.code)}
                    disabled={busy}
                    className={`w-full text-left rounded-2xl border p-4 transition hover:-translate-y-0.5 flex items-center justify-between gap-3 ${cardCls} hover:border-sky-500/50`}
                  >
                    <div>
                      <div className="font-extrabold text-sm">
                        {r.code}
                        <span className={`ml-2 text-xs font-bold ${subTextCls}`}>ホスト: {r.hostName}</span>
                      </div>
                      <div className={`text-xs mt-0.5 ${subTextCls}`}>
                        {datasetLabel(r.dataset)}｜{r.count}問
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-sky-500">
                      <Users className="w-4 h-4" />
                      {r.members}人
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="max-w-3xl mx-auto pb-12 animate-fadeIn">
        <div className={`rounded-3xl border p-6 text-center ${cardCls}`}>
          <RefreshCw className="w-6 h-6 mx-auto mb-2 animate-spin text-sky-500" />
          <p className="font-bold text-sm">ルームに接続中…</p>
        </div>
      </div>
    );
  }

  const sortedPlayers = [...playersList].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const chatBox = (
    <div className={`rounded-3xl border p-4 sm:p-5 space-y-3 ${cardCls}`}>
      <h3 className="font-bold text-sm">ルームチャット</h3>
      <div className="h-44 overflow-y-auto space-y-2 pr-1">
        {messages.map((m) =>
          m.type === 'system' ? (
            <p key={m.id} className={`text-center text-[11px] font-bold ${subTextCls}`}>
              {m.text}
            </p>
          ) : (
            <div key={m.id} className={`flex ${m.senderId === uid ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] px-3 py-2 rounded-2xl text-xs sm:text-sm ${
                  m.senderId === uid
                    ? 'bg-sky-600 text-white rounded-br-md'
                    : dm
                    ? 'bg-slate-800 text-slate-100 rounded-bl-md'
                    : 'bg-slate-100 text-slate-800 rounded-bl-md'
                }`}
              >
                <span className={`block text-[10px] font-bold mb-0.5 ${m.senderId === uid ? 'text-sky-100' : subTextCls}`}>
                  {m.senderName}
                </span>
                {m.text}
              </div>
            </div>
          )
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="flex gap-2">
        <input
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') sendChat();
          }}
          maxLength={100}
          placeholder="メッセージ（100文字まで）"
          className={`flex-1 px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:border-sky-500 ${inputCls}`}
        />
        <button
          onClick={sendChat}
          disabled={!chatInput.trim()}
          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-sm inline-flex items-center gap-1.5"
        >
          <Send className="w-4 h-4" />
          送信
        </button>
      </div>
    </div>
  );

  // ===== 待機画面 =====
  if (room.status === 'waiting') {
    return (
      <div className="max-w-3xl mx-auto space-y-5 pb-12 animate-fadeIn">
        <div className={`rounded-3xl border p-6 sm:p-8 space-y-6 ${cardCls}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className={`text-xs font-bold ${subTextCls}`}>ルームID（友達に共有しよう）</p>
              <p className="font-mono font-extrabold text-3xl tracking-widest text-sky-500">{roomId}</p>
              <p className={`text-xs mt-1 ${subTextCls}`}>
                {datasetLabel(room.settings.dataset)}｜{room.settings.questionCount}問｜{room.isPublic ? '公開ルーム' : 'コードのみ'}
              </p>
            </div>
            <button
              onClick={leaveRoom}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                dm ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              退出する
            </button>
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-sm">参加者（{playersList.length}人）</h3>
            {playersList.map((p) => (
              <div key={p.uid} className={`flex items-center justify-between rounded-2xl px-4 py-3 ${mutedBgCls}`}>
                <span className="font-bold text-sm inline-flex items-center gap-2">
                  {p.name}
                  {p.uid === room.hostId && <Crown className="w-4 h-4 text-amber-500" />}
                  {p.uid === uid && <span className="text-[11px] text-sky-500 font-extrabold">あなた</span>}
                </span>
                <span className={`text-xs font-bold ${subTextCls}`}>{p.uid === room.hostId ? 'ホスト' : '参加中'}</span>
              </div>
            ))}
          </div>

          {isHost ? (
            <button
              onClick={startGame}
              disabled={playersList.length < 1}
              className="w-full py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-extrabold text-sm shadow-lg shadow-sky-500/20 active:scale-[0.99] transition inline-flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" />
              対戦スタート（{room.settings.questionCount}問）
            </button>
          ) : (
            <p className={`text-center text-xs sm:text-sm font-bold ${subTextCls}`}>ホストが対戦を開始するのを待っています…</p>
          )}
        </div>
        {chatBox}
      </div>
    );
  }

  // ===== 結果画面 =====
  if (room.status === 'finished') {
    const winner = sortedPlayers[0];
    const reviewIds = room.questionIds;
    return (
      <div className="max-w-3xl mx-auto space-y-5 pb-12 animate-fadeIn">
        <div className="rounded-3xl p-6 sm:p-8 text-center text-white bg-gradient-to-br from-sky-600 to-indigo-600 shadow-xl shadow-sky-500/20">
          <Trophy className="w-10 h-10 mx-auto mb-2" />
          <h1 className="font-extrabold text-2xl sm:text-3xl">
            {winner?.uid === uid ? '優勝！' : `${winner?.name ?? ''} の優勝`}
          </h1>
          <p className="text-sm mt-1 text-white/85">{datasetLabel(room.settings.dataset)}｜{reviewIds.length}問の対戦結果</p>
        </div>

        <div className={`rounded-3xl border p-5 sm:p-6 space-y-2 ${cardCls}`}>
          {sortedPlayers.map((p, i) => (
            <div
              key={p.uid}
              className={`flex items-center justify-between rounded-2xl px-4 py-3 ${
                p.uid === uid ? 'bg-sky-500/10 border border-sky-500/40' : mutedBgCls
              }`}
            >
              <span className="font-extrabold text-sm">
                {i + 1}位　{p.name}
                {p.uid === room.hostId && <Crown className="inline w-4 h-4 ml-1.5 text-amber-500" />}
                {p.uid === uid && <span className="ml-2 text-[11px] text-sky-500">あなた</span>}
              </span>
              <span className="font-mono font-extrabold">{p.score ?? 0}点</span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          {isHost && (
            <button
              onClick={async () => {
                const updates = { status: 'waiting', phase: 'question', currentQuestionIndex: 0, questionIds: [], questionStartedAt: null };
                Object.keys(room.players).forEach((pid) => {
                  updates[`players/${pid}/score`] = 0;
                  updates[`players/${pid}/combo`] = 0;
                  updates[`players/${pid}/currentAnswer`] = null;
                });
                setMyResults({});
                recordedRef.current = {};
                revealHandledRef.current = -1;
                await update(ref(db, `rooms/${roomId}`), updates).catch(() => {});
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm shadow-lg shadow-sky-500/20 active:scale-[0.98] transition"
            >
              <RefreshCw className="w-4 h-4" />
              ロビーに戻って再戦
            </button>
          )}
          <button
            onClick={backToPortal}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm border active:scale-[0.98] transition ${cardCls}`}
          >
            <ChevronLeft className="w-4 h-4" />
            退出する
          </button>
        </div>

        <div className="space-y-3">
          <h2 className="font-extrabold text-lg">対戦の振り返り</h2>
          {reviewIds.map((qid, i) => {
            const q = questionById.get(qid);
            if (!q) return null;
            const mine = myResults[qid];
            return (
              <div key={qid} className={`rounded-2xl border p-4 sm:p-5 space-y-2 ${cardCls}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${mutedBgCls}`}>第{i + 1}問</span>
                  {mine ? (
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                        mine.correct ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'
                      }`}
                    >
                      {mine.correct ? '正解' : '不正解'}
                    </span>
                  ) : (
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${mutedBgCls}`}>未解答</span>
                  )}
                </div>
                <p className="font-bold text-sm sm:text-base">{q.fullEn}</p>
                <p className={`text-xs sm:text-sm ${subTextCls}`}>{q.ja}</p>
                {mine && !mine.correct && (
                  <p className="text-xs sm:text-sm">
                    あなたの解答: <span className="font-bold text-rose-500">{mine.userAnswer}</span>
                    <span className="mx-1.5">/</span>
                    正解: <span className="font-bold text-emerald-500">{q.answer}</span>
                  </p>
                )}
                <p className={`text-xs sm:text-sm leading-relaxed rounded-xl p-3 ${dm ? 'bg-slate-800/70' : 'bg-slate-50'}`}>
                  {q.explanation}
                </p>
              </div>
            );
          })}
        </div>
        {chatBox}
      </div>
    );
  }

  // ===== 対戦中 =====
  const reveal = room.phase === 'reveal';
  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-12 animate-fadeIn">
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={backToLobby}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            dm ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
          ロビーへ戻る
        </button>
        <span
          className={`inline-flex items-center gap-1 text-xs font-mono font-bold px-2.5 py-1 rounded-lg ${
            timeLeft <= 5 && !reveal ? 'bg-rose-500/15 text-rose-500' : mutedBgCls
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          {reveal ? '正解発表' : timeLimitSec === 0 ? '無制限' : `${timeLeft.toFixed(1)}秒`}
        </span>
        <span className="text-xs sm:text-sm font-extrabold">
          第{room.currentQuestionIndex + 1}問 <span className={subTextCls}>/ {room.questionIds.length}</span>
        </span>
      </div>

      {/* スコアボード */}
      <div className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
        {sortedPlayers.map((p) => (
          <div key={p.uid} className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-xs sm:text-sm font-extrabold truncate">
              {p.name}
              {p.uid === uid && <span className="ml-1 text-[10px] text-sky-500">YOU</span>}
            </span>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                p.currentAnswer != null ? 'bg-emerald-500/15 text-emerald-500' : mutedBgCls
              }`}
            >
              {p.currentAnswer != null ? '解答済' : '考え中'}
            </span>
            {(p.combo ?? 0) >= 2 && <span className="text-[11px] font-extrabold text-amber-500">{p.combo}連続</span>}
            <span className="ml-auto font-mono font-extrabold">{p.score ?? 0}</span>
          </div>
        ))}
      </div>

      {currentQ && (
        <div className={`rounded-3xl border p-5 sm:p-8 space-y-5 ${cardCls}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-xl bg-sky-500/15 text-sky-500 text-xs font-extrabold">
              No.{currentQ.no ?? currentQ.id}
            </span>
            <span className={`px-2.5 py-1 rounded-xl text-xs font-bold ${mutedBgCls}`}>{currentQ.sectionLabel}</span>
            <span className={`px-2.5 py-1 rounded-xl text-xs font-bold ${mutedBgCls}`}>{datasetLabel(room.settings.dataset)}</span>
          </div>
          <p className={`text-sm sm:text-base font-semibold ${subTextCls}`}>{currentQ.ja}</p>
          <p className="text-base sm:text-xl font-bold leading-relaxed">{currentQ.enPrompt}</p>

          <div className="grid grid-cols-1 gap-2.5">
            {displayChoices.map((choice) => {
              const isMine = myAnswer === choice;
              const isAnswer = choice === currentQ.answer;
              let cls = dm
                ? 'border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-slate-100'
                : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800';
              if (reveal) {
                if (isAnswer) cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
                else if (isMine) cls = 'border-rose-500 bg-rose-500/15 text-rose-500';
                else cls = dm ? 'border-slate-800 bg-slate-900 text-slate-500' : 'border-slate-200 bg-white text-slate-400';
              } else if (isMine) {
                cls = 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-400';
              }
              return (
                <button
                  key={choice}
                  disabled={myAnswer !== null || reveal}
                  onClick={() => answerQuestion(choice)}
                  className={`relative text-left px-4 py-3.5 rounded-2xl border font-bold text-sm sm:text-base transition active:scale-[0.99] ${cls}`}
                >
                  {choice}
                  {reveal && isAnswer && <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-500" />}
                  {reveal && isMine && !isAnswer && <XCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-rose-500" />}
                </button>
              );
            })}
          </div>

          {reveal && (
            <div className={`rounded-2xl p-4 space-y-1.5 ${dm ? 'bg-slate-800/70' : 'bg-slate-50'}`}>
              <p className="text-sm font-extrabold">
                {myAnswer === currentQ.answer ? (
                  <span className="text-emerald-500">正解！</span>
                ) : myAnswer !== null ? (
                  <span className="text-rose-500">不正解… 正解は「{currentQ.answer}」</span>
                ) : (
                  <span className="text-rose-500">時間切れ… 正解は「{currentQ.answer}」</span>
                )}
              </p>
              <p className="text-xs sm:text-sm leading-relaxed">{currentQ.explanation}</p>
              <p className={`text-[11px] ${subTextCls}`}>まもなく次の問題へ進みます</p>
            </div>
          )}
        </div>
      )}
      {chatBox}
    </div>
  );
}
