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

  window.addEventListener('studyportal:account', syncLeapAccountUI);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireButtons, { once: true });
  } else {
    wireButtons();
  }
})();
