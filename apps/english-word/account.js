/* Study Portal Bridge for LEAP English Vocabulary */
(function () {
  const T = window.StudyPortalTracker;
  if (!T) return;

  // Record every LEAP answer into the unified portal tracker
  window.addEventListener('leap:answer', (event) => {
    const detail = event?.detail || {};
    T.record('english-word', { count: 1, correct: !!detail.correct });
  });

  function syncLeapAccountUI() {
    const acc = T.loadAccount();
    const avatar = document.getElementById('account-avatar');
    const label = document.getElementById('account-label');
    if (avatar) avatar.innerHTML = acc ? T.animalSvg(acc.animal, 20) : '?';
    if (label) label.textContent = acc?.username || '同期';

    const card = document.getElementById('account-status-card');
    if (card) {
      card.innerHTML = acc
        ? `<div class="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-center justify-between gap-3"><div><p class="text-sm font-semibold text-zinc-900">${acc.username} さん</p><p class="text-xs text-zinc-500">Study Portal 全体で学習記録を同期中</p></div><button type="button" id="leap-portal-account-manage" class="text-xs font-semibold text-blue-700 px-3 py-2 rounded-lg border border-blue-200 bg-white">同期設定</button></div>`
        : `<div class="rounded-xl border border-zinc-200 bg-white p-4 flex items-center justify-between gap-3"><div class="text-xs text-zinc-600">ゲスト利用中です。アカウント同期で全8教科の記録を保存できます。</div><button type="button" id="leap-portal-account-manage" class="text-xs font-semibold text-white bg-blue-600 px-3 py-2 rounded-lg shrink-0">同期する</button></div>`;
      document.getElementById('leap-portal-account-manage')?.addEventListener('click', () => {
        T.openAccountModal();
      });
    }

    const join = document.getElementById('ranking-join-card');
    if (join) join.classList.toggle('hidden', !!acc);
  }

  function wireButtons() {
    // Wire LEAP's own account & ranking triggers to the unified Study Portal modals
    ['account-trigger', 'nav-account', 'open-account-btn', 'ranking-join-btn'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          T.openAccountModal();
        });
      }
    });

    ['nav-ranking', 'open-ranking-btn', 'tab-ranking'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          T.openRankingModal('english-word');
        });
      }
    });

    syncLeapAccountUI();
  }

  let battleMounted = false;
  let cachedVocab = null;

  async function ensureVocab() {
    if (cachedVocab) return cachedVocab;
    const res = await fetch('./vocab.json');
    const data = await res.json();
    cachedVocab = Array.isArray(data) ? data : [];
    return cachedVocab;
  }

  async function mountLeapBattle() {
    if (battleMounted) return;
    const root = document.getElementById('leap-online-battle-root');
    if (!root || !window.StudyPortalBattle) return;
    battleMounted = true;

    const scopes = [
      { id: 'all', label: '全範囲（No.1〜2300）' },
      { id: 'custom', label: '自由指定（開始No.〜終了No.）' },
      { id: '1-400', label: 'Part 1（No.1〜400）' },
      { id: '401-800', label: 'Part 2（No.401〜800）' },
      { id: '801-1200', label: 'Part 3（No.801〜1200）' },
      { id: '1201-1600', label: 'Part 4（No.1201〜1600）' },
      { id: '1601-2300', label: 'Part 5（No.1601〜2300）' },
    ];
    for (let s = 1; s <= 2201; s += 100) {
      const e = Math.min(2300, s + 99);
      scopes.push({ id: `${s}-${e}`, label: `No.${s}〜${e}（100語）` });
    }

    window.StudyPortalBattle.mount(root, {
      subjectId: 'english-word',
      scopes,
      customRange: { min: 1, max: 2300, label: '単語番号' },
      formats: [
        { id: 'en2ja', label: '英語 → 日本語（4択）' },
        { id: 'ja2en', label: '日本語 → 英語（4択）' },
        { id: 'mixed', label: 'ミックス（英→日 / 日→英）' },
      ],
      getQuestions: async (scopeId, count, settings) => {
        const list = await ensureVocab();
        let pool = list;
        if (scopeId === 'custom') {
          const rawS = Number(settings?.rangeStart) || 1;
          const rawE = Number(settings?.rangeEnd) || 2300;
          const start = Math.max(1, Math.min(rawS, rawE));
          const end = Math.min(2300, Math.max(rawS, rawE));
          const filtered = list.filter((w) => w.id >= start && w.id <= end);
          if (filtered.length >= 4) pool = filtered;
        } else if (scopeId && scopeId !== 'all' && scopeId.includes('-')) {
          const [start, end] = scopeId.split('-').map(Number);
          const filtered = list.filter((w) => w.id >= start && w.id <= end);
          if (filtered.length >= 4) pool = filtered;
        }
        const fmt = settings?.formatId || 'en2ja';
        const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, count);
        return shuffled.map((item) => {
          const correctJa = item.meanings?.[0]?.text || '（意味なし）';
          const askJa2En = fmt === 'ja2en' || (fmt === 'mixed' && Math.random() < 0.5);
          const distractors = [];
          const used = new Set([askJa2En ? item.word : correctJa]);
          for (let i = 0; i < 80 && distractors.length < 3; i++) {
            const pick = list[Math.floor(Math.random() * list.length)];
            const val = askJa2En ? pick?.word : pick?.meanings?.[0]?.text;
            if (val && !used.has(val)) {
              used.add(val);
              distractors.push({ id: `w_${pick.id}`, text: val });
            }
          }
          const options = [
            { id: `c_${item.id}`, text: askJa2En ? item.word : correctJa },
            ...distractors,
          ];
          return {
            id: `leap_${item.id}`,
            prompt: askJa2En
              ? `No.${item.id} 「${correctJa}」を表す英単語はどれ？`
              : `No.${item.id} 「${item.word}」の意味はどれ？`,
            options,
            correctId: `c_${item.id}`,
            explanation: `${item.word}: ${item.meanings?.map((m) => `[${m.pos}] ${m.text}`).join(' ／ ') || correctJa}`,
          };
        });
      },
    });
  }

  window.addEventListener('leap:open-battle', mountLeapBattle);
  window.addEventListener('studyportal:account', syncLeapAccountUI);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireButtons, { once: true });
  } else {
    wireButtons();
  }
})();
