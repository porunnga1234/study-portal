import React, { useState, useEffect } from 'react';
import {
  Swords,
  PlusCircle,
  LogIn,
  Copy,
  Check,
  Users,
  Sliders,
  Play,
  LogOut,
  Wifi,
  Bot,
  Crown,
  Heart,
} from 'lucide-react';
import type {
  BattleRoom,
  BattleRules,
  MasteryStatus,
  Question,
} from '../types/chemistry';
import {
  DEFAULT_RULES,
  createRoom,
  getOrCreateLocalUserId,
  isFirebaseConfigured,
  joinRoom,
  resetRoomToWaiting,
  sendChatMessage,
  startBattleGame,
  subscribeRoom,
  togglePlayerReady,
  updateRoomRules,
} from '../services/roomService';
import { filterQuestionsForBattle } from '../data/dataLoader';
import { getPortalAccountName } from '../services/portalTracker';
import { LobbyChat } from './LobbyChat';
import { MiniStudyPanel } from './MiniStudyPanel';
import { BattleArena } from './BattleArena';
import { BattleResult } from './BattleResult';

interface OnlineBattleViewProps {
  masteryMap: Record<string, MasteryStatus>;
  onUpdateMastery: (itemId: string, status: MasteryStatus) => void;
  onJumpToSheet: (sheetItemId: string) => void;
}

export const OnlineBattleView: React.FC<OnlineBattleViewProps> = ({
  masteryMap,
  onUpdateMastery,
  onJumpToSheet,
}) => {
  const [userId] = useState(() => getOrCreateLocalUserId());
  const [playerName, setPlayerName] = useState(
    () =>
      // 空文字で保存済みの場合は復活させない（未保存のときだけ初期値を出す）
      localStorage.getItem('chemlab_player_name') ??
      getPortalAccountName() ??
      'ラボ生A'
  );
  const [joinCode, setJoinCode] = useState('');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [room, setRoom] = useState<BattleRoom | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    localStorage.setItem('chemlab_player_name', playerName);
  }, [playerName]);

  useEffect(() => {
    if (!activeRoomId) {
      setRoom(null);
      return;
    }
    const unsub = subscribeRoom(activeRoomId, (updated) => {
      setRoom(updated);
    });
    return () => unsub();
  }, [activeRoomId]);

  const handleCreateRoom = async () => {
    setErrorMsg(null);
    const id = await createRoom(userId, playerName.trim() || 'ラボ生');
    setActiveRoomId(id);
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await joinRoom(joinCode, userId, playerName.trim() || 'チャレンジャー');
    if (!res.ok) {
      setErrorMsg(res.error || '参加に失敗しました。');
      return;
    }
    setActiveRoomId(joinCode.trim());
  };

  const handleCopyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.roomId);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1600);
  };

  const handleRuleChange = (patch: Partial<BattleRules>) => {
    if (!room) return;
    const nextRules: BattleRules = { ...room.meta.rules, ...patch };
    updateRoomRules(room.roomId, nextRules);
  };

  const handleStartBattle = async () => {
    if (!room) return;
    const selected = filterQuestionsForBattle(room.meta.rules);
    if (selected.length === 0) {
      setErrorMsg('条件に一致する問題が見つかりませんでした。');
      return;
    }
    await startBattleGame(
      room.roomId,
      selected.map((q) => q.id)
    );
  };

  const handleShareQuestionToChat = (q: Question) => {
    if (!room) return;
    sendChatMessage(
      room.roomId,
      userId,
      playerName.trim() || 'ラボ生',
      'question_card',
      `「${q.subtopic}」の問題カードを共有しました（タップで解説を確認）`,
      q.id
    );
  };

  // ==========================================
  // 1. Entry Screen (Create or Join 6-digit Room)
  // ==========================================
  if (!room) {
    return (
      <div className="battle-entry-wrap">
        <div className="lab-card battle-hero-card">
          <div className="battle-hero-top">
            <div>
              <div className="mode-pill-row">
                {isFirebaseConfigured ? (
                  <span className="conn-badge online">
                    <Wifi size={13} /> Firebase RTDB オンライン
                  </span>
                ) : (
                  <span className="conn-badge local">
                    <Bot size={13} /> ローカル疑似対戦モード（CPUボット相手）
                  </span>
                )}
              </div>
              <h2 className="battle-entry-title">
                オンライン化学バトル ＆ ロビーチャット
              </h2>
              <p className="battle-entry-desc">
                6桁のルームコードで友だちと対戦。4択早押し・電極反応ノック・ライフ制サバイバルで実力を競い、間違えた問題はチャットに問題カードを貼って解説を確認できます。
              </p>
            </div>
            <div className="hero-icon-box">
              <Swords size={32} />
            </div>
          </div>

          <div className="nickname-row">
            <label htmlFor="battle-nickname" className="field-label">
              プレイヤー名
            </label>
            <input
              id="battle-nickname"
              type="text"
              className="lab-input"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={16}
              placeholder="表示名を入力"
            />
          </div>

          {errorMsg && <div className="error-banner">{errorMsg}</div>}

          <div className="entry-actions-grid">
            <div className="entry-action-box">
              <h3>新しくルームを作る</h3>
              <p>6桁のルームコードを発行して、出題範囲や制限時間を設定します。</p>
              <button
                type="button"
                className="btn-primary full-width"
                onClick={handleCreateRoom}
              >
                <PlusCircle size={17} />
                <span>ルームを作成</span>
              </button>
            </div>

            <form className="entry-action-box" onSubmit={handleJoinRoom}>
              <h3>6桁コードで参加する</h3>
              <p>共有された6桁のルームコードを入力してロビーに入ります。</p>
              <div className="join-code-row">
                <input
                  type="text"
                  inputMode="numeric"
                  className="lab-input mono code-input"
                  placeholder="例: 482910"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, ''))}
                />
                <button
                  type="submit"
                  className="btn-secondary"
                  disabled={joinCode.length !== 6}
                >
                  <LogIn size={16} />
                  <span>参加</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. Active Battle Screen
  // ==========================================
  if (room.meta.status === 'playing') {
    return (
      <BattleArena
        room={room}
        currentUserId={userId}
        onReturnToLobby={() => resetRoomToWaiting(room.roomId)}
      />
    );
  }

  // ==========================================
  // 3. Battle Result Screen
  // ==========================================
  if (room.meta.status === 'finished') {
    return (
      <BattleResult
        room={room}
        currentUserId={userId}
        onShareQuestionToChat={handleShareQuestionToChat}
        onReturnToLobby={() => resetRoomToWaiting(room.roomId)}
        onJumpToSheet={onJumpToSheet}
      />
    );
  }

  // ==========================================
  // 4. Waiting Lobby + Rules + Chat + Mini Study
  // ==========================================
  const isHost = room.meta.hostId === userId;
  const rules = room.meta.rules || DEFAULT_RULES;
  const playersList = Object.values(room.players);
  const me = room.players[userId];
  const chatMessages = Object.values(room.chat || {}).sort(
    (a, b) => a.timestamp - b.timestamp
  );
  const matchingCount = filterQuestionsForBattle(rules).length;
  const allReady = playersList.length >= 2 && playersList.every((p) => p.ready);

  return (
    <div className="lobby-layout">
      {/* Top Room Header */}
      <div className="lab-card lobby-header-bar">
        <div className="lobby-room-info">
          <div className="room-code-box">
            <span className="room-code-label">ROOM CODE</span>
            <span className="room-code-val mono">{room.roomId}</span>
            <button
              type="button"
              className="copy-code-btn"
              onClick={handleCopyCode}
              title="ルームコードをコピー"
            >
              {copiedCode ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedCode ? 'コピー済' : 'コピー'}</span>
            </button>
          </div>
          {isFirebaseConfigured ? (
            <span className="conn-badge online">
              <Wifi size={12} /> Firebase 同期中
            </span>
          ) : (
            <span className="conn-badge local">
              <Bot size={12} /> ローカル疑似対戦 (CPU Bot)
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn-ghost-sm"
          onClick={() => setActiveRoomId(null)}
        >
          <LogOut size={15} />
          <span>退出</span>
        </button>
      </div>

      <div className="lobby-main-grid">
        {/* Left Column: Players + Host Rules + Mini Study */}
        <div className="lobby-left-col">
          {/* Players Card */}
          <section className="lab-card">
            <div className="card-header-row">
              <div className="card-title-group">
                <Users size={17} className="text-blue" />
                <h3 className="card-title">参加プレイヤー（{playersList.length}名）</h3>
              </div>
              <button
                type="button"
                className={`ready-toggle-btn ${me?.ready ? 'is-ready' : ''}`}
                onClick={() =>
                  togglePlayerReady(room.roomId, userId, !me?.ready)
                }
              >
                {me?.ready ? (
                  <>
                    <Check size={15} /> 準備完了！
                  </>
                ) : (
                  '準備完了にする'
                )}
              </button>
            </div>

            <div className="players-list">
              {playersList.map((p) => (
                <div key={p.id} className="player-row">
                  <div className="player-name-wrap">
                    {p.id === room.meta.hostId && (
                      <Crown size={14} className="text-amber" aria-label="ホスト" />
                    )}
                    {p.isBot && (
                      <Bot size={14} className="text-blue" aria-label="CPUボット" />
                    )}
                    <span className="player-row-name">
                      {p.name}
                      {p.id === userId && ' (あなた)'}
                    </span>
                  </div>
                  <span
                    className={`ready-pill ${p.ready ? 'ready' : 'waiting'}`}
                  >
                    {p.ready ? 'READY' : '待機中'}
                  </span>
                </div>
              ))}
            </div>

            {isHost && (
              <div className="start-battle-bar">
                <span className="matching-hint">
                  出題予定: <strong className="mono">{matchingCount}</strong> 問
                </span>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleStartBattle}
                  disabled={!allReady}
                  title={
                    !allReady
                      ? '全員が「準備完了」になると開始できます'
                      : '対戦を開始する'
                  }
                >
                  <Play size={16} />
                  <span>{allReady ? '対戦スタート！' : '全員の準備待ち...'}</span>
                </button>
              </div>
            )}
          </section>

          {/* Host Rule Settings */}
          <section className="lab-card">
            <div className="card-header-row">
              <div className="card-title-group">
                <Sliders size={17} className="text-blue" />
                <h3 className="card-title">
                  対戦ルール設定{!isHost && '（ホストのみ変更可）'}
                </h3>
              </div>
            </div>

            <div className="rules-grid">
              <div className="rule-field">
                <label>単元</label>
                <select
                  className="lab-select"
                  value={rules.unit}
                  disabled={!isHost}
                  onChange={(e) =>
                    handleRuleChange({
                      unit: e.target.value as BattleRules['unit'],
                    })
                  }
                >
                  <option value="all">全単元（ミックス）</option>
                  <option value="battery">電池・酸化還元</option>
                  <option value="electrolysis">電気分解・金属の製錬</option>
                  <option value="rate">化学反応の速さ</option>
                </select>
              </div>

              <div className="rule-field">
                <label>教材ソース</label>
                <select
                  className="lab-select"
                  value={rules.source}
                  disabled={!isHost}
                  onChange={(e) =>
                    handleRuleChange({
                      source: e.target.value as BattleRules['source'],
                    })
                  }
                >
                  <option value="all">すべて</option>
                  <option value="問題集">問題集</option>
                  <option value="基本トレ">基本トレ</option>
                  <option value="授業プリント">授業プリント</option>
                </select>
              </div>

              <div className="rule-field">
                <label>出題形式</label>
                <select
                  className="lab-select"
                  value={rules.mode}
                  disabled={!isHost}
                  onChange={(e) =>
                    handleRuleChange({
                      mode: e.target.value as BattleRules['mode'],
                    })
                  }
                >
                  <option value="mix">ミックス（4択＋ノック）</option>
                  <option value="choice">4択早押し</option>
                  <option value="electrode_knock">電極反応ノック</option>
                </select>
              </div>

              <div className="rule-field">
                <label>問題数</label>
                <select
                  className="lab-select mono"
                  value={rules.questionCount}
                  disabled={!isHost}
                  onChange={(e) =>
                    handleRuleChange({ questionCount: Number(e.target.value) })
                  }
                >
                  <option value={3}>3 問（サクッと）</option>
                  <option value={5}>5 問（標準）</option>
                  <option value={8}>8 問（しっかり）</option>
                  <option value={10}>10 問（ガチ）</option>
                </select>
              </div>

              <div className="rule-field">
                <label>制限時間 / 問</label>
                <select
                  className="lab-select mono"
                  value={rules.timeLimitSec}
                  disabled={!isHost}
                  onChange={(e) =>
                    handleRuleChange({ timeLimitSec: Number(e.target.value) })
                  }
                >
                  <option value={10}>10 秒</option>
                  <option value={15}>15 秒</option>
                  <option value={20}>20 秒</option>
                  <option value={30}>30 秒</option>
                </select>
              </div>

              <div className="rule-field">
                <label>ライフ制（サバイバル）</label>
                <button
                  type="button"
                  disabled={!isHost}
                  className={`life-toggle-btn ${rules.lifeMode ? 'active' : ''}`}
                  onClick={() =>
                    handleRuleChange({ lifeMode: !rules.lifeMode })
                  }
                >
                  <Heart size={14} fill={rules.lifeMode ? 'currentColor' : 'none'} />
                  <span>{rules.lifeMode ? 'あり（ライフ3）' : 'なし（通常）'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Waiting-Room Mini Study Panel */}
          <MiniStudyPanel
            masteryMap={masteryMap}
            onUpdateMastery={onUpdateMastery}
          />
        </div>

        {/* Right Column: Lobby Chat */}
        <div className="lobby-right-col">
          <LobbyChat
            messages={chatMessages}
            currentUserId={userId}
            onSendText={(text) =>
              sendChatMessage(
                room.roomId,
                userId,
                playerName.trim() || 'ラボ生',
                'text',
                text
              )
            }
            onSendQuick={(text) =>
              sendChatMessage(
                room.roomId,
                userId,
                playerName.trim() || 'ラボ生',
                'quick',
                text
              )
            }
            onJumpToSheet={onJumpToSheet}
          />
        </div>
      </div>
    </div>
  );
};
