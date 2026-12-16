/* Study Portal - Shared Online Battle Engine (Firebase RTDB REST + Detailed Settings) */
(function (global) {
  'use strict';

  const DEFAULT_FIREBASE_DB_URL =
    'https://chirimaster-8170e-default-rtdb.asia-southeast1.firebasedatabase.app';
  const UID_STORAGE_KEY = 'study_portal_battle_uid_v1';
  const NICK_STORAGE_KEY = 'study_portal_battle_nick_v1';

  const RULE_LABELS = {
    normal: '通常ルール',
    double_last: '最終問題2倍',
    survival: 'サバイバル（2ミス脱落）',
    sudden_death: 'サドンデス（1ミス脱落）',
  };

  function getUid() {
    try {
      let id = localStorage.getItem(UID_STORAGE_KEY);
      if (!id) {
        id = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem(UID_STORAGE_KEY, id);
      }
      return id;
    } catch {
      return 'u_' + Math.random().toString(36).slice(2, 10);
    }
  }

  function getDefaultNick() {
    const acc = global.StudyPortalTracker?.loadAccount?.();
    if (acc?.username) return acc.username;
    const chatNick = global.StudyPortalTracker?.getChatNickname?.();
    if (chatNick) return chatNick;
    try {
      return localStorage.getItem(NICK_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  }

  function saveNick(nick) {
    try {
      localStorage.setItem(NICK_STORAGE_KEY, String(nick || '').trim().slice(0, 20));
    } catch {
      // ignore
    }
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[c]);
  }

  function makeCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function normalizeRoom(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const rawQ = raw.questions;
    const questions = Array.isArray(rawQ)
      ? rawQ
      : rawQ && typeof rawQ === 'object'
        ? Object.values(rawQ)
        : [];
    const players = {};
    if (raw.players && typeof raw.players === 'object') {
      for (const [pid, p] of Object.entries(raw.players)) {
        if (!p || typeof p !== 'object') continue;
        players[pid] = {
          name: p.name || 'ゲスト',
          score: Number(p.score) || 0,
          combo: Number(p.combo) || 0,
          misses: Number(p.misses) || 0,
          isAlive: p.isAlive !== false,
          currentAnswer:
            typeof p.currentAnswer === 'string' && p.currentAnswer.length > 0
              ? p.currentAnswer
              : null,
          answerTimeMs: typeof p.answerTimeMs === 'number' ? p.answerTimeMs : null,
        };
      }
    }
    const settings = {
      scopeId: 'all',
      questionCount: 5,
      timeLimitSec: 15,
      rule: 'normal',
      speedBonus: true,
      shuffleOptions: true,
      ...(raw.settings || {}),
    };
    return {
      roomId: raw.roomId || '',
      hostId: raw.hostId || '',
      status: raw.status || 'waiting',
      isPublic: Boolean(raw.isPublic),
      settings,
      questions,
      currentQuestionIndex: Number(raw.currentQuestionIndex) || 0,
      questionStartedAt: typeof raw.questionStartedAt === 'number' ? raw.questionStartedAt : null,
      players,
      messages: raw.messages && typeof raw.messages === 'object' ? raw.messages : {},
    };
  }

  async function fbReq(ns, path, options) {
    const cleanPath = path ? `/${path}` : '';
    const url = `${DEFAULT_FIREBASE_DB_URL}/rooms/${ns}${cleanPath}.json`;
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...(options || {}),
    });
    if (!res.ok) throw new Error(`通信エラー (${res.status})`);
    return res.json();
  }

  function mount(containerEl, config) {
    if (!containerEl || !config) return () => {};

    const subjectId = config.subjectId;
    const ns = `_battle_${subjectId}_v1`;
    const uid = getUid();
    const scopes = Array.isArray(config.scopes) ? config.scopes : [{ id: 'all', label: '全範囲' }];
    const formats = Array.isArray(config.formats) ? config.formats : null;
    const customRangeCfg = config.customRange || null;
    const QUICK_PHRASES = ['よろしくお願いします！', 'もう1戦やりましょう！', 'ナイス解答！', '今の難しかった…'];

    let destroyed = false;
    let pollTimer = null;
    let tickTimer = null;
    let roomId = null;
    let room = null;
    let pubRooms = [];
    let errorMsg = '';
    let busy = false;

    // Lobby form state
    let nick = getDefaultNick();
    let formScope = scopes[0]?.id || 'all';
    // 入力中は空文字を許容するため文字列で保持し、数値化はルーム作成時に行う
    let formRangeStart = String(customRangeCfg ? customRangeCfg.min : 1);
    let formRangeEnd = String(customRangeCfg ? Math.min(customRangeCfg.max, customRangeCfg.min + 99) : 100);
    let formFormat = formats?.[0]?.id || 'default';
    let formCount = 10;
    let formTimeLimit = 15;
    let formRule = 'normal';
    let formSpeedBonus = true;
    let formShuffleOptions = true;
    let formPublic = true;
    let joinCode = '';

    // Question local state
    let activeQIdx = -1;
    let displayOptions = [];
    let mySelected = null;
    let revealedIdx = -1;
    let allAnsweredSince = null;
    let resultsHistory = [];
    let chatText = '';
    let composing = false;
    let pendingRender = false;

    function applyMath(root) {
      if (typeof config.renderMath === 'function') {
        try {
          config.renderMath(root);
        } catch {
          // ignore
        }
      }
    }

    function stopTimers() {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
      if (tickTimer) {
        clearInterval(tickTimer);
        tickTimer = null;
      }
    }

    function startPolling() {
      if (pollTimer) clearInterval(pollTimer);
      const interval = roomId ? (room?.status === 'playing' ? 750 : 1800) : 3000;
      pollTimer = setInterval(refreshFromServer, interval);
    }

    async function refreshFromServer() {
      if (destroyed) return;
      try {
        if (!roomId) {
          const all = await fbReq(ns, '');
          const list = [];
          if (all && typeof all === 'object') {
            for (const [code, raw] of Object.entries(all)) {
              const r = normalizeRoom(raw);
              if (r && r.isPublic && r.status === 'waiting') {
                list.push({
                  code,
                  hostName: r.players[r.hostId]?.name || 'ホスト',
                  scopeLabel: scopes.find((s) => s.id === r.settings.scopeId)?.label || '全範囲',
                  count: r.settings.questionCount,
                  timeLimitSec: r.settings.timeLimitSec,
                  rule: r.settings.rule,
                  members: Object.keys(r.players).length,
                });
              }
            }
          }
          pubRooms = list;
          render();
        } else {
          const raw = await fbReq(ns, roomId);
          if (!raw) {
            roomId = null;
            room = null;
            errorMsg = 'ルームが終了しました（ホストが退出しました）';
            startPolling();
            render();
            return;
          }
          const nextRoom = normalizeRoom(raw);
          const prevStatus = room?.status;
          const prevIdx = room?.currentQuestionIndex;
          room = nextRoom;
          if (prevStatus !== nextRoom.status) {
            startPolling();
          }
          if (nextRoom.status === 'playing' && prevIdx !== nextRoom.currentQuestionIndex) {
            onQuestionChanged();
          }
          evaluateIfNeeded();
          render();
        }
      } catch {
        // silent retry on next poll
      }
    }

    function onQuestionChanged() {
      if (!room) return;
      const idx = room.currentQuestionIndex;
      if (activeQIdx === idx) return;
      activeQIdx = idx;
      mySelected = null;
      revealedIdx = -1;
      allAnsweredSince = null;
      const q = room.questions[idx];
      if (q && Array.isArray(q.options)) {
        displayOptions = room.settings.shuffleOptions !== false ? shuffle(q.options) : [...q.options];
      } else {
        displayOptions = [];
      }
    }

    async function evaluateIfNeeded() {
      if (!room || !roomId || room.status !== 'playing') return;
      const idx = room.currentQuestionIndex;
      if (revealedIdx === idx) return;
      const q = room.questions[idx];
      if (!q) return;

      const alive = Object.values(room.players).filter((p) => p.isAlive);
      const allAnswered =
        alive.length > 0 &&
        alive.every((p) => typeof p.currentAnswer === 'string' && p.currentAnswer.length > 0);
      const limitSec = Number(room.settings.timeLimitSec ?? 15);
      const startedAt = room.questionStartedAt;
      const timeUp = limitSec > 0 && startedAt !== null && Date.now() - startedAt >= limitSec * 1000;

      if (!allAnswered && !timeUp) {
        allAnsweredSince = null;
        return;
      }
      if (allAnswered && !timeUp) {
        if (allAnsweredSince === null) allAnsweredSince = Date.now();
        if (Date.now() - allAnsweredSince < 2500) return;
      }

      revealedIdx = idx;
      const mine = room.players[uid];
      const isAliveBefore = mine ? mine.isAlive : false;
      const answeredId = mine?.currentAnswer || null;
      const correct = isAliveBefore && answeredId === q.correctId;

      let points = 0;
      if (correct) {
        if (room.settings.speedBonus === false) {
          points = 100;
        } else {
          const refMs = limitSec > 0 ? limitSec * 1000 : 15000;
          const elapsedMs = mine?.answerTimeMs ?? refMs;
          points = 100 + Math.max(0, Math.round((refMs - elapsedMs) / 100));
        }
        if (room.settings.rule === 'double_last' && idx === room.questions.length - 1) {
          points *= 2;
        }
      }

      const prevMisses = mine?.misses || 0;
      const nextMisses = prevMisses + (isAliveBefore && !correct ? 1 : 0);
      let nextAlive = isAliveBefore;
      if (room.settings.rule === 'survival' && nextMisses >= 2) nextAlive = false;
      if (room.settings.rule === 'sudden_death' && nextMisses >= 1) nextAlive = false;

      resultsHistory[idx] = {
        question: q,
        myOptionId: answeredId,
        correct,
        points,
      };

      if (isAliveBefore) {
        global.StudyPortalTracker?.record?.(subjectId, { count: 1, correct });
        try {
          await fbReq(ns, `${roomId}/players/${uid}`, {
            method: 'PATCH',
            body: JSON.stringify({
              score: (mine?.score || 0) + points,
              combo: correct ? (mine?.combo || 0) + 1 : 0,
              misses: nextMisses,
              isAlive: nextAlive,
            }),
          });
        } catch {
          // ignore
        }
      }
      render();
    }

    async function createRoom() {
      if (busy) return;
      busy = true;
      errorMsg = '';
      render();
      try {
        const playerName = (nick || '').trim() || 'ゲスト';
        saveNick(playerName);
        let code = makeCode();
        for (let i = 0; i < 4; i++) {
          const exists = await fbReq(ns, code);
          if (!exists) break;
          code = makeCode();
        }
        const rangeMin = customRangeCfg ? customRangeCfg.min : 1;
        const rangeMax = customRangeCfg ? customRangeCfg.max : 100;
        const clampRange = (v, fallback) => {
          const n = parseInt(v, 10);
          return Number.isNaN(n) ? fallback : Math.min(rangeMax, Math.max(rangeMin, n));
        };
        let rangeStart = clampRange(formRangeStart, rangeMin);
        let rangeEnd = clampRange(formRangeEnd, Math.min(rangeMax, rangeMin + 99));
        if (rangeStart > rangeEnd) [rangeStart, rangeEnd] = [rangeEnd, rangeStart];
        const payload = {
          roomId: code,
          hostId: uid,
          status: 'waiting',
          isPublic: formPublic,
          settings: {
            scopeId: formScope,
            rangeStart,
            rangeEnd,
            formatId: formFormat,
            questionCount: formCount,
            timeLimitSec: formTimeLimit,
            rule: formRule,
            speedBonus: formSpeedBonus,
            shuffleOptions: formShuffleOptions,
          },
          questions: [],
          currentQuestionIndex: 0,
          questionStartedAt: null,
          players: {
            [uid]: { name: playerName, score: 0, combo: 0, misses: 0, isAlive: true },
          },
          createdAt: Date.now(),
        };
        await fbReq(ns, code, { method: 'PUT', body: JSON.stringify(payload) });
        await fbReq(ns, `${code}/messages`, {
          method: 'POST',
          body: JSON.stringify({
            senderId: 'system',
            senderName: 'システム',
            text: `${playerName} がルームを作成しました`,
            type: 'system',
            createdAt: Date.now(),
          }),
        });
        roomId = code;
        room = normalizeRoom(payload);
        startPolling();
      } catch (err) {
        errorMsg = err.message || 'ルーム作成に失敗しました。';
      } finally {
        busy = false;
        render();
      }
    }

    async function joinRoom(targetCode) {
      const code = String(targetCode || '').trim().toUpperCase();
      if (code.length !== 4 || busy) return;
      busy = true;
      errorMsg = '';
      render();
      try {
        const raw = await fbReq(ns, code);
        if (!raw) {
          errorMsg = 'そのルームIDのルームは見つかりませんでした。';
          return;
        }
        const r = normalizeRoom(raw);
        if (r.status === 'finished') {
          errorMsg = 'そのルームはすでに対戦が終了しています。';
          return;
        }
        const playerName = (nick || '').trim() || 'ゲスト';
        saveNick(playerName);
        if (!r.players[uid]) {
          const isSpectator = r.status === 'playing';
          await fbReq(ns, `${code}/players/${uid}`, {
            method: 'PUT',
            body: JSON.stringify({
              name: playerName,
              score: 0,
              combo: 0,
              misses: 0,
              isAlive: !isSpectator,
            }),
          });
          await fbReq(ns, `${code}/messages`, {
            method: 'POST',
            body: JSON.stringify({
              senderId: 'system',
              senderName: 'システム',
              text: `${playerName} が入室しました`,
              type: 'system',
              createdAt: Date.now(),
            }),
          });
        }
        roomId = code;
        await refreshFromServer();
        startPolling();
      } catch (err) {
        errorMsg = err.message || '入室に失敗しました。';
      } finally {
        busy = false;
        render();
      }
    }

    async function leaveRoom() {
      if (!roomId || !room) return;
      const code = roomId;
      const isHost = room.hostId === uid;
      try {
        if (isHost) {
          await fbReq(ns, code, { method: 'DELETE' });
        } else {
          await fbReq(ns, `${code}/players/${uid}`, { method: 'DELETE' });
        }
      } catch {
        // ignore
      }
      roomId = null;
      room = null;
      activeQIdx = -1;
      revealedIdx = -1;
      resultsHistory = [];
      startPolling();
      render();
    }

    async function startGame() {
      if (!room || !roomId || room.hostId !== uid || busy) return;
      busy = true;
      errorMsg = '';
      render();
      try {
        const pool = await Promise.resolve(
          config.getQuestions(room.settings.scopeId, room.settings.questionCount, room.settings),
        );
        const selected = shuffle(pool).slice(0, room.settings.questionCount);
        if (selected.length === 0) {
          errorMsg = '選択された範囲に問題がありません。';
          return;
        }
        const resetPlayers = {};
        for (const [pid, p] of Object.entries(room.players)) {
          resetPlayers[pid] = {
            name: p.name,
            score: 0,
            combo: 0,
            misses: 0,
            isAlive: true,
          };
        }
        resultsHistory = [];
        activeQIdx = -1;
        await fbReq(ns, roomId, {
          method: 'PATCH',
          body: JSON.stringify({
            status: 'playing',
            questions: selected,
            currentQuestionIndex: 0,
            questionStartedAt: Date.now(),
            players: resetPlayers,
          }),
        });
        await refreshFromServer();
        onQuestionChanged();
        startPolling();
      } catch (err) {
        errorMsg = err.message || '対戦開始に失敗しました。';
      } finally {
        busy = false;
        render();
      }
    }

    async function advanceQuestion() {
      if (!room || !roomId || room.hostId !== uid) return;
      const idx = room.currentQuestionIndex;
      const aliveCount = Object.values(room.players).filter((p) => p.isAlive).length;
      const isLast = idx >= room.questions.length - 1;
      const isEliminatedEnd =
        (room.settings.rule === 'survival' || room.settings.rule === 'sudden_death') &&
        Object.keys(room.players).length > 1 &&
        aliveCount <= 1;

      if (isLast || isEliminatedEnd) {
        await fbReq(ns, roomId, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'finished' }),
        });
      } else {
        const nextPlayers = {};
        for (const [pid, p] of Object.entries(room.players)) {
          nextPlayers[pid] = {
            name: p.name,
            score: p.score,
            combo: p.combo,
            misses: p.misses,
            isAlive: p.isAlive,
          };
        }
        await fbReq(ns, roomId, {
          method: 'PATCH',
          body: JSON.stringify({
            currentQuestionIndex: idx + 1,
            questionStartedAt: Date.now(),
            players: nextPlayers,
          }),
        });
      }
      await refreshFromServer();
    }

    async function backToLobby() {
      if (!room || !roomId || room.hostId !== uid) return;
      const nextPlayers = {};
      for (const [pid, p] of Object.entries(room.players)) {
        nextPlayers[pid] = { name: p.name, score: 0, combo: 0, misses: 0, isAlive: true };
      }
      resultsHistory = [];
      activeQIdx = -1;
      revealedIdx = -1;
      await fbReq(ns, roomId, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'waiting',
          questions: [],
          currentQuestionIndex: 0,
          questionStartedAt: null,
          players: nextPlayers,
        }),
      });
      await refreshFromServer();
    }

    async function submitChoice(optionId) {
      if (!room || !roomId || room.status !== 'playing') return;
      const idx = room.currentQuestionIndex;
      if (revealedIdx === idx) return;
      const mine = room.players[uid];
      if (!mine?.isAlive) return;

      mySelected = optionId;
      const elapsed = room.questionStartedAt ? Math.max(0, Date.now() - room.questionStartedAt) : 0;
      if (room.players[uid]) {
        room.players[uid].currentAnswer = optionId;
        room.players[uid].answerTimeMs = elapsed;
      }
      render();
      try {
        await fbReq(ns, `${roomId}/players/${uid}`, {
          method: 'PATCH',
          body: JSON.stringify({ currentAnswer: optionId, answerTimeMs: elapsed }),
        });
        evaluateIfNeeded();
      } catch {
        // ignore
      }
    }

    async function postChat(text) {
      const clean = String(text || '').trim().slice(0, 100);
      if (!clean || !roomId) return;
      const playerName = (nick || '').trim() || 'ゲスト';
      chatText = '';
      await fbReq(ns, `${roomId}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          senderId: uid,
          senderName: playerName,
          text: clean,
          type: 'text',
          createdAt: Date.now(),
        }),
      });
      await refreshFromServer();
    }

    // Countdown UI tick
    tickTimer = setInterval(() => {
      if (destroyed || !room || room.status !== 'playing') return;
      const idx = room.currentQuestionIndex;
      if (revealedIdx === idx) return;
      const limitSec = Number(room.settings.timeLimitSec ?? 15);
      const timerFill = containerEl.querySelector('#spb-timer-fill');
      const timerText = containerEl.querySelector('#spb-timer-text');
      if (limitSec > 0 && room.questionStartedAt) {
        const left = Math.max(0, limitSec - (Date.now() - room.questionStartedAt) / 1000);
        if (timerFill) {
          timerFill.style.width = `${(left / limitSec) * 100}%`;
          timerFill.classList.toggle('is-low', left <= 5);
        }
        if (timerText) timerText.textContent = `${left.toFixed(1)}s`;
      }
      evaluateIfNeeded();
    }, 150);

    function render() {
      if (destroyed) return;
      if (composing) {
        // 日本語変換中は描き直さない（変換が切れるため）
        pendingRender = true;
        return;
      }
      const activeEl = document.activeElement;
      const focusId =
        activeEl && containerEl.contains(activeEl) && activeEl.id ? activeEl.id : null;
      const selStart = focusId && 'selectionStart' in activeEl ? activeEl.selectionStart : null;
      const selEnd = focusId && 'selectionEnd' in activeEl ? activeEl.selectionEnd : null;
      let html = `<div class="spb-root">`;
      if (errorMsg) {
        html += `<div class="spb-error">${esc(errorMsg)}</div>`;
      }

      if (!roomId || !room) {
        // Lobby creation & join view
        html += `
          <div class="spb-grid-2">
            <div class="spb-card">
              <h3 class="spb-title">⚔️ ルームを作成（詳細設定）</h3>
              <p class="spb-sub">出題範囲・問題数・制限時間・ルールを細かく設定できます。</p>
              <div class="spb-form-grid">
                <div class="spb-field spb-field-full">
                  <label class="spb-label">プレイヤー名</label>
                  <input type="text" class="spb-input" id="spb-nick" value="${esc(nick)}" placeholder="ニックネーム" maxlength="20" />
                </div>
                <div class="spb-field spb-field-full">
                  <label class="spb-label">出題範囲</label>
                  <select class="spb-select" id="spb-scope">
                    ${scopes.map((s) => `<option value="${esc(s.id)}" ${formScope === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                  </select>
                </div>
                ${
                  customRangeCfg && formScope === 'custom'
                    ? `
                  <div class="spb-field">
                    <label class="spb-label">${esc(customRangeCfg.label || '範囲')} 開始</label>
                    <input type="number" class="spb-input" id="spb-range-start" min="${customRangeCfg.min}" max="${customRangeCfg.max}" value="${formRangeStart}" />
                  </div>
                  <div class="spb-field">
                    <label class="spb-label">${esc(customRangeCfg.label || '範囲')} 終了</label>
                    <input type="number" class="spb-input" id="spb-range-end" min="${customRangeCfg.min}" max="${customRangeCfg.max}" value="${formRangeEnd}" />
                  </div>
                `
                    : ''
                }
                ${
                  formats
                    ? `
                  <div class="spb-field spb-field-full">
                    <label class="spb-label">出題形式</label>
                    <select class="spb-select" id="spb-format">
                      ${formats.map((f) => `<option value="${esc(f.id)}" ${formFormat === f.id ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}
                    </select>
                  </div>
                `
                    : ''
                }
                <div class="spb-field">
                  <label class="spb-label">問題数</label>
                  <select class="spb-select" id="spb-count">
                    ${[5, 10, 15, 20].map((n) => `<option value="${n}" ${formCount === n ? 'selected' : ''}>${n}問</option>`).join('')}
                  </select>
                </div>
                <div class="spb-field">
                  <label class="spb-label">制限時間</label>
                  <select class="spb-select" id="spb-timelimit">
                    <option value="10" ${formTimeLimit === 10 ? 'selected' : ''}>10秒</option>
                    <option value="15" ${formTimeLimit === 15 ? 'selected' : ''}>15秒</option>
                    <option value="20" ${formTimeLimit === 20 ? 'selected' : ''}>20秒</option>
                    <option value="30" ${formTimeLimit === 30 ? 'selected' : ''}>30秒</option>
                    <option value="0" ${formTimeLimit === 0 ? 'selected' : ''}>無制限</option>
                  </select>
                </div>
                <div class="spb-field spb-field-full">
                  <label class="spb-label">対戦ルール</label>
                  <select class="spb-select" id="spb-rule">
                    ${Object.entries(RULE_LABELS).map(([k, v]) => `<option value="${k}" ${formRule === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}
                  </select>
                </div>
                <div class="spb-field spb-field-full">
                  <div class="spb-checks">
                    <label class="spb-check"><input type="checkbox" id="spb-speed" ${formSpeedBonus ? 'checked' : ''} /> 早押しボーナス</label>
                    <label class="spb-check"><input type="checkbox" id="spb-shuffle" ${formShuffleOptions ? 'checked' : ''} /> 選択肢をランダム</label>
                    <label class="spb-check"><input type="checkbox" id="spb-public" ${formPublic ? 'checked' : ''} /> 公開ルームにする</label>
                  </div>
                </div>
              </div>
              <div style="margin-top:16px;">
                <button type="button" class="spb-btn spb-btn-primary" style="width:100%;" id="spb-create-btn" ${busy ? 'disabled' : ''}>
                  ${busy ? '作成中...' : 'ルームを作成する'}
                </button>
              </div>
            </div>

            <div class="spb-card" style="display:flex;flex-direction:column;gap:16px;">
              <div>
                <h3 class="spb-title">🔑 ルームに参加</h3>
                <p class="spb-sub">4桁のルームコードを入力するか、公開ルームから参加できます。</p>
                <div style="display:flex;gap:8px;">
                  <input type="text" class="spb-input" id="spb-join-code" value="${esc(joinCode)}" placeholder="例: AB12" maxlength="4" style="text-transform:uppercase;letter-spacing:0.1em;font-weight:800;" />
                  <button type="button" class="spb-btn spb-btn-primary" id="spb-join-btn" style="white-space:nowrap;" ${busy ? 'disabled' : ''}>入室</button>
                </div>
              </div>
              <div style="flex:1;">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                  <span class="spb-label">公開中のルーム (${pubRooms.length})</span>
                  <button type="button" class="spb-btn spb-btn-ghost" id="spb-refresh-pub" style="padding:4px 10px;font-size:11.5px;">↻ 更新</button>
                </div>
                <div class="spb-pub-list">
                  ${
                    pubRooms.length === 0
                      ? `<div style="font-size:12.5px;color:#64748B;padding:12px;text-align:center;background:#F8FAFC;border-radius:10px;">現在待機中の公開ルームはありません</div>`
                      : pubRooms
                          .map(
                            (r) => `
                        <div class="spb-pub-row">
                          <div class="spb-pub-info">
                            <div class="spb-pub-name">${esc(r.hostName)} のルーム (${esc(r.code)})</div>
                            <div class="spb-pub-meta">${esc(r.scopeLabel)} ・ ${r.count}問 ・ ${r.timeLimitSec === 0 ? '無制限' : `${r.timeLimitSec}秒`} ・ ${r.members}人</div>
                          </div>
                          <button type="button" class="spb-btn spb-btn-primary" data-spb-join="${esc(r.code)}" style="padding:6px 12px;font-size:12px;">参加</button>
                        </div>
                      `,
                          )
                          .join('')
                  }
                </div>
              </div>
            </div>
          </div>
        `;
      } else if (room.status === 'waiting') {
        const isHost = room.hostId === uid;
        const players = Object.entries(room.players);
        const baseScopeLabel = scopes.find((s) => s.id === room.settings.scopeId)?.label || '全範囲';
        const scopeLabel =
          room.settings.scopeId === 'custom'
            ? `No.${room.settings.rangeStart ?? 1}〜${room.settings.rangeEnd ?? 100}`
            : baseScopeLabel;
        const fmtLabel = formats?.find((f) => f.id === room.settings.formatId)?.label;
        const msgList = Object.entries(room.messages || {})
          .map(([id, m]) => ({ id, ...m }))
          .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

        html += `
          <div class="spb-room-bar">
            <div class="spb-code-badge">ルームID: ${esc(room.roomId)}</div>
            <button type="button" class="spb-btn spb-btn-danger" id="spb-leave-btn" style="padding:7px 13px;font-size:12.5px;">退出する</button>
          </div>

          <div class="spb-grid-2">
            <div class="spb-card">
              <h3 class="spb-title">👥 参加者 (${players.length}人)</h3>
              <p class="spb-sub">
                ${esc(scopeLabel)}${fmtLabel ? ` ／ ${esc(fmtLabel)}` : ''} ／ ${room.settings.questionCount}問 ／
                ${room.settings.timeLimitSec === 0 ? '無制限' : `${room.settings.timeLimitSec}秒`} ／
                ${esc(RULE_LABELS[room.settings.rule] || '通常')} ／
                早押し:${room.settings.speedBonus !== false ? 'ON' : 'OFF'}
              </p>
              <div class="spb-player-list" style="margin-bottom:16px;">
                ${players
                  .map(
                    ([pid, p]) => `
                  <div class="spb-player-row ${pid === uid ? 'is-me' : ''}">
                    <span style="font-weight:700;font-size:14px;">${esc(p.name)}${pid === room.hostId ? ' 👑' : ''}${pid === uid ? ' (あなた)' : ''}</span>
                    <span class="spb-pill spb-pill-ok">準備完了</span>
                  </div>
                `,
                  )
                  .join('')}
              </div>
              ${
                isHost
                  ? `<button type="button" class="spb-btn spb-btn-primary" style="width:100%;" id="spb-start-btn" ${busy ? 'disabled' : ''}>${busy ? '準備中...' : '対戦を開始する'}</button>`
                  : `<div style="text-align:center;font-size:13px;color:#64748B;padding:10px;background:#F8FAFC;border-radius:10px;">ホストが開始するまでお待ちください...</div>`
              }
            </div>

            <div class="spb-card">
              <h3 class="spb-title">💬 ロビーチャット</h3>
              <div class="spb-chat-box" id="spb-chat-box">
                ${
                  msgList.length === 0
                    ? `<div class="spb-chat-sys">メッセージはまだありません</div>`
                    : msgList
                        .map((m) =>
                          m.type === 'system'
                            ? `<div class="spb-chat-sys">${esc(m.text)}</div>`
                            : `<div class="spb-chat-msg ${m.senderId === uid ? 'is-mine' : ''}"><strong>${esc(m.senderName)}:</strong> ${esc(m.text)}</div>`,
                        )
                        .join('')
                }
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
                ${QUICK_PHRASES.map((p) => `<button type="button" class="spb-btn spb-btn-ghost" data-spb-quick="${esc(p)}" style="padding:4px 9px;font-size:11px;">${esc(p)}</button>`).join('')}
              </div>
              <form id="spb-chat-form" style="display:flex;gap:8px;">
                <input type="text" class="spb-input" id="spb-chat-input" value="${esc(chatText)}" placeholder="メッセージ（100文字まで）" maxlength="100" />
                <button type="submit" class="spb-btn spb-btn-primary" style="white-space:nowrap;">送信</button>
              </form>
            </div>
          </div>
        `;
      } else if (room.status === 'playing') {
        onQuestionChanged();
        const idx = room.currentQuestionIndex;
        const q = room.questions[idx];
        const isHost = room.hostId === uid;
        const isRevealed = revealedIdx === idx;
        const limitSec = Number(room.settings.timeLimitSec ?? 15);
        const left =
          limitSec === 0
            ? Infinity
            : room.questionStartedAt
              ? Math.max(0, limitSec - (Date.now() - room.questionStartedAt) / 1000)
              : limitSec;
        const players = Object.entries(room.players).sort((a, b) => b[1].score - a[1].score);
        const myRes = resultsHistory[idx];

        html += `
          <div class="spb-room-bar">
            <span style="font-weight:800;font-size:15px;">第 ${idx + 1} / ${room.questions.length} 問</span>
            <button type="button" class="spb-btn spb-btn-ghost" id="spb-leave-btn" style="padding:6px 12px;font-size:12px;">退出</button>
          </div>

          <div class="spb-card" style="margin-bottom:14px;">
            <div class="spb-timer-row">
              <div class="spb-timer-track">
                <div class="spb-timer-fill ${left <= 5 ? 'is-low' : ''}" id="spb-timer-fill" style="width:${limitSec === 0 ? 100 : (left / limitSec) * 100}%;"></div>
              </div>
              <span class="spb-timer-text" id="spb-timer-text">${limitSec === 0 ? '∞' : `${left.toFixed(1)}s`}</span>
            </div>

            ${
              q
                ? `
              <div class="spb-q-prompt spb-math-target">${esc(q.prompt)}</div>
              <div class="spb-options">
                ${displayOptions
                  .map((opt, i) => {
                    const picked = (room.players[uid]?.currentAnswer || mySelected) === opt.id;
                    let cls = 'spb-opt';
                    if (isRevealed) {
                      if (opt.id === q.correctId) cls += ' is-correct';
                      else if (picked) cls += ' is-wrong';
                    } else if (picked) {
                      cls += ' is-selected';
                    }
                    return `
                      <button type="button" class="${cls}" data-spb-opt="${esc(opt.id)}" ${isRevealed || !room.players[uid]?.isAlive ? 'disabled' : ''}>
                        <span class="spb-opt-idx">${i + 1}</span>
                        <span class="spb-math-target">${esc(opt.text)}</span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            `
                : `<p>問題を読み込み中...</p>`
            }

            ${
              isRevealed && q
                ? `
              <div class="spb-explain-box spb-math-target">
                <div style="font-weight:800;margin-bottom:4px;color:${myRes?.correct ? '#047857' : '#BE123C'};">
                  ${room.players[uid]?.isAlive ? (myRes?.correct ? `正解！ (+${myRes.points}pt)` : '不正解...') : '観戦中'}
                </div>
                ${q.explanation ? `<div>${esc(q.explanation)}</div>` : ''}
              </div>
              <div style="margin-top:14px;">
                ${
                  isHost
                    ? `<button type="button" class="spb-btn spb-btn-primary" style="width:100%;" id="spb-next-btn">${idx >= room.questions.length - 1 ? '結果を見る' : '次の問題へ →'}</button>`
                    : `<div style="text-align:center;font-size:13px;color:#64748B;">ホストが次の問題へ進むのを待っています...</div>`
                }
              </div>
            `
                : ''
            }
          </div>

          <div class="spb-card">
            <h3 class="spb-title" style="font-size:14px;margin-bottom:10px;">📊 スコアボード</h3>
            <div class="spb-player-list">
              ${players
                .map(
                  ([pid, p]) => `
                <div class="spb-player-row ${pid === uid ? 'is-me' : ''} ${!p.isAlive ? 'is-dead' : ''}">
                  <div>
                    <span style="font-weight:700;font-size:13.5px;">${esc(p.name)}</span>
                    <span style="font-size:11.5px;color:#64748B;margin-left:6px;">
                      ${!p.isAlive ? '脱落' : p.currentAnswer ? '解答済み' : '思考中'}
                    </span>
                  </div>
                  <span style="font-weight:800;font-size:14px;">${p.score} pt</span>
                </div>
              `,
                )
                .join('')}
            </div>
          </div>
        `;
      } else if (room.status === 'finished') {
        const isHost = room.hostId === uid;
        const players = Object.entries(room.players).sort((a, b) => b[1].score - a[1].score);
        html += `
          <div class="spb-card" style="margin-bottom:16px;">
            <h3 class="spb-title">🏆 対戦結果</h3>
            <div class="spb-player-list" style="margin:14px 0;">
              ${players
                .map(
                  ([pid, p], rank) => `
                <div class="spb-player-row ${pid === uid ? 'is-me' : ''}">
                  <span style="font-weight:800;font-size:15px;">${rank + 1}位 ${esc(p.name)}${pid === uid ? ' (あなた)' : ''}</span>
                  <span style="font-weight:800;font-size:16px;color:var(--portal-accent-dark, #1D4ED8);">${p.score} pt</span>
                </div>
              `,
                )
                .join('')}
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              ${isHost ? `<button type="button" class="spb-btn spb-btn-primary" id="spb-back-lobby-btn" style="flex:1;">ロビーに戻って再戦</button>` : ''}
              <button type="button" class="spb-btn spb-btn-ghost" id="spb-leave-btn" style="flex:1;">ロビーを出る</button>
            </div>
          </div>
        `;
      }

      html += `</div>`;
      containerEl.innerHTML = html;
      applyMath(containerEl);

      // Bind events
      containerEl.querySelector('#spb-nick')?.addEventListener('input', (e) => {
        nick = e.target.value;
      });
      containerEl.querySelector('#spb-scope')?.addEventListener('change', (e) => {
        formScope = e.target.value;
        render();
      });
      containerEl.querySelector('#spb-range-start')?.addEventListener('input', (e) => {
        formRangeStart = e.target.value;
      });
      containerEl.querySelector('#spb-range-end')?.addEventListener('input', (e) => {
        formRangeEnd = e.target.value;
      });
      containerEl.querySelector('#spb-format')?.addEventListener('change', (e) => {
        formFormat = e.target.value;
      });
      containerEl.querySelectorAll('[data-spb-quick]').forEach((btn) => {
        btn.addEventListener('click', () => postChat(btn.getAttribute('data-spb-quick')));
      });
      containerEl.querySelector('#spb-count')?.addEventListener('change', (e) => {
        formCount = Number(e.target.value);
      });
      containerEl.querySelector('#spb-timelimit')?.addEventListener('change', (e) => {
        formTimeLimit = Number(e.target.value);
      });
      containerEl.querySelector('#spb-rule')?.addEventListener('change', (e) => {
        formRule = e.target.value;
      });
      containerEl.querySelector('#spb-speed')?.addEventListener('change', (e) => {
        formSpeedBonus = e.target.checked;
      });
      containerEl.querySelector('#spb-shuffle')?.addEventListener('change', (e) => {
        formShuffleOptions = e.target.checked;
      });
      containerEl.querySelector('#spb-public')?.addEventListener('change', (e) => {
        formPublic = e.target.checked;
      });
      containerEl.querySelector('#spb-create-btn')?.addEventListener('click', createRoom);
      containerEl.querySelector('#spb-join-code')?.addEventListener('input', (e) => {
        joinCode = e.target.value.toUpperCase();
      });
      containerEl.querySelector('#spb-join-btn')?.addEventListener('click', () => joinRoom(joinCode));
      containerEl.querySelector('#spb-refresh-pub')?.addEventListener('click', refreshFromServer);
      containerEl.querySelectorAll('[data-spb-join]').forEach((btn) => {
        btn.addEventListener('click', () => joinRoom(btn.getAttribute('data-spb-join')));
      });
      containerEl.querySelector('#spb-leave-btn')?.addEventListener('click', leaveRoom);
      containerEl.querySelector('#spb-start-btn')?.addEventListener('click', startGame);
      containerEl.querySelector('#spb-next-btn')?.addEventListener('click', advanceQuestion);
      containerEl.querySelector('#spb-back-lobby-btn')?.addEventListener('click', backToLobby);

      containerEl.querySelectorAll('[data-spb-opt]').forEach((btn) => {
        btn.addEventListener('click', () => submitChoice(btn.getAttribute('data-spb-opt')));
      });

      const chatInput = containerEl.querySelector('#spb-chat-input');
      if (chatInput) {
        chatInput.addEventListener('input', (e) => {
          chatText = e.target.value;
        });
      }
      containerEl.querySelector('#spb-chat-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        postChat(chatText);
      });
      const chatBox = containerEl.querySelector('#spb-chat-box');
      if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;

      // ポーリング描き直し後も入力中のフォーカスとカーソル位置を戻す
      if (focusId) {
        const el = containerEl.querySelector('#' + focusId);
        if (el && document.activeElement !== el) {
          el.focus({ preventScroll: true });
          if (selStart !== null && 'setSelectionRange' in el) {
            try {
              el.setSelectionRange(selStart, selEnd);
            } catch {
              // number input などは選択範囲を持てない
            }
          }
        }
      }
    }

    containerEl.addEventListener('compositionstart', () => {
      composing = true;
    });
    containerEl.addEventListener('compositionend', () => {
      composing = false;
      if (pendingRender) {
        pendingRender = false;
        render();
      }
    });

    render();
    refreshFromServer();
    startPolling();

    return () => {
      destroyed = true;
      stopTimers();
    };
  }

  global.StudyPortalBattle = { mount };
})(window);
