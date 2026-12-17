import React, { useEffect, useState, useRef } from 'react';
import { Flame, Heart, Clock, Zap, CheckCircle2, XCircle, Send, LogOut } from 'lucide-react';
import type { BattlePlayer, BattleRoom, Question } from '../types/chemistry';
import { QUESTION_MAP, UNIT_META, checkInputAnswer } from '../data/dataLoader';
import { calculatePoints, submitBattleAnswer, advanceBattleQuestion } from '../services/roomService';
import { recordPortalStudy } from '../services/portalTracker';
import { SvgDiagram } from './SvgDiagram';
import { ChemMiniKeyboard } from './ChemMiniKeyboard';

interface BattleArenaProps {
  room: BattleRoom;
  currentUserId: string;
  onReturnToLobby?: () => void;
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  room,
  currentUserId,
  onReturnToLobby,
}) => {
  const { meta, players, questionIds, currentQIndex } = room;
  const rules = meta.rules;
  const isHost = meta.hostId === currentUserId;
  const currentQuestion: Question | undefined = QUESTION_MAP[questionIds[currentQIndex]];

  const [countdown, setCountdown] = useState<number | 'START' | null>(3);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [flash, setFlash] = useState<{
    type: 'correct' | 'wrong';
    points: number;
    timeBonus: number;
    multiplier: number;
  } | null>(null);

  const qStartTimeRef = useRef<number>(Date.now());
  const advancingRef = useRef<boolean>(false);
  const botTimerRef = useRef<number | null>(null);

  const me = players[currentUserId];
  const opponent: BattlePlayer | undefined = Object.values(players).find(
    (p) => p.id !== currentUserId
  );

  const myAnswer = me?.answers?.[currentQIndex];
  const oppAnswer = opponent?.answers?.[currentQIndex];

  // Initial 3-2-1-START countdown
  useEffect(() => {
    setCountdown(3);
    const t1 = window.setTimeout(() => setCountdown(2), 600);
    const t2 = window.setTimeout(() => setCountdown(1), 1200);
    const t3 = window.setTimeout(() => setCountdown('START'), 1800);
    const t4 = window.setTimeout(() => {
      setCountdown(null);
      qStartTimeRef.current = Date.now();
    }, 2350);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [room.roomId]);

  // Reset per-question UI state
  useEffect(() => {
    setElapsedMs(0);
    setInputValue('');
    setFlash(null);
    advancingRef.current = false;
    qStartTimeRef.current = Date.now();
  }, [currentQIndex]);

  // Question timer
  useEffect(() => {
    if (countdown !== null || !currentQuestion) return;
    const totalMs = rules.timeLimitSec * 1000;

    const interval = window.setInterval(() => {
      const nowElapsed = Date.now() - qStartTimeRef.current;
      setElapsedMs(Math.min(nowElapsed, totalMs));

      if (nowElapsed >= totalMs && !myAnswer) {
        // Auto-submit timeout for current user
        handleTimeout();
      }
    }, 50);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown, currentQIndex, myAnswer, rules.timeLimitSec]);

  // Local CPU Bot answer simulation
  useEffect(() => {
    if (countdown !== null || !currentQuestion || !opponent?.isBot) return;
    if (oppAnswer) return;

    const minDelay = 2000;
    const maxDelay = Math.max(2600, (rules.timeLimitSec - 1.5) * 1000);
    const delay = minDelay + Math.random() * (maxDelay - minDelay);

    botTimerRef.current = window.setTimeout(() => {
      const botCorrect = Math.random() < 0.72;
      const nextCombo = botCorrect ? opponent.combo + 1 : 0;
      const nextMaxCombo = Math.max(opponent.maxCombo, nextCombo);
      const nextLife =
        rules.lifeMode && !botCorrect
          ? Math.max(0, opponent.life - 1)
          : opponent.life;
      const { points } = calculatePoints(
        botCorrect,
        delay,
        rules.timeLimitSec,
        nextCombo
      );

      let chosenId: string | undefined;
      if (currentQuestion.options && currentQuestion.options.length > 0) {
        const target = botCorrect
          ? currentQuestion.options.find((o) => o.isCorrect)
          : currentQuestion.options.find((o) => !o.isCorrect);
        chosenId = target?.id;
      }

      submitBattleAnswer(
        room.roomId,
        opponent.id,
        currentQIndex,
        {
          choiceId: chosenId,
          inputText: botCorrect ? currentQuestion.displayAnswer : '誤答',
          isCorrect: botCorrect,
          timeMs: Math.round(delay),
          pointsEarned: points,
        },
        opponent.score + points,
        nextCombo,
        nextMaxCombo,
        nextLife
      );
    }, delay);

    return () => {
      if (botTimerRef.current) clearTimeout(botTimerRef.current);
    };
  }, [countdown, currentQIndex, opponent, oppAnswer, currentQuestion, room.roomId, rules.lifeMode, rules.timeLimitSec]);

  // Advance when all players have answered
  useEffect(() => {
    if (countdown !== null || !isHost || advancingRef.current) return;
    const playerList = Object.values(players);
    const allAnswered =
      playerList.length > 0 &&
      playerList.every((p) => Boolean(p.answers?.[currentQIndex]));

    if (allAnswered) {
      advancingRef.current = true;
      const someoneDead =
        rules.lifeMode && playerList.some((p) => p.life <= 0);
      const isLast = currentQIndex + 1 >= questionIds.length || someoneDead;

      const t = window.setTimeout(() => {
        advanceBattleQuestion(room.roomId, currentQIndex + 1, isLast);
      }, 1150);

      return () => clearTimeout(t);
    }
  }, [players, currentQIndex, countdown, isHost, questionIds.length, room.roomId, rules.lifeMode]);

  const handleTimeout = () => {
    if (!me || myAnswer) return;
    const nextLife = rules.lifeMode ? Math.max(0, me.life - 1) : me.life;
    setFlash({ type: 'wrong', points: 0, timeBonus: 0, multiplier: 1 });
    recordPortalStudy(false);
    submitBattleAnswer(
      room.roomId,
      me.id,
      currentQIndex,
      {
        isCorrect: false,
        timeMs: rules.timeLimitSec * 1000,
        pointsEarned: 0,
      },
      me.score,
      0,
      me.maxCombo,
      nextLife
    );
  };

  const handleSelectChoice = (choiceId: string) => {
    if (!me || myAnswer || !currentQuestion || countdown !== null) return;
    const opt = currentQuestion.options?.find((o) => o.id === choiceId);
    const isCorrect = Boolean(opt?.isCorrect);
    const timeMs = Math.max(150, Date.now() - qStartTimeRef.current);
    const nextCombo = isCorrect ? me.combo + 1 : 0;
    const nextMaxCombo = Math.max(me.maxCombo, nextCombo);
    const nextLife =
      rules.lifeMode && !isCorrect ? Math.max(0, me.life - 1) : me.life;
    const { points, timeBonus, multiplier } = calculatePoints(
      isCorrect,
      timeMs,
      rules.timeLimitSec,
      nextCombo
    );

    setFlash({
      type: isCorrect ? 'correct' : 'wrong',
      points,
      timeBonus,
      multiplier,
    });
    recordPortalStudy(isCorrect);

    submitBattleAnswer(
      room.roomId,
      me.id,
      currentQIndex,
      {
        choiceId,
        isCorrect,
        timeMs,
        pointsEarned: points,
      },
      me.score + points,
      nextCombo,
      nextMaxCombo,
      nextLife
    );
  };

  const handleSubmitInput = (e: React.FormEvent) => {
    e.preventDefault();
    if (!me || myAnswer || !currentQuestion || countdown !== null) return;
    const isCorrect = checkInputAnswer(currentQuestion, inputValue);
    const timeMs = Math.max(150, Date.now() - qStartTimeRef.current);
    const nextCombo = isCorrect ? me.combo + 1 : 0;
    const nextMaxCombo = Math.max(me.maxCombo, nextCombo);
    const nextLife =
      rules.lifeMode && !isCorrect ? Math.max(0, me.life - 1) : me.life;
    const { points, timeBonus, multiplier } = calculatePoints(
      isCorrect,
      timeMs,
      rules.timeLimitSec,
      nextCombo
    );

    setFlash({
      type: isCorrect ? 'correct' : 'wrong',
      points,
      timeBonus,
      multiplier,
    });
    recordPortalStudy(isCorrect);

    submitBattleAnswer(
      room.roomId,
      me.id,
      currentQIndex,
      {
        inputText: inputValue,
        isCorrect,
        timeMs,
        pointsEarned: points,
      },
      me.score + points,
      nextCombo,
      nextMaxCombo,
      nextLife
    );
  };

  if (countdown !== null) {
    return (
      <div className="battle-countdown-stage lab-card">
        <div className="countdown-label">BATTLE STARTING</div>
        <div key={String(countdown)} className="countdown-number mono">
          {countdown}
        </div>
        <div className="countdown-sub">
          {rules.mode === 'choice'
            ? '4択早押しバトル'
            : rules.mode === 'electrode_knock'
            ? '電極反応ノック対決'
            : 'ミックスバトル'}
          {' · '}全{questionIds.length}問
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return <div className="lab-card">問題を読み込み中...</div>;
  }

  const totalMs = rules.timeLimitSec * 1000;
  const remainSec = Math.max(0, (totalMs - elapsedMs) / 1000);
  const progressPct = Math.max(0, Math.min(100, ((totalMs - elapsedMs) / totalMs) * 100));

  return (
    <div className="battle-arena">
      {onReturnToLobby && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
          <button
            type="button"
            className="btn-ghost-sm"
            onClick={onReturnToLobby}
          >
            <LogOut size={15} />
            <span>対戦を中断してロビーへ戻る</span>
          </button>
        </div>
      )}
      {/* Live Scoreboard */}
      <div className="battle-scoreboard">
        <div className={`player-hud mine ${flash?.type === 'correct' ? 'pulse-good' : ''}`}>
          <div className="hud-top">
            <span className="hud-name">{me?.name || 'あなた'}</span>
            {me && me.combo >= 2 && (
              <span className="combo-badge mono">
                <Flame size={12} /> {me.combo} COMBO
              </span>
            )}
          </div>
          <div className="hud-bottom">
            <span className="hud-score mono">{me?.score ?? 0}</span>
            {rules.lifeMode && (
              <div className="life-hearts" aria-label="ライフ">
                {[0, 1, 2].map((i) => (
                  <Heart
                    key={i}
                    size={15}
                    className={i < (me?.life ?? 3) ? 'heart-on' : 'heart-off'}
                    fill={i < (me?.life ?? 3) ? 'currentColor' : 'none'}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="battle-center-meta">
          <span className="q-counter mono">
            Q {currentQIndex + 1} / {questionIds.length}
          </span>
          <div className={`timer-pill mono ${remainSec <= 4 ? 'urgent' : ''}`}>
            <Clock size={14} />
            <span>{remainSec.toFixed(1)}s</span>
          </div>
        </div>

        {opponent ? (
          <div className="player-hud opponent">
            <div className="hud-top">
              <span className="hud-name">{opponent.name}</span>
              {oppAnswer && (
                <span
                  className={`opp-status ${
                    oppAnswer.isCorrect ? 'ok' : 'ng'
                  }`}
                >
                  {oppAnswer.isCorrect ? '正解!' : 'ミス'}
                </span>
              )}
            </div>
            <div className="hud-bottom">
              <span className="hud-score mono">{opponent.score}</span>
              {rules.lifeMode && (
                <div className="life-hearts">
                  {[0, 1, 2].map((i) => (
                    <Heart
                      key={i}
                      size={15}
                      className={i < opponent.life ? 'heart-on' : 'heart-off'}
                      fill={i < opponent.life ? 'currentColor' : 'none'}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="player-hud opponent">
            <span className="hud-name">対戦相手待機中</span>
          </div>
        )}
      </div>

      {/* Timer Bar */}
      <div className="battle-timer-track">
        <div
          className={`battle-timer-fill ${remainSec <= 4 ? 'urgent' : ''}`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Card with crisp flash feedback */}
      <div
        className={`lab-card battle-question-card ${
          flash ? `flash-${flash.type}` : ''
        }`}
      >
        {flash && (
          <div className={`battle-flash-banner ${flash.type}`}>
            {flash.type === 'correct' ? (
              <>
                <CheckCircle2 size={18} />
                <span className="mono font-bold">+{flash.points} pts</span>
                {flash.timeBonus > 0 && (
                  <span className="flash-tag mono">
                    <Zap size={12} /> 早押し +{flash.timeBonus}
                  </span>
                )}
                {flash.multiplier > 1 && (
                  <span className="flash-tag mono">
                    ×{flash.multiplier} コンボ
                  </span>
                )}
              </>
            ) : (
              <>
                <XCircle size={18} />
                <span>不正解 / コンボリセット</span>
              </>
            )}
          </div>
        )}

        <div className="q-meta-row">
          <span className={`unit-tag ${UNIT_META[currentQuestion.unit].colorClass}`}>
            {UNIT_META[currentQuestion.unit].shortLabel}
          </span>
          <span className="q-subtopic">{currentQuestion.subtopic}</span>
          <span className="q-source-badge">{currentQuestion.source}</span>
        </div>

        <h2 className="battle-prompt">{currentQuestion.prompt}</h2>

        {currentQuestion.svgDiagram && (
          <SvgDiagram config={currentQuestion.svgDiagram} />
        )}

        {currentQuestion.type === 'choice' && currentQuestion.options ? (
          <div className="battle-choices-grid">
            {currentQuestion.options.map((opt) => {
              const isChosen = myAnswer?.choiceId === opt.id;
              let stateCls = '';
              if (myAnswer) {
                if (opt.isCorrect) stateCls = 'is-correct';
                else if (isChosen) stateCls = 'is-wrong';
                else stateCls = 'is-dim';
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`battle-choice-btn ${stateCls}`}
                  disabled={Boolean(myAnswer)}
                  onClick={() => handleSelectChoice(opt.id)}
                >
                  <span className="choice-id mono">{opt.id}</span>
                  <span className="choice-text">{opt.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <form className="battle-input-area" onSubmit={handleSubmitInput}>
            <div className="battle-input-row">
              <input
                type="text"
                className="chem-text-input mono"
                placeholder="化学式・半反応式を入力（下のボタンで簡単入力）"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={Boolean(myAnswer)}
                autoFocus
              />
              <button
                type="submit"
                className="btn-primary"
                disabled={Boolean(myAnswer) || !inputValue.trim()}
              >
                <Send size={15} />
                <span>解答</span>
              </button>
            </div>
            <ChemMiniKeyboard
              presets={currentQuestion.keyboardPresets}
              onInsert={(tok) => setInputValue((v) => v + tok)}
              onBackspace={() => setInputValue((v) => v.slice(0, -1))}
              onClear={() => setInputValue('')}
              disabled={Boolean(myAnswer)}
            />
            {myAnswer && (
              <div className="battle-input-answer-reveal">
                模範解答:{' '}
                <code className="mono">{currentQuestion.displayAnswer}</code>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
