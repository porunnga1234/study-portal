/* Study Portal - Unified Learning Tracker, Cloud Account Sync, Ranking & Shared Header */
(function (global) {
  'use strict';

  const STATS_KEY = 'study_portal_stats_v1';
  const ACCOUNT_KEY = 'study_portal_account_v1';
  const CHECKLIST_KEY = 'exam-checklist-2026-2b-v1';
  const DEFAULT_FIREBASE_DB_URL =
    'https://chirimaster-8170e-default-rtdb.asia-southeast1.firebasedatabase.app';
  const FIREBASE_NAMESPACE = 'rooms/_study_portal_v1';
  const CUSTOM_DB_KEY = 'study_portal_custom_db_v1';
  const READ_NOTIFS_KEY = 'study_portal_read_notifs_v1';
  const CHAT_NICK_KEY = 'study_portal_chat_nick_v1';
  const PRESENCE_TAB_KEY = 'study_portal_tab_id_v1';
  const VISITOR_ID_KEY = 'study_portal_visitor_id_v1';
  const SESSION_VISIT_KEY = 'study_portal_visit_counted_v1';
  const ADMIN_SESSION_KEY = 'study_portal_admin_ok_v1';
  const DEFAULT_ADMIN_HASH =
    'c1a2a99265c394dbc0f602bc1bbb4980e0e781d3c38463730b20eb0d7da6f2cc';

  const PORTAL_UPDATES = [
    {
      id: '2026-12-17-battle-avatar-abort-invite',
      date: '2026-12-17',
      tag: 'new',
      tagLabel: '新機能',
      title: '対戦アイコン設定・中断ボタン・招待リンクを追加',
      description:
        'オンライン対戦で、絵文字・文字・画像と背景色を選べる対戦アイコンを設定できるようになりました。対戦中の中断ボタンでルームのロビーに戻れるようになり、招待リンク（?room=コード）を開くとそのルームへ自動参加できます。スマホでアプリを切り替えてもルームが消えにくくなり、英単語（LEAP）で中断後にロビーへ戻れない不具合と、アイコン文字入力を全て消すと元に戻ってしまう不具合も直しました。',
    },
    {
      id: '2026-12-17-design-refresh',
      date: '2026-12-17',
      tag: 'new',
      tagLabel: '新機能',
      title: 'ポータルのデザインを刷新＆Cmd+Kクイックジャンプを追加',
      description:
        'Study Portalのホームを新しいデザイン（Hero Bento・ダーク／ライト切替・教科スイッチャー）に刷新し、全教科のトップバーの重なりを解消しました。Cmd+K（Ctrl+K）で教科・機能へすぐ移動できるクイックジャンプも使えます。あわせて、クイックジャンプで日本語変換の確定Enterで誤って移動しないようにし、チャット名を空欄にできるように、スマホでも連続日数が見えるようにしました。',
    },
    {
      id: '2026-12-16-input-clear-fix',
      date: '2026-12-16',
      tag: 'update',
      tagLabel: '更新',
      title: '入力欄を全て消すと元に戻ってしまう不具合を全教科で修正',
      description:
        '範囲選択（英単語のクイズ／フラッシュカード／オンライン対戦、数学・古典などの共通対戦ロビー）で数字を全て消すと「1」や「2300」が勝手に戻ってしまう問題、保健の対戦ニックネームやポータルのチャット名を空にできない問題などを直しました。入力中は空欄のままにでき、確定したときに範囲が整えられます。アカウント画面や管理画面でも、タブ切替などで入力途中の内容が消えなくなりました。',
    },
    {
      id: '2026-12-16-leap-battle-fix',
      date: '2026-12-16',
      tag: 'update',
      tagLabel: '更新',
      title: 'LEAPオンライン対戦の不具合を修正',
      description:
        '英単語「LEAP Vocab Arena」のオンライン対戦で、別端末同士だと参加できないことがある問題と、対戦終了後に結果画面が消えてしまう問題を直しました。判定が出るまで選択を変更できるようになり、次の問題へはホストの「次へ」ボタンで進みます。オンライン対戦の解答は学習記録・ランキングにも反映されます。',
    },
    {
      id: '2026-12-16-leap-vocab-arena-and-site-gate',
      date: '2026-12-16',
      tag: 'new',
      tagLabel: '新機能',
      title: '英単語を「LEAP Vocab Arena」へ刷新＆サイト全体の初回認証・ログイン統合',
      description:
        '英単語アプリをLEAP全2,300語・語源マップ・カスタムフラッシュカード・オンライン対戦対応の「LEAP Vocab Arena」に刷新しました。また、初回起動時の秘密の質問認証と強制ログインをサイト全体で共通化し、一度認証・ログインすれば全教科をそのまま利用できます。',
    },
    {
      id: '2026-12-07-battle-input-fix',
      date: '2026-12-07',
      tag: 'update',
      tagLabel: '更新',
      title: 'オンライン対戦の入力まわりを改善',
      description:
        'オンライン対戦のロビー・待機画面で、ニックネームやチャットの入力中にフォーカスや日本語変換が切れないようにしました。プレイヤー名の初期値にはポータルのチャットニックネームも使われます。',
    },
    {
      id: '2026-12-07-vocab-range-battle-settings',
      date: '2026-12-07',
      tag: 'update',
      tagLabel: '更新',
      title: '英単語の出題範囲と対戦設定を拡張',
      description:
        '英単語で出題範囲を細かく（自由範囲・出題形式）設定できるようになりました。英文法と保健の対戦設定も拡張しています。',
    },
    {
      id: '2026-12-07-all-battle',
      date: '2026-12-07',
      tag: 'new',
      tagLabel: '新機能',
      title: '全8教科オンライン対戦対応（英単語・数学・古典にも追加）',
      description:
        '英単語・数学（KaTeX数式対応）・古典にもオンライン対戦を追加し、全8教科で対戦できるようになりました。出題範囲・問題数・制限時間（無制限含む）・ルール・早押しボーナス・選択肢シャッフルを詳細に設定できます。',
    },
    {
      id: '2026-12-07-geography-answer-change',
      date: '2026-12-07',
      tag: 'update',
      tagLabel: '更新',
      title: '地理対戦で選択肢を変更できるように',
      description:
        '地理のCPU対戦では選択肢を選んだあと「解答を確定」を押すまで何度でも変更できます。オンライン対戦でも正誤判定が出るまで（全員解答後3秒間）選択を変更できます。',
    },
    {
      id: '2026-12-07-geography-battle-settings',
      date: '2026-12-07',
      tag: 'update',
      tagLabel: '更新',
      title: '地理対戦の設定を詳細化',
      description:
        '地理のオンライン対戦でも問題数（5〜20問）・制限時間（5秒〜60秒／無制限）・早押しボーナス・並び替え問題の有無を設定できるようになりました。CPU対戦の制限時間にも5秒・60秒・無制限を追加しています。',
    },
    {
      id: '2026-12-07-geography-battle-fix',
      date: '2026-12-07',
      tag: 'update',
      tagLabel: '更新',
      title: '地理対戦の自動進行を修正＆ニックネーム反映',
      description:
        '地理のオンライン対戦で解説表示後に自動で次の問題へ進んでしまう問題を修正し、ホストが「次へ」を押すまで進まないようにしました。また、ポータルのアカウント名・ニックネームが地理アプリのプレイヤー名に反映されるようにしました。',
    },
    {
      id: '2026-12-07-chemistry-home-default',
      date: '2026-12-07',
      tag: 'update',
      tagLabel: '更新',
      title: '化学「ChemLab Arena」の初期表示をホームに変更',
      description:
        '化学アプリを開いたときに、対戦画面ではなくホーム画面が最初に表示されるようにしました。',
    },
    {
      id: '2026-12-06-chemistry-memorize-fix',
      date: '2026-12-06',
      tag: 'update',
      tagLabel: '更新',
      title: '化学「ChemLab Arena」の暗記シート表示を修正',
      description:
        'まとめ表と電気分解フローチャートの表示を修正し、フローチャートをたどって確認できるようにしました。',
    },
    {
      id: '2026-12-06-all-subjects-audit',
      date: '2026-12-06',
      tag: 'update',
      tagLabel: '更新',
      title: '全教科の問題・答えを点検し、誤りを修正',
      description:
        '全8教科の問題と答え・解説を点検しました。化学の鉛蓄電池問題の正解、地理の二重正解になっていた問題、保健・公共の事実誤り、数学の生成問題と解説、英単語の意味・品詞の誤り、英文法で別の選択肢も正解になっていた問題などを修正しています。',
    },
    {
      id: '2026-12-06-chemistry-answer-balance',
      date: '2026-12-06',
      tag: 'update',
      tagLabel: '更新',
      title: '化学「ChemLab Arena」の正解位置の偏りを修正',
      description:
        '4択24問で正解がほぼ1番目（A）に偏っていたため、問題文・選択肢・解説はそのままに、正解位置をA〜D各6問に均しました。',
    },
    {
      id: '2026-12-06-chemistry-rtdb',
      date: '2026-12-06',
      tag: 'update',
      tagLabel: '更新',
      title: '化学「ChemLab Arena」のオンライン対戦を有効化',
      description:
        '化学アプリが地理・英文法と共通の Realtime Database に接続するようになり、6桁ルームコードでのオンライン対戦とロビーチャットが実際に使えるようになりました。',
    },
    {
      id: '2026-12-06-chemistry-added',
      date: '2026-12-06',
      tag: 'new',
      tagLabel: '新機能',
      title: '化学「ChemLab Arena」を追加（8教科対応）',
      description:
        '高校化学（電池・電気分解・反応速度）をラボ手帳UIで学べる「ChemLab Arena」を追加しました。赤シート暗記・全選択肢解説・オンライン対戦（6桁ルーム参加・ホストルール設定・ロビーチャット・待機中ミニ学習パネル・間違えた問題だけの振り返り＆問題カード共有）に対応し、演習・対戦の記録が全体の学習記録とランキングに連携されます。',
    },
    {
      id: '2026-12-06-geography-agri-energy-charts',
      date: '2026-12-06',
      tag: 'new',
      tagLabel: '新機能',
      title: '地理に農林水産業・エネルギー資源の演習28問を追加＆グラフ表示に対応',
      description:
        '地理クイズバトルに「25. 農林水産業・演習I〜III」と「28. エネルギー資源・演習」の4単元・28問（全問解説付き）を追加しました。図表・地図を使う問題は、小麦カレンダー・散布図・棒グラフ・折れ線グラフ・積み上げグラフ・表・流れ図を問題文の下に描画して読み取れるようにしています。ソロ演習・CPU対戦・オンライン対戦のいずれでも表示されます。',
    },
    {
      id: '2026-12-05-classics-added',
      date: '2026-12-05',
      tag: 'new',
      tagLabel: '新機能',
      title: '古典「古典の栞」を追加（7教科対応）',
      description:
        '高校古文・漢文（老子『大道廃れて仁義有り』『小国寡民』、荘子『曳尾於塗中』、源氏物語『光源氏の誕生』『小柴垣のもと』）を段落対照精読・訓読/書き下し切替・赤シート・要点一覧・確認演習で学べる「古典の栞」を追加しました。確認演習の解答はダッシュボードとランキングに反映されます。',
    },
    {
      id: '2026-12-05-grammar-scramble-battle',
      date: '2026-12-05',
      tag: 'new',
      tagLabel: '新機能',
      title: '英文法に「スクランブル」70問＆対戦モードを追加',
      description:
        '「Vision Quest Ace」を「英文法・語法マスター」に改名し、スクランブル英文法・語法 修行プリント②の全70問（全問解説付き）を追加しました。Vision Questと切り替えて学習でき、CPU対戦バトルとオンライン対戦（ルームID共有・公開ルーム・チャット）も新登場。対戦の解答もランキングに反映されます。',
    },
    {
      id: '2026-12-04-chat-notif',
      date: '2026-12-04',
      tag: 'new',
      tagLabel: '新機能',
      title: 'ホーム画面チャット＆お知らせ通知を追加',
      description:
        'ホーム画面でリアルタイムに学習報告・質問ができる「学習チャット」と、右上の🔔お知らせ通知ボタンを追加しました。',
    },
    {
      id: '2026-12-04-theme-sync',
      date: '2026-12-04',
      tag: 'design',
      tagLabel: 'デザイン・修正',
      title: '全6教科の見た目統一＆公共オンライン対戦修正',
      description:
        'Vision Quest の初期ライトモード化・全教科の背景とカードデザインの統一・公共 Realtime Database 接続の修正を行いました。',
    },
    {
      id: '2026-12-04-portal-launch',
      date: '2026-12-04',
      tag: 'new',
      tagLabel: 'リリース',
      title: 'Study Portal（6教科＋チェックリスト統合）公開',
      description:
        '英単語・英文法・数学・公共・地理・保健・試験チェックリストを1つのポータルに統合し、全体アカウント同期と総合／教科別ランキングに対応しました。',
    },
  ];

  const SUBJECTS = [
    {
      id: 'english-word',
      name: '英単語',
      appName: 'LEAP Vocab Arena',
      shortName: '英単語',
      description: 'LEAP全2,300語・語源マップ・フラッシュカード・オンライン対戦で完全攻略',
      color: '#0D9488',
      soft: '#F0FDFA',
      path: './english-word/',
      icon: 'english-word.svg',
    },
    {
      id: 'english-grammar',
      name: '英文法',
      appName: '英文法・語法マスター',
      shortName: '英文法',
      description: 'Vision Quest×スクランブル修行プリントを演習・対戦・暗記帳で定着',
      color: '#0284C7',
      soft: '#F0F9FF',
      path: './english-grammar/',
      icon: 'english-grammar.svg',
    },
    {
      id: 'math',
      name: '数学',
      appName: '青チャート数学マスター',
      shortName: '数学',
      description: '数II・B・C のアプローチ特化＆実践記述・模試演習',
      color: '#EA580C',
      soft: '#FFF7ED',
      path: './math/',
      icon: 'math.svg',
    },
    {
      id: 'classics',
      name: '古典',
      appName: '古典の栞',
      shortName: '古典',
      description: '老子・荘子・源氏物語を段落対照精読・赤シート・確認演習で習得',
      color: '#B83B2A',
      soft: '#FDF4F2',
      path: './classics/',
      icon: 'classics.svg',
    },
    {
      id: 'civics',
      name: '公共',
      appName: '公共クイズバトル',
      shortName: '公共',
      description: '政治・経済・倫理の重要語句をソロ演習＆オンライン対戦で習得',
      color: '#7C3AED',
      soft: '#F5F3FF',
      path: './civics/',
      icon: 'civics.svg',
    },
    {
      id: 'geography',
      name: '地理',
      appName: '地理クイズバトル',
      shortName: '地理',
      description: '4択・並び替え・穴埋め・赤シート・対戦で地理を完全攻略',
      color: '#059669',
      soft: '#ECFDF5',
      path: './geography/',
      icon: 'geography.svg',
    },
    {
      id: 'health',
      name: '保健',
      appName: '保健クイズ',
      shortName: '保健',
      description: '保健の重要単元をクイズ・暗記カード・バトルで総仕上げ',
      color: '#E11D48',
      soft: '#FFF1F2',
      path: './health/',
      icon: 'health.svg',
    },
    {
      id: 'chemistry',
      name: '化学',
      appName: 'ChemLab Arena',
      shortName: '化学',
      description: '電池・電気分解・反応速度を赤シート暗記・演習・オンライン対戦で攻略',
      color: '#0891B2',
      soft: '#ECFEFF',
      path: './chemistry/',
      icon: 'chemistry.svg',
    },
  ];

  const CHECKLIST_META = {
    id: 'checklist',
    name: '試験チェックリスト',
    appName: '定期考査チェックリスト',
    shortName: 'チェックリスト',
    description: 'テスト範囲・提出物・試験時間割・持ち物を一覧管理',
    color: '#0D9488',
    soft: '#F0FDFA',
    path: './checklist/',
    icon: 'checklist.svg',
  };

  const ANIMALS = [
    {
      id: 'cat',
      name: 'ねこ',
      color: '#d99b75',
      face: '<path d="M6 10 4 4l6 3m4 0 6-3-2 6"/><path d="M5 13c0-4 3-6 7-6s7 2 7 6-3 7-7 7-7-3-7-7Z"/><path d="M10 13h.01M14 13h.01m-2 1 1 1h-2l1-1Zm-3 3c1.5 1 3.5 1 5 0"/>',
    },
    {
      id: 'rabbit',
      name: 'うさぎ',
      color: '#c78d98',
      face: '<path d="M8 9C5 4 6 2 8 2s4 3 4 7m4 0c0-6 2-8 4-7s0 5-1 8"/><path d="M5 14c0-4 3-7 7-7s7 3 7 7-3 7-7 7-7-3-7-7Z"/><path d="M10 13h.01M14 13h.01m-2 1 1 1h-2l1-1Zm-3 3c1.5 1 3.5 1 5 0"/>',
    },
    {
      id: 'bear',
      name: 'くま',
      color: '#b99268',
      face: '<path d="M7 8 5 4l4 1m8 3 2-4-4 1"/><path d="M5 13c0-4 3-7 7-7s7 3 7 7-3 7-7 7-7-3-7-7Z"/><path d="M10 13h.01M14 13h.01m-2 1 1 1h-2l1-1Zm-3 3c1.5 1 3.5 1 5 0"/>',
    },
    {
      id: 'fox',
      name: 'きつね',
      color: '#cf8053',
      face: '<path d="m5 10-2-6 7 3m9 3 2-6-7 3"/><path d="M5 13c0-4 3-7 7-7s7 3 7 7-3 7-7 7-7-3-7-7Z"/><path d="M10 13h.01M14 13h.01m-2 1 1 1h-2l1-1Zm-3 3c1.5 1 3.5 1 5 0"/>',
    },
    {
      id: 'owl',
      name: 'ふくろう',
      color: '#6366f1',
      face: '<path d="M6 6l3 2m9-2-3 2"/><circle cx="12" cy="13" r="7"/><circle cx="9.5" cy="12" r="1.6"/><circle cx="14.5" cy="12" r="1.6"/><path d="M12 14l1 1.5h-2L12 14Z"/>',
    },
    {
      id: 'penguin',
      name: 'ペンギン',
      color: '#0ea5e9',
      face: '<path d="M6 13c0-4.5 2.5-8 6-8s6 3.5 6 8-2.5 7-6 7-6-2.5-6-7Z"/><path d="M9.5 11.5h.01M14.5 11.5h.01"/><path d="M10.5 14h3l-1.5 2-1.5-2Z"/>',
    },
  ];

  function getTodayStr(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // 再描画で未保存の入力（空にした状態を含む）が消えないよう、値を退避・復元する
  function snapshotInputValues(container) {
    const snap = {};
    if (!container) return snap;
    container.querySelectorAll('input[id], textarea[id], select[id]').forEach((el) => {
      if (el.type === 'file' || el.id === 'sp-admin-pass' || el.id === 'sp-adm-new-pass') return;
      snap[el.id] = { value: el.value, checked: el.checked };
    });
    return snap;
  }
  function restoreInputValues(container, snap) {
    if (!container || !snap) return;
    Object.entries(snap).forEach(([id, v]) => {
      const el = container.querySelector('#' + CSS.escape(id));
      if (!el) return;
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = v.checked;
      else el.value = v.value;
    });
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[c]);
  }

  function animalSvg(id, size) {
    const s = size || 22;
    const animal = ANIMALS.find((a) => a.id === id) || ANIMALS[0];
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${animal.color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${animal.face}</svg>`;
  }

  function createEmptyStats() {
    const subjects = {};
    for (const s of SUBJECTS) {
      subjects[s.id] = { answered: 0, correct: 0, lastStudiedAt: null };
    }
    return {
      version: 1,
      totalAnswered: 0,
      totalCorrect: 0,
      studyDays: [],
      dailyCounts: {},
      subjects,
      updatedAt: 0,
    };
  }

  function normalizeStats(raw) {
    const base = createEmptyStats();
    if (!raw || typeof raw !== 'object') return base;

    const subjects = base.subjects;
    let totalAnswered = 0;
    let totalCorrect = 0;

    if (raw.subjects && typeof raw.subjects === 'object') {
      for (const s of SUBJECTS) {
        const entry = raw.subjects[s.id];
        if (entry && typeof entry === 'object') {
          const a = Math.max(0, Number(entry.answered) || 0);
          const c = Math.max(0, Math.min(a, Number(entry.correct) || 0));
          subjects[s.id] = {
            answered: a,
            correct: c,
            lastStudiedAt: entry.lastStudiedAt || null,
          };
          totalAnswered += a;
          totalCorrect += c;
        }
      }
    }

    const studyDaysSet = new Set(
      Array.isArray(raw.studyDays)
        ? raw.studyDays.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
        : []
    );

    const dailyCounts = {};
    if (raw.dailyCounts && typeof raw.dailyCounts === 'object') {
      for (const [k, v] of Object.entries(raw.dailyCounts)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number(v) > 0) {
          dailyCounts[k] = Number(v);
          studyDaysSet.add(k);
        }
      }
    }

    return {
      version: 1,
      totalAnswered: Math.max(totalAnswered, Number(raw.totalAnswered) || 0),
      totalCorrect: Math.max(totalCorrect, Number(raw.totalCorrect) || 0),
      studyDays: Array.from(studyDaysSet).sort(),
      dailyCounts,
      subjects,
      updatedAt: Number(raw.updatedAt) || 0,
    };
  }

  function loadStats() {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      if (!raw) return createEmptyStats();
      return normalizeStats(JSON.parse(raw));
    } catch {
      return createEmptyStats();
    }
  }

  function saveStats(stats) {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {
      // ignore storage quota errors
    }
  }

  function calculateStreak(studyDays) {
    if (!Array.isArray(studyDays) || studyDays.length === 0) return 0;
    const set = new Set(studyDays);
    const today = new Date();
    const todayStr = getTodayStr(today);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getTodayStr(yesterday);

    let cursor;
    if (set.has(todayStr)) {
      cursor = new Date(today);
    } else if (set.has(yesterdayStr)) {
      cursor = new Date(yesterday);
    } else {
      return 0;
    }

    let streak = 0;
    while (set.has(getTodayStr(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function getSummary() {
    const stats = loadStats();
    const today = getTodayStr();
    const streak = calculateStreak(stats.studyDays);
    const todayCount = Number(stats.dailyCounts[today]) || 0;
    const accuracy =
      stats.totalAnswered > 0
        ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
        : 0;

    return {
      totalAnswered: stats.totalAnswered,
      totalCorrect: stats.totalCorrect,
      accuracy,
      streak,
      todayCount,
      studyDays: stats.studyDays,
      dailyCounts: stats.dailyCounts,
      subjects: stats.subjects,
      updatedAt: stats.updatedAt,
    };
  }

  function getChecklistSummary() {
    try {
      const raw = localStorage.getItem(CHECKLIST_KEY);
      if (!raw) return { doneCount: 0, totalTracked: 0, hasData: false };
      const parsed = JSON.parse(raw);
      const statusMap = parsed?.status || {};
      const doneMap = parsed?.done || {};
      const keys = new Set([...Object.keys(statusMap), ...Object.keys(doneMap)]);
      let doneCount = 0;
      for (const k of keys) {
        if (statusMap[k] === 'done' || doneMap[k] === true) doneCount++;
      }
      return {
        doneCount,
        totalTracked: keys.size,
        hasData: true,
      };
    } catch {
      return { doneCount: 0, totalTracked: 0, hasData: false };
    }
  }

  function loadAccount() {
    try {
      const raw = localStorage.getItem(ACCOUNT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.userKey || !parsed.username) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function saveAccount(acc) {
    try {
      if (acc) {
        localStorage.setItem(ACCOUNT_KEY, JSON.stringify(acc));
      } else {
        localStorage.removeItem(ACCOUNT_KEY);
      }
    } catch {
      // ignore
    }
    dispatchUpdate('studyportal:account', acc);
  }

  function getFirebaseBaseUrl() {
    try {
      const custom = (localStorage.getItem(CUSTOM_DB_KEY) || '').trim().replace(/\/+$/, '');
      if (custom && /^https:\/\/.+/.test(custom)) return custom;
    } catch {
      // ignore
    }
    return DEFAULT_FIREBASE_DB_URL;
  }

  function fbUrl(subPath) {
    return `${getFirebaseBaseUrl()}/${FIREBASE_NAMESPACE}/${subPath}.json`;
  }

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text);
    if (global.crypto && global.crypto.subtle) {
      const buf = await global.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    // Fallback deterministic hash if SubtleCrypto unavailable
    let h = 2166136261;
    for (let i = 0; i < data.length; i++) {
      h ^= data[i];
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function toUserKey(username) {
    const cleaned = String(username || '')
      .trim()
      .toLowerCase()
      .replace(/[.#$/\[\]\s]+/g, '_');
    return cleaned;
  }

  async function makeSafeUserKey(username) {
    const normalized = String(username || '').trim().toLowerCase();
    const hash = await sha256Hex('sp_user_key_v1:' + normalized);
    const ascii = toUserKey(normalized).replace(/[^a-z0-9_-]/g, '').slice(0, 16);
    return (ascii ? ascii + '_' : 'u_') + hash.slice(0, 14);
  }

  function mergeStats(localStats, remoteStats) {
    const a = normalizeStats(localStats);
    const b = normalizeStats(remoteStats);
    const merged = createEmptyStats();

    let totalAnswered = 0;
    let totalCorrect = 0;
    for (const s of SUBJECTS) {
      const sa = a.subjects[s.id];
      const sb = b.subjects[s.id];
      const answered = Math.max(sa.answered, sb.answered);
      const correct = Math.min(answered, Math.max(sa.correct, sb.correct));
      const lastStudiedAt =
        (sa.lastStudiedAt || '') >= (sb.lastStudiedAt || '')
          ? sa.lastStudiedAt || sb.lastStudiedAt
          : sb.lastStudiedAt;
      merged.subjects[s.id] = { answered, correct, lastStudiedAt };
      totalAnswered += answered;
      totalCorrect += correct;
    }

    const days = new Set([...a.studyDays, ...b.studyDays]);
    const dailyCounts = {};
    const allDayKeys = new Set([
      ...Object.keys(a.dailyCounts),
      ...Object.keys(b.dailyCounts),
    ]);
    for (const k of allDayKeys) {
      dailyCounts[k] = Math.max(Number(a.dailyCounts[k]) || 0, Number(b.dailyCounts[k]) || 0);
      if (dailyCounts[k] > 0) days.add(k);
    }

    merged.totalAnswered = totalAnswered;
    merged.totalCorrect = totalCorrect;
    merged.studyDays = Array.from(days).sort();
    merged.dailyCounts = dailyCounts;
    merged.updatedAt = Date.now();
    return merged;
  }

  async function fbFetch(path, options) {
    const res = await fetch(fbUrl(path), {
      headers: { 'Content-Type': 'application/json' },
      ...(options || {}),
    });
    if (!res.ok) {
      throw new Error(`同期サーバー通信エラー (${res.status})`);
    }
    return res.json();
  }

  let syncTimer = null;
  function scheduleSync() {
    const acc = loadAccount();
    if (!acc) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      syncNow({ silent: true }).catch(() => {});
    }, 1500);
  }

  function dispatchUpdate(eventName, detail) {
    try {
      global.dispatchEvent(new CustomEvent(eventName, { detail }));
    } catch {
      // ignore
    }
  }

  function record(subjectId, options) {
    const valid = SUBJECTS.some((s) => s.id === subjectId);
    if (!valid) return null;

    const opts = options || {};
    const count = Math.max(1, Number(opts.count) || 1);
    const correctDelta =
      typeof opts.correctCount === 'number'
        ? Math.max(0, Math.min(count, opts.correctCount))
        : opts.correct === true
          ? count
          : 0;

    const stats = loadStats();
    const today = getTodayStr();
    const nowIso = new Date().toISOString();

    const subj = stats.subjects[subjectId] || { answered: 0, correct: 0, lastStudiedAt: null };
    subj.answered += count;
    subj.correct += correctDelta;
    subj.lastStudiedAt = nowIso;
    stats.subjects[subjectId] = subj;

    stats.totalAnswered = SUBJECTS.reduce((sum, s) => sum + (stats.subjects[s.id]?.answered || 0), 0);
    stats.totalCorrect = SUBJECTS.reduce((sum, s) => sum + (stats.subjects[s.id]?.correct || 0), 0);

    if (!stats.studyDays.includes(today)) {
      stats.studyDays.push(today);
      stats.studyDays.sort();
    }
    stats.dailyCounts[today] = (Number(stats.dailyCounts[today]) || 0) + count;
    stats.updatedAt = Date.now();

    saveStats(stats);
    const summary = getSummary();
    dispatchUpdate('studyportal:updated', summary);
    updateTopbarDisplays();
    scheduleSync();
    return summary;
  }

  async function registerAccount({ username, passcode, animal }) {
    const cleanName = String(username || '').trim();
    const cleanPass = String(passcode || '').trim();
    if (cleanName.length < 2 || cleanName.length > 20) {
      throw new Error('ユーザー名は2〜20文字で入力してください。');
    }
    if (cleanPass.length < 4) {
      throw new Error('あいことばは4文字以上で入力してください。');
    }
    const chosenAnimal = ANIMALS.some((a) => a.id === animal) ? animal : 'cat';
    const userKey = await makeSafeUserKey(cleanName);

    const existing = await fbFetch(`accounts/${userKey}`);
    if (existing && existing.username) {
      throw new Error('そのユーザー名は既に登録されています。「ログイン」タブから入ってください。');
    }

    const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const passHash = await sha256Hex(`${salt}:${cleanPass}`);
    const stats = loadStats();
    const checklistRaw = localStorage.getItem(CHECKLIST_KEY) || '';
    const now = Date.now();

    const accountRecord = {
      userKey,
      username: cleanName,
      animal: chosenAnimal,
      salt,
      passHash,
      createdAt: now,
      updatedAt: now,
      stats,
      checklistRaw,
    };

    await fbFetch(`accounts/${userKey}`, {
      method: 'PUT',
      body: JSON.stringify(accountRecord),
    });

    await pushLeaderboardEntry({ userKey, username: cleanName, animal: chosenAnimal }, stats);

    const localAcc = {
      userKey,
      username: cleanName,
      animal: chosenAnimal,
      passHash,
      salt,
      lastSyncedAt: now,
    };
    saveAccount(localAcc);
    updateTopbarDisplays();
    return localAcc;
  }

  async function loginAccount({ username, passcode }) {
    const cleanName = String(username || '').trim();
    const cleanPass = String(passcode || '').trim();
    if (!cleanName || !cleanPass) {
      throw new Error('ユーザー名とあいことばを入力してください。');
    }
    const userKey = await makeSafeUserKey(cleanName);
    const remote = await fbFetch(`accounts/${userKey}`);
    if (!remote || !remote.passHash) {
      throw new Error('アカウントが見つかりません。ユーザー名を確認するか新規登録してください。');
    }
    const checkHash = await sha256Hex(`${remote.salt || ''}:${cleanPass}`);
    if (checkHash !== remote.passHash) {
      throw new Error('あいことばが正しくありません。');
    }

    const merged = mergeStats(loadStats(), remote.stats);
    saveStats(merged);

    // Restore checklist if local is empty and remote has backup
    if (!localStorage.getItem(CHECKLIST_KEY) && remote.checklistRaw) {
      try {
        localStorage.setItem(CHECKLIST_KEY, remote.checklistRaw);
      } catch {
        // ignore
      }
    }

    const now = Date.now();
    const updatedRemote = {
      ...remote,
      stats: merged,
      checklistRaw: localStorage.getItem(CHECKLIST_KEY) || remote.checklistRaw || '',
      updatedAt: now,
    };

    await fbFetch(`accounts/${userKey}`, {
      method: 'PUT',
      body: JSON.stringify(updatedRemote),
    });
    await pushLeaderboardEntry(
      { userKey, username: remote.username, animal: remote.animal || 'cat' },
      merged
    );

    const localAcc = {
      userKey,
      username: remote.username,
      animal: remote.animal || 'cat',
      passHash: remote.passHash,
      salt: remote.salt,
      lastSyncedAt: now,
    };
    saveAccount(localAcc);
    dispatchUpdate('studyportal:updated', getSummary());
    updateTopbarDisplays();
    return localAcc;
  }

  async function pushLeaderboardEntry(acc, stats) {
    const subjectCounts = {};
    for (const s of SUBJECTS) {
      subjectCounts[s.id] = Number(stats.subjects[s.id]?.answered) || 0;
    }
    const entry = {
      userKey: acc.userKey,
      username: acc.username,
      animal: acc.animal || 'cat',
      totalAnswered: stats.totalAnswered,
      totalCorrect: stats.totalCorrect,
      streak: calculateStreak(stats.studyDays),
      subjects: subjectCounts,
      updatedAt: Date.now(),
    };
    await fbFetch(`leaderboard/${acc.userKey}`, {
      method: 'PUT',
      body: JSON.stringify(entry),
    });
  }

  async function syncNow(opts) {
    const acc = loadAccount();
    if (!acc) return null;

    const remote = await fbFetch(`accounts/${acc.userKey}`);
    const localStats = loadStats();
    const merged = remote && remote.stats ? mergeStats(localStats, remote.stats) : localStats;
    saveStats(merged);

    const now = Date.now();
    const payload = {
      ...(remote || {}),
      userKey: acc.userKey,
      username: acc.username,
      animal: acc.animal,
      salt: acc.salt,
      passHash: acc.passHash,
      stats: merged,
      checklistRaw: localStorage.getItem(CHECKLIST_KEY) || (remote && remote.checklistRaw) || '',
      updatedAt: now,
    };

    await fbFetch(`accounts/${acc.userKey}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    await pushLeaderboardEntry(acc, merged);

    const nextAcc = { ...acc, lastSyncedAt: now };
    saveAccount(nextAcc);
    dispatchUpdate('studyportal:updated', getSummary());
    updateTopbarDisplays();

    if (!opts?.silent) {
      showToast('学習データをクラウドと同期しました');
    }
    return merged;
  }

  async function updateAnimal(animalId) {
    const acc = loadAccount();
    if (!acc || !ANIMALS.some((a) => a.id === animalId)) return;
    const nextAcc = { ...acc, animal: animalId };
    saveAccount(nextAcc);
    updateTopbarDisplays();
    await syncNow({ silent: true });
    showToast('アイコンを変更しました');
  }

  function logoutAccount() {
    saveAccount(null);
    updateTopbarDisplays();
    showToast('ログアウトしました（この端末のデータは保持されます）');
    const accModal = document.getElementById('sp-account-modal');
    if (accModal) accModal.classList.remove('sp-open');
    if (typeof ensureSiteGate === 'function') {
      ensureSiteGate();
    }
  }

  async function fetchRanking() {
    const data = await fbFetch('leaderboard');
    if (!data || typeof data !== 'object') return [];
    return Object.values(data).filter((item) => item && item.username);
  }

  function exportBackupJson() {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        stats: loadStats(),
        checklistRaw: localStorage.getItem(CHECKLIST_KEY) || null,
      },
      null,
      2
    );
  }

  function importBackupJson(rawText) {
    const parsed = JSON.parse(rawText);
    if (!parsed || !parsed.stats) {
      throw new Error('バックアップJSONの形式が正しくありません。');
    }
    const merged = mergeStats(loadStats(), parsed.stats);
    saveStats(merged);
    if (parsed.checklistRaw) {
      localStorage.setItem(CHECKLIST_KEY, parsed.checklistRaw);
    }
    dispatchUpdate('studyportal:updated', getSummary());
    updateTopbarDisplays();
    scheduleSync();
    return merged;
  }

  // Toast helper
  let toastTimer = null;
  function showToast(message) {
    let el = document.getElementById('sp-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'sp-toast';
      el.className = 'sp-toast';
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('sp-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('sp-show'), 2800);
  }

  // Modals (Account & Ranking)
  function ensureModals() {
    if (document.getElementById('sp-account-modal')) return;

    const accountBackdrop = document.createElement('div');
    accountBackdrop.id = 'sp-account-modal';
    accountBackdrop.className = 'sp-modal-backdrop';
    accountBackdrop.innerHTML = `
      <div class="sp-modal" role="dialog" aria-modal="true" aria-labelledby="sp-account-modal-title">
        <div class="sp-modal-header">
          <h3 class="sp-modal-title" id="sp-account-modal-title">アカウント同期</h3>
          <button type="button" class="sp-modal-close" data-sp-close="account" aria-label="閉じる">×</button>
        </div>
        <div class="sp-modal-body" id="sp-account-modal-body"></div>
      </div>
    `;
    accountBackdrop.addEventListener('click', (e) => {
      if (e.target === accountBackdrop || e.target.closest('[data-sp-close="account"]')) {
        accountBackdrop.classList.remove('sp-open');
      }
    });

    const rankingBackdrop = document.createElement('div');
    rankingBackdrop.id = 'sp-ranking-modal';
    rankingBackdrop.className = 'sp-modal-backdrop';
    rankingBackdrop.innerHTML = `
      <div class="sp-modal" role="dialog" aria-modal="true" aria-labelledby="sp-ranking-modal-title">
        <div class="sp-modal-header">
          <h3 class="sp-modal-title" id="sp-ranking-modal-title">学習ランキング</h3>
          <button type="button" class="sp-modal-close" data-sp-close="ranking" aria-label="閉じる">×</button>
        </div>
        <div class="sp-modal-body" id="sp-ranking-modal-body"></div>
      </div>
    `;
    rankingBackdrop.addEventListener('click', (e) => {
      if (e.target === rankingBackdrop || e.target.closest('[data-sp-close="ranking"]')) {
        rankingBackdrop.classList.remove('sp-open');
      }
    });

    const notifBackdrop = document.createElement('div');
    notifBackdrop.id = 'sp-notif-modal';
    notifBackdrop.className = 'sp-modal-backdrop';
    notifBackdrop.innerHTML = `
      <div class="sp-modal" role="dialog" aria-modal="true" aria-labelledby="sp-notif-modal-title">
        <div class="sp-modal-header">
          <h3 class="sp-modal-title" id="sp-notif-modal-title">🔔 新機能・お知らせ</h3>
          <button type="button" class="sp-modal-close" data-sp-close="notif" aria-label="閉じる">×</button>
        </div>
        <div class="sp-modal-body" id="sp-notif-modal-body"></div>
      </div>
    `;
    notifBackdrop.addEventListener('click', (e) => {
      if (e.target === notifBackdrop || e.target.closest('[data-sp-close="notif"]')) {
        notifBackdrop.classList.remove('sp-open');
      }
    });

    document.body.appendChild(accountBackdrop);
    document.body.appendChild(rankingBackdrop);
    document.body.appendChild(notifBackdrop);
  }

  let accountTab = 'register';
  let selectedAnimal = 'cat';

  function openAccountModal(initialTab) {
    ensureModals();
    if (initialTab) accountTab = initialTab;
    renderAccountModal();
    document.getElementById('sp-account-modal').classList.add('sp-open');
  }

  function renderAccountModal(errorMsg, successMsg) {
    const body = document.getElementById('sp-account-modal-body');
    if (!body) return;
    const acc = loadAccount();
    const summary = getSummary();

    let html = '';
    if (errorMsg) html += `<div class="sp-alert sp-alert-error">${escapeHtml(errorMsg)}</div>`;
    if (successMsg) html += `<div class="sp-alert sp-alert-success">${escapeHtml(successMsg)}</div>`;

    if (acc) {
      const syncedStr = acc.lastSyncedAt
        ? new Date(acc.lastSyncedAt).toLocaleString('ja-JP')
        : '未同期';
      html += `
        <div class="sp-alert sp-alert-success" style="display:flex;align-items:center;gap:12px;">
          <div>${animalSvg(acc.animal, 36)}</div>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:800;font-size:15px;">${escapeHtml(acc.username)} さん</div>
            <div style="font-size:12px;opacity:0.85;">8教科合計 ${summary.totalAnswered}問 ・ ${summary.streak}日連続</div>
            <div style="font-size:11px;opacity:0.75;margin-top:2px;">最終同期: ${escapeHtml(syncedStr)}</div>
          </div>
        </div>

        <div class="sp-field">
          <label class="sp-label">動物アイコンを変更</label>
          <div class="sp-animal-grid">
            ${ANIMALS.map(
              (a) => `
              <button type="button" class="sp-animal-opt ${acc.animal === a.id ? 'sp-selected' : ''}" data-sp-pick-animal="${a.id}">
                ${animalSvg(a.id, 28)}
                <span>${a.name}</span>
              </button>
            `
            ).join('')}
          </div>
        </div>

        <div style="display:flex;gap:8px;margin-bottom:14px;">
          <button type="button" class="sp-btn sp-btn-primary" style="flex:1;" id="sp-btn-sync-now">今すぐ同期</button>
          <button type="button" class="sp-btn sp-btn-danger" id="sp-btn-logout">ログアウト</button>
        </div>
      `;
    } else {
      html += `
        <div class="sp-alert sp-alert-info">
          アカウントを作成すると、スマホとPC間で<strong>全8教科の学習数・連続日数・チェックリスト</strong>を自動同期し、全体ランキングに参加できます。
        </div>
        <div class="sp-tabs">
          <button type="button" class="sp-tab ${accountTab === 'register' ? 'sp-active' : ''}" data-sp-auth-tab="register">新規登録</button>
          <button type="button" class="sp-tab ${accountTab === 'login' ? 'sp-active' : ''}" data-sp-auth-tab="login">ログイン</button>
        </div>
        <form id="sp-auth-form">
          <div class="sp-field">
            <label class="sp-label">ユーザー名（2〜20文字）</label>
            <input type="text" class="sp-input" id="sp-auth-username" placeholder="例: porunnga" maxlength="20" required />
          </div>
          <div class="sp-field">
            <label class="sp-label">あいことば（4文字以上）</label>
            <input type="password" class="sp-input" id="sp-auth-passcode" placeholder="忘れないあいことばを入力" minlength="4" required />
          </div>
          ${
            accountTab === 'register'
              ? `
            <div class="sp-field">
              <label class="sp-label">動物アイコンを選択</label>
              <div class="sp-animal-grid">
                ${ANIMALS.map(
                  (a) => `
                  <button type="button" class="sp-animal-opt ${selectedAnimal === a.id ? 'sp-selected' : ''}" data-sp-reg-animal="${a.id}">
                    ${animalSvg(a.id, 26)}
                    <span>${a.name}</span>
                  </button>
                `
                ).join('')}
              </div>
            </div>
          `
              : ''
          }
          <button type="submit" class="sp-btn sp-btn-primary sp-btn-full" id="sp-auth-submit">
            ${accountTab === 'register' ? 'アカウントを作成して同期開始' : 'ログインしてデータを同期'}
          </button>
        </form>
      `;
    }

    html += `
      <hr style="border:none;border-top:1px solid #E2E8F0;margin:16px 0;" />
      <div class="sp-field" style="margin-bottom:0;">
        <label class="sp-label">ローカルバックアップ（JSON）</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="sp-btn sp-btn-secondary" id="sp-btn-export" style="flex:1;">書き出し</button>
          <label class="sp-btn sp-btn-secondary" style="flex:1;margin:0;">
            読み込み
            <input type="file" accept="application/json" id="sp-input-import" style="display:none;" />
          </label>
        </div>
      </div>
    `;

    const draftInputs = snapshotInputValues(body);
    body.innerHTML = html;
    restoreInputValues(body, draftInputs);

    body.querySelectorAll('[data-sp-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        accountTab = btn.getAttribute('data-sp-auth-tab');
        renderAccountModal();
      });
    });

    body.querySelectorAll('[data-sp-reg-animal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedAnimal = btn.getAttribute('data-sp-reg-animal');
        renderAccountModal();
      });
    });

    body.querySelectorAll('[data-sp-pick-animal]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-sp-pick-animal');
        try {
          await updateAnimal(id);
          renderAccountModal('', 'アイコンを更新しました');
        } catch (err) {
          renderAccountModal(err.message);
        }
      });
    });

    const form = body.querySelector('#sp-auth-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = body.querySelector('#sp-auth-username').value;
        const passcode = body.querySelector('#sp-auth-passcode').value;
        const submitBtn = body.querySelector('#sp-auth-submit');
        submitBtn.disabled = true;
        submitBtn.textContent = '通信中...';
        try {
          if (accountTab === 'register') {
            await registerAccount({ username, passcode, animal: selectedAnimal });
            renderAccountModal('', '登録が完了し、クラウド同期を開始しました！');
          } else {
            await loginAccount({ username, passcode });
            renderAccountModal('', 'ログインし、学習データを同期しました！');
          }
        } catch (err) {
          renderAccountModal(err.message || '処理に失敗しました。');
        }
      });
    }

    const syncBtn = body.querySelector('#sp-btn-sync-now');
    if (syncBtn) {
      syncBtn.addEventListener('click', async () => {
        syncBtn.disabled = true;
        syncBtn.textContent = '同期中...';
        try {
          await syncNow();
          renderAccountModal('', 'クラウドと最新データを同期しました！');
        } catch (err) {
          renderAccountModal(err.message || '同期に失敗しました。');
        }
      });
    }

    const logoutBtn = body.querySelector('#sp-btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        logoutAccount();
        renderAccountModal();
      });
    }

    const exportBtn = body.querySelector('#sp-btn-export');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const blob = new Blob([exportBackupJson()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `study-portal-backup-${getTodayStr()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('バックアップを書き出しました');
      });
    }

    const importInput = body.querySelector('#sp-input-import');
    if (importInput) {
      importInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            importBackupJson(String(reader.result || ''));
            renderAccountModal('', 'バックアップを読み込みました！');
          } catch (err) {
            renderAccountModal(err.message || '読み込みに失敗しました。');
          }
        };
        reader.readAsText(file);
      });
    }
  }

  let rankingFilter = 'all';
  let rankingCache = null;

  async function openRankingModal(filter) {
    ensureModals();
    if (filter) rankingFilter = filter;
    const modal = document.getElementById('sp-ranking-modal');
    modal.classList.add('sp-open');
    await loadAndRenderRanking();
  }

  async function loadAndRenderRanking() {
    const body = document.getElementById('sp-ranking-modal-body');
    if (!body) return;
    body.innerHTML = `<div class="sp-alert sp-alert-info">ランキングを読み込み中...</div>`;
    try {
      rankingCache = await fetchRanking();
      renderRankingBody();
    } catch (err) {
      body.innerHTML = `<div class="sp-alert sp-alert-error">ランキングの取得に失敗しました: ${escapeHtml(err.message)}</div>`;
    }
  }

  function renderRankingBody() {
    const body = document.getElementById('sp-ranking-modal-body');
    if (!body) return;
    const acc = loadAccount();
    const list = Array.isArray(rankingCache) ? [...rankingCache] : [];

    const tabs = [
      { id: 'all', label: '総合' },
      { id: 'streak', label: '連続日数' },
      ...SUBJECTS.map((s) => ({ id: s.id, label: s.shortName })),
    ];

    const getScore = (item) => {
      if (rankingFilter === 'all') return Number(item.totalAnswered) || 0;
      if (rankingFilter === 'streak') return Number(item.streak) || 0;
      return Number(item.subjects?.[rankingFilter]) || 0;
    };

    const unit = rankingFilter === 'streak' ? '日' : '問';

    list.sort((a, b) => getScore(b) - getScore(a) || (b.totalAnswered || 0) - (a.totalAnswered || 0));
    const filtered = list.filter((item) => getScore(item) > 0 || (acc && item.userKey === acc.userKey));

    let html = `
      <div class="sp-tabs">
        ${tabs
          .map(
            (t) =>
              `<button type="button" class="sp-tab ${rankingFilter === t.id ? 'sp-active' : ''}" data-sp-rank-tab="${t.id}">${t.label}</button>`
          )
          .join('')}
      </div>
    `;

    if (!acc) {
      html += `
        <div class="sp-alert sp-alert-info" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <span>アカウント登録するとランキングに参加できます</span>
          <button type="button" class="sp-btn sp-btn-primary" id="sp-rank-join-btn" style="padding:6px 12px;font-size:12px;">参加する</button>
        </div>
      `;
    }

    if (filtered.length === 0) {
      html += `<div class="sp-alert sp-alert-info">まだこのカテゴリの記録がありません。最初の1問を解いてみましょう！</div>`;
    } else {
      html += `<div class="sp-rank-list">`;
      filtered.slice(0, 50).forEach((item, idx) => {
        const rank = idx + 1;
        const isMe = acc && item.userKey === acc.userKey;
        const score = getScore(item);
        const accPct =
          item.totalAnswered > 0
            ? Math.round(((item.totalCorrect || 0) / item.totalAnswered) * 100)
            : 0;
        const rankClass = rank <= 3 ? `sp-rank-${rank}` : '';
        html += `
          <div class="sp-rank-row ${isMe ? 'sp-rank-me' : ''}">
            <span class="sp-rank-num ${rankClass}">${rank}</span>
            <div style="flex-shrink:0;">${animalSvg(item.animal, 28)}</div>
            <div class="sp-rank-info">
              <div class="sp-rank-name">${escapeHtml(item.username)}${isMe ? ' (あなた)' : ''}</div>
              <div class="sp-rank-meta">総合 ${item.totalAnswered || 0}問 ・ 正答率 ${accPct}% ・ ${item.streak || 0}日連続</div>
            </div>
            <div class="sp-rank-score">
              <div class="sp-rank-score-val">${score.toLocaleString()}</div>
              <div class="sp-rank-score-unit">${unit}</div>
            </div>
          </div>
        `;
      });
      html += `</div>`;
    }

    body.innerHTML = html;

    body.querySelectorAll('[data-sp-rank-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        rankingFilter = btn.getAttribute('data-sp-rank-tab');
        renderRankingBody();
      });
    });

    const joinBtn = body.querySelector('#sp-rank-join-btn');
    if (joinBtn) {
      joinBtn.addEventListener('click', () => {
        document.getElementById('sp-ranking-modal').classList.remove('sp-open');
        openAccountModal('register');
      });
    }
  }

  let cachedAdminConfig = null;

  function getAllUpdates() {
    const custom = Array.isArray(cachedAdminConfig?.customUpdates)
      ? cachedAdminConfig.customUpdates
      : [];
    return [...custom, ...PORTAL_UPDATES];
  }

  // Notifications & Release Updates
  function getReadUpdateIds() {
    try {
      const arr = JSON.parse(localStorage.getItem(READ_NOTIFS_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function getUnreadUpdatesCount() {
    const read = new Set(getReadUpdateIds());
    return getAllUpdates().filter((u) => !read.has(u.id)).length;
  }

  function markAllUpdatesRead() {
    try {
      localStorage.setItem(
        READ_NOTIFS_KEY,
        JSON.stringify(getAllUpdates().map((u) => u.id))
      );
    } catch {
      // ignore
    }
    updateTopbarDisplays();
    dispatchUpdate('studyportal:notifs', { unread: 0 });
  }

  function openNotificationsModal() {
    ensureModals();
    const readBefore = new Set(getReadUpdateIds());
    const body = document.getElementById('sp-notif-modal-body');
    if (body) {
      body.innerHTML = `
        <div class="sp-notif-list">
          ${getAllUpdates()
            .map((u) => {
              const isUnread = !readBefore.has(u.id);
              const tagClass =
                u.tag === 'design'
                  ? 'sp-notif-tag-design'
                  : u.tag === 'fix'
                    ? 'sp-notif-tag-fix'
                    : 'sp-notif-tag-new';
              return `
                <article class="sp-notif-item ${isUnread ? 'sp-notif-unread' : ''}">
                  <div class="sp-notif-meta">
                    <span class="sp-notif-tag ${tagClass}">${escapeHtml(u.tagLabel || 'お知らせ')}</span>
                    <span>${escapeHtml(u.date || '')}</span>
                    ${isUnread ? '<span style="color:#2563EB;font-weight:800;">● NEW</span>' : ''}
                  </div>
                  <h4 class="sp-notif-title">${escapeHtml(u.title)}</h4>
                  <p class="sp-notif-desc">${escapeHtml(u.description)}</p>
                </article>
              `;
            })
            .join('')}
        </div>
      `;
    }
    document.getElementById('sp-notif-modal').classList.add('sp-open');
    markAllUpdatesRead();
  }

  // Portal-wide Chat API (Firebase RTDB)
  function getChatNickname() {
    const acc = loadAccount();
    if (acc?.username) return acc.username;
    try {
      return localStorage.getItem(CHAT_NICK_KEY) || '';
    } catch {
      return '';
    }
  }

  function setChatNickname(nick) {
    try {
      localStorage.setItem(CHAT_NICK_KEY, String(nick || '').trim().slice(0, 20));
    } catch {
      // ignore
    }
  }

  async function fetchChatMessages(limit) {
    const maxItems = limit || 40;
    const data = await fbFetch('chat');
    if (!data || typeof data !== 'object') return [];
    const list = Object.entries(data)
      .map(([id, msg]) => ({ id, ...(msg || {}) }))
      .filter((m) => m && typeof m.text === 'string' && m.text.trim());
    list.sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));
    return list.slice(-maxItems);
  }

  async function postChatMessage({ text, nickname }) {
    const cleanText = String(text || '').trim().slice(0, 200);
    if (!cleanText) {
      throw new Error('メッセージを入力してください。');
    }
    const acc = loadAccount();
    const authorName = acc?.username || String(nickname || '').trim().slice(0, 20) || 'ゲスト';
    // 空欄で投稿した場合は保存済みニックネームも消す（再表示で復活させない）
    if (!acc) setChatNickname(String(nickname || '').trim().slice(0, 20));

    const payload = {
      userKey: acc?.userKey || null,
      username: authorName,
      animal: acc?.animal || 'penguin',
      text: cleanText,
      createdAt: Date.now(),
    };

    const res = await fbFetch('chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return { id: res?.name || String(Date.now()), ...payload };
  }

  let mountedSubjectId = null;

  function updateTopbarDisplays() {
    const summary = getSummary();
    const acc = loadAccount();

    const todayEl = document.getElementById('sp-topbar-today');
    if (todayEl) todayEl.textContent = `今日 ${summary.todayCount}問`;

    const streakEl = document.getElementById('sp-topbar-streak');
    if (streakEl) streakEl.textContent = `🔥 ${summary.streak}日`;

    const subjEl = document.getElementById('sp-topbar-subj-count');
    if (subjEl && mountedSubjectId && summary.subjects[mountedSubjectId]) {
      subjEl.textContent = `${summary.subjects[mountedSubjectId].answered}問`;
    }

    const unread = getUnreadUpdatesCount();
    const notifBadge = document.getElementById('sp-topbar-notif-badge');
    if (notifBadge) {
      notifBadge.textContent = unread > 9 ? '9+' : String(unread);
      notifBadge.style.display = unread > 0 ? 'inline-block' : 'none';
    }

    const accAvatar = document.getElementById('sp-topbar-avatar');
    const accName = document.getElementById('sp-topbar-account-name');
    if (accAvatar) {
      accAvatar.innerHTML = acc ? animalSvg(acc.animal, 18) : '👤';
    }
    if (accName) {
      accName.textContent = acc ? acc.username : '同期';
    }
  }

  function mountHeader(subjectId, options) {
    const opts = options || {};
    const homeHref = opts.homeHref || '../index.html';
    const sharedPath = opts.sharedPath || '../shared';
    const meta =
      subjectId === 'checklist'
        ? CHECKLIST_META
        : SUBJECTS.find((s) => s.id === subjectId);
    if (!meta) return;

    mountedSubjectId = subjectId;
    document.documentElement.setAttribute('data-subject', subjectId);

    const inject = () => {
      if (document.getElementById('sp-topbar')) {
        updateTopbarDisplays();
        return;
      }
      document.body.classList.add('sp-subapp');

      const bar = document.createElement('header');
      bar.id = 'sp-topbar';
      bar.className = 'sp-topbar';
      bar.innerHTML = `
        <div class="sp-topbar-inner">
          <div class="sp-topbar-left">
            <a class="sp-home-btn" href="${escapeHtml(homeHref)}" title="学習ポータルへ戻る">
              <span>←</span>
              <span>ホーム</span>
            </a>
            <div class="sp-subject-badge">
              <img class="sp-subject-icon" src="${escapeHtml(sharedPath)}/icons/${escapeHtml(meta.icon)}" alt="${escapeHtml(meta.name)}" />
              <select class="sp-subject-switcher" id="sp-subject-switcher" aria-label="教科を切り替え">
                ${SUBJECTS.map(
                  (s) =>
                    `<option value="../${escapeHtml(s.id)}/" ${s.id === subjectId ? 'selected' : ''}>${escapeHtml(s.shortName)} · ${escapeHtml(s.appName)}</option>`
                ).join('')}
                <option value="../checklist/" ${subjectId === 'checklist' ? 'selected' : ''}>チェックリスト</option>
              </select>
            </div>
          </div>
          <div class="sp-topbar-right">
            ${
              subjectId !== 'checklist'
                ? `<span class="sp-bar-stat sp-bar-stat-hide-sm" id="sp-topbar-today">今日 0問</span>`
                : ''
            }
            <span class="sp-bar-stat" id="sp-topbar-streak">🔥 0日</span>
            <button type="button" class="sp-bar-btn sp-notif-btn" id="sp-topbar-notif-btn" title="新機能・お知らせ">
              <span>🔔</span>
              <span class="sp-notif-badge" id="sp-topbar-notif-badge" style="display:none;">0</span>
            </button>
            <button type="button" class="sp-bar-btn" id="sp-topbar-ranking-btn" title="全体ランキング">
              <span>🏆</span>
              <span class="sp-btn-label-sm">ランキング</span>
            </button>
            <button type="button" class="sp-bar-btn sp-bar-btn-account" id="sp-topbar-account-btn" title="アカウント同期">
              <span class="sp-avatar-mini" id="sp-topbar-avatar">👤</span>
              <span class="sp-btn-label-sm" id="sp-topbar-account-name">同期</span>
            </button>
          </div>
        </div>
      `;

      document.body.insertBefore(bar, document.body.firstChild);

      bar.querySelector('#sp-subject-switcher')?.addEventListener('change', (e) => {
        const dest = e.target.value;
        if (dest) window.location.href = dest;
      });
      bar.querySelector('#sp-topbar-notif-btn').addEventListener('click', () => {
        openNotificationsModal();
      });
      bar.querySelector('#sp-topbar-ranking-btn').addEventListener('click', () => {
        openRankingModal(subjectId === 'checklist' ? 'all' : subjectId);
      });
      bar.querySelector('#sp-topbar-account-btn').addEventListener('click', () => {
        openAccountModal();
      });

      updateTopbarDisplays();
    };

    if (document.body) {
      inject();
    } else {
      document.addEventListener('DOMContentLoaded', inject, { once: true });
    }
  }

  // =========================================================================
  // Presence Heartbeat (Tracks active tabs across all subjects & home)
  // =========================================================================
  function getTabId() {
    try {
      let id = sessionStorage.getItem(PRESENCE_TAB_KEY);
      if (!id) {
        id = 't_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        sessionStorage.setItem(PRESENCE_TAB_KEY, id);
      }
      return id;
    } catch {
      return 't_' + Math.random().toString(36).slice(2, 10);
    }
  }

  function startPresenceHeartbeat() {
    const tabId = getTabId();
    const sendBeat = () => {
      const acc = loadAccount();
      const subjId = mountedSubjectId || 'home';
      const payload = {
        tabId,
        subjectId: subjId,
        username: acc?.username || getChatNickname() || 'ゲスト',
        isMobile: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || ''),
        lastSeen: Date.now(),
      };
      fbFetch(`presence/${tabId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }).catch(() => {});
    };

    const removeBeat = () => {
      try {
        fetch(fbUrl(`presence/${tabId}`), {
          method: 'DELETE',
          keepalive: true,
        }).catch(() => {});
      } catch {
        // ignore
      }
    };

    setTimeout(sendBeat, 600);
    setInterval(sendBeat, 25000);
    global.addEventListener('pagehide', removeBeat);
    global.addEventListener('beforeunload', removeBeat);
  }

  // =========================================================================
  // Cumulative Visitors (unique visitor + visit count, once per session)
  // =========================================================================
  function getVisitorId() {
    try {
      let id = localStorage.getItem(VISITOR_ID_KEY);
      if (!id) {
        id = 'v_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
        localStorage.setItem(VISITOR_ID_KEY, id);
      }
      return id;
    } catch {
      return null;
    }
  }

  async function recordVisit() {
    try {
      if (sessionStorage.getItem(SESSION_VISIT_KEY) === '1') return;
      sessionStorage.setItem(SESSION_VISIT_KEY, '1');
    } catch {
      // sessionStorage が使えない場合は毎回数える
    }
    const visitorId = getVisitorId();
    if (!visitorId) return;
    try {
      const existing = await fbFetch(`visitors/${visitorId}`).catch(() => null);
      const now = Date.now();
      await fbFetch(`visitors/${visitorId}`, {
        method: 'PUT',
        body: JSON.stringify({
          visitorId,
          visits: (Number(existing?.visits) || 0) + 1,
          firstSeen: Number(existing?.firstSeen) || now,
          lastSeen: now,
        }),
      });
    } catch {
      // ignore
    }
  }

  // =========================================================================
  // Portal Admin Config & Secret Admin Dashboard
  // =========================================================================
  async function fetchAdminConfig() {
    try {
      const cfg = await fbFetch('adminConfig');
      cachedAdminConfig = cfg && typeof cfg === 'object' ? cfg : {};
      updateTopbarDisplays();
      dispatchUpdate('studyportal:adminconfig', cachedAdminConfig);
      return cachedAdminConfig;
    } catch {
      return cachedAdminConfig || {};
    }
  }

  async function saveAdminConfig(patch) {
    const current = (await fetchAdminConfig()) || {};
    const next = { ...current, ...patch, updatedAt: Date.now() };
    await fbFetch('adminConfig', {
      method: 'PUT',
      body: JSON.stringify(next),
    });
    cachedAdminConfig = next;
    updateTopbarDisplays();
    dispatchUpdate('studyportal:adminconfig', next);
    return next;
  }

  function isAdminAuthed() {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  }

  let adminTab = 'monitor';

  function ensureAdminModal() {
    if (document.getElementById('sp-admin-modal')) return;
    const backdrop = document.createElement('div');
    backdrop.id = 'sp-admin-modal';
    backdrop.className = 'sp-modal-backdrop';
    backdrop.innerHTML = `
      <div class="sp-modal" style="max-width:660px;" role="dialog" aria-modal="true" aria-labelledby="sp-admin-modal-title">
        <div class="sp-modal-header" style="background:#0F172A;color:#F8FAFC;border-bottom-color:#1E293B;">
          <h3 class="sp-modal-title" id="sp-admin-modal-title" style="color:#F8FAFC;">🛡️ Study Portal 管理コンソール</h3>
          <button type="button" class="sp-modal-close" data-sp-close="admin" style="background:#1E293B;color:#E2E8F0;border-color:#334155;" aria-label="閉じる">×</button>
        </div>
        <div class="sp-modal-body" id="sp-admin-modal-body"></div>
      </div>
    `;
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-sp-close="admin"]')) {
        backdrop.classList.remove('sp-open');
      }
    });
    document.body.appendChild(backdrop);
  }

  function openAdminModal() {
    ensureAdminModal();
    document.getElementById('sp-admin-modal').classList.add('sp-open');
    renderAdminModal();
  }

  async function renderAdminModal(noticeMsg) {
    const body = document.getElementById('sp-admin-modal-body');
    if (!body) return;

    if (!isAdminAuthed()) {
      body.innerHTML = `
        ${noticeMsg ? `<div class="sp-alert sp-alert-error">${escapeHtml(noticeMsg)}</div>` : ''}
        <p style="font-size:13px;color:#475569;margin-top:0;">
          管理者パスコードを入力してください。
        </p>
        <form id="sp-admin-login-form" style="display:flex;gap:8px;">
          <input type="password" class="sp-input" id="sp-admin-pass" placeholder="管理者パスコード" required autocomplete="off" />
          <button type="submit" class="sp-btn sp-btn-primary" style="white-space:nowrap;">認証</button>
        </form>
      `;
      body.querySelector('#sp-admin-login-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pass = String(body.querySelector('#sp-admin-pass').value || '').trim();
        const hash = await sha256Hex('sp_admin_v1:' + pass);
        const cfg = await fetchAdminConfig();
        const expected = cfg?.passHash || DEFAULT_ADMIN_HASH;
        if (hash === expected) {
          try {
            sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
          } catch {
            // ignore
          }
          renderAdminModal();
        } else {
          renderAdminModal('パスコードが正しくありません。');
        }
      });
      return;
    }

    const draftInputs = snapshotInputValues(body);
    body.innerHTML = `<div class="sp-alert sp-alert-info">データを読み込み中...</div>`;

    try {
      const [cfg, presenceRaw, visitorsRaw, rankingList, chatList] = await Promise.all([
        fetchAdminConfig(),
        fbFetch('presence').catch(() => ({})),
        fbFetch('visitors').catch(() => ({})),
        fetchRanking().catch(() => []),
        fetchChatMessages(30).catch(() => []),
      ]);

      const now = Date.now();
      const activeSessions = Object.values(presenceRaw || {}).filter(
        (p) => p && typeof p.lastSeen === 'number' && now - p.lastSeen <= 65000
      );
      const visitorsList = Object.values(visitorsRaw || {}).filter((v) => v && v.visitorId);
      const totalUniqueVisitors = visitorsList.length;
      const totalVisits = visitorsList.reduce((acc, v) => acc + (Number(v.visits) || 1), 0);

      // Clean up stale presence entries in background
      Object.entries(presenceRaw || {}).forEach(([k, p]) => {
        if (!p || !p.lastSeen || now - p.lastSeen > 120000) {
          fbFetch(`presence/${k}`, { method: 'DELETE' }).catch(() => {});
        }
      });

      const pageCounts = {};
      activeSessions.forEach((s) => {
        const label =
          s.subjectId === 'home'
            ? 'ホーム画面'
            : s.subjectId === 'checklist'
              ? 'チェックリスト'
              : SUBJECTS.find((sub) => sub.id === s.subjectId)?.name || s.subjectId;
        pageCounts[label] = (pageCounts[label] || 0) + 1;
      });

      let html = '';
      if (noticeMsg) {
        html += `<div class="sp-alert sp-alert-success">${escapeHtml(noticeMsg)}</div>`;
      }

      html += `
        <div class="sp-tabs">
          <button type="button" class="sp-tab ${adminTab === 'monitor' ? 'sp-active' : ''}" data-sp-admin-tab="monitor">📡 アクセス (${activeSessions.length}人)</button>
          <button type="button" class="sp-tab ${adminTab === 'settings' ? 'sp-active' : ''}" data-sp-admin-tab="settings">⚙️ ポータル設定</button>
          <button type="button" class="sp-tab ${adminTab === 'moderation' ? 'sp-active' : ''}" data-sp-admin-tab="moderation">🧹 チャット/順位管理</button>
          <button type="button" class="sp-tab ${adminTab === 'security' ? 'sp-active' : ''}" data-sp-admin-tab="security">🔑 パスコード</button>
        </div>
      `;

      if (adminTab === 'monitor') {
        const totalAnsweredAll = rankingList.reduce((acc, r) => acc + (Number(r.totalAnswered) || 0), 0);
        html += `
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:14px;">
            <div style="padding:12px;border-radius:12px;background:#EFF6FF;border:1px solid #BFDBFE;">
              <div style="font-size:11px;font-weight:700;color:#1D4ED8;">現在閲覧中</div>
              <div style="font-size:24px;font-weight:800;color:#0F172A;">${activeSessions.length}<span style="font-size:12px;margin-left:3px;">人</span></div>
            </div>
            <div style="padding:12px;border-radius:12px;background:#F5F3FF;border:1px solid #DDD6FE;">
              <div style="font-size:11px;font-weight:700;color:#6D28D9;">累計訪問者（ユニーク）</div>
              <div style="font-size:24px;font-weight:800;color:#0F172A;">${totalUniqueVisitors.toLocaleString()}<span style="font-size:12px;margin-left:3px;">人</span></div>
            </div>
            <div style="padding:12px;border-radius:12px;background:#ECFDF5;border:1px solid #A7F3D0;">
              <div style="font-size:11px;font-weight:700;color:#047857;">累計アクセス／登録者</div>
              <div style="font-size:20px;font-weight:800;color:#0F172A;">${totalVisits.toLocaleString()}回 <span style="font-size:12px;font-weight:600;color:#475569;">/ ${rankingList.length}人</span></div>
            </div>
            <div style="padding:12px;border-radius:12px;background:#FFF7ED;border:1px solid #FED7AA;">
              <div style="font-size:11px;font-weight:700;color:#C2410C;">全体累計解答</div>
              <div style="font-size:22px;font-weight:800;color:#0F172A;">${totalAnsweredAll.toLocaleString()}<span style="font-size:12px;margin-left:3px;">問</span></div>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <span class="sp-label" style="margin:0;">ページ別内訳</span>
            <button type="button" class="sp-btn sp-btn-secondary" id="sp-admin-refresh" style="padding:4px 10px;font-size:11.5px;">↻ 最新に更新</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;">
            ${
              Object.keys(pageCounts).length === 0
                ? `<span style="font-size:12px;color:#64748B;">現在アクティブなセッションはありません</span>`
                : Object.entries(pageCounts)
                    .map(
                      ([lbl, cnt]) =>
                        `<span style="padding:4px 10px;border-radius:999px;background:#F1F5F9;border:1px solid #E2E8F0;font-size:12px;font-weight:700;">${escapeHtml(lbl)}: ${cnt}人</span>`
                    )
                    .join('')
            }
          </div>

          <div class="sp-label">アクティブセッション一覧（直近65秒）</div>
          <div style="max-height:200px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">
            ${activeSessions
              .map((s) => {
                const secAgo = Math.max(0, Math.round((now - s.lastSeen) / 1000));
                const pageLbl =
                  s.subjectId === 'home'
                    ? 'ホーム'
                    : SUBJECTS.find((sub) => sub.id === s.subjectId)?.shortName || s.subjectId;
                return `
                  <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-radius:10px;border:1px solid #E2E8F0;background:#F8FAFC;font-size:12.5px;">
                    <span><strong>${escapeHtml(s.username || 'ゲスト')}</strong> (${s.isMobile ? '📱スマホ' : '💻PC'})</span>
                    <span style="color:#475569;">${escapeHtml(pageLbl)} ・ ${secAgo}秒前</span>
                  </div>
                `;
              })
              .join('')}
          </div>
        `;
      } else if (adminTab === 'settings') {
        html += `
          <form id="sp-admin-settings-form" style="margin-bottom:18px;">
            <div class="sp-field">
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;cursor:pointer;">
                <input type="checkbox" id="sp-adm-banner-on" ${cfg.bannerEnabled ? 'checked' : ''} />
                ホーム画面上部に告知バナーを表示する
              </label>
            </div>
            <div class="sp-field">
              <label class="sp-label">告知バナーのテキスト</label>
              <input type="text" class="sp-input" id="sp-adm-banner-text" value="${escapeHtml(cfg.bannerText || '')}" placeholder="例: 期末考査まであと3日！全員で100問チャレンジしよう🔥" maxlength="120" />
            </div>
            <div class="sp-field">
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;cursor:pointer;">
                <input type="checkbox" id="sp-adm-chat-on" ${cfg.chatEnabled !== false ? 'checked' : ''} />
                ホーム画面の学習チャットを有効にする
              </label>
            </div>
            <button type="submit" class="sp-btn sp-btn-primary sp-btn-full">ポータル設定を保存</button>
          </form>

          <hr style="border:none;border-top:1px solid #E2E8F0;margin:14px 0;" />
          <form id="sp-admin-notif-form">
            <div class="sp-label">🔔 通知リストに新しいお知らせを追加</div>
            <div class="sp-field">
              <input type="text" class="sp-input" id="sp-adm-notif-title" placeholder="タイトル（例: 英語プリント範囲を追加しました）" maxlength="60" required />
            </div>
            <div class="sp-field">
              <input type="text" class="sp-input" id="sp-adm-notif-desc" placeholder="詳細説明文" maxlength="180" required />
            </div>
            <button type="submit" class="sp-btn sp-btn-secondary sp-btn-full">お知らせを配信する</button>
          </form>
        `;
      } else if (adminTab === 'moderation') {
        html += `
          <div class="sp-label">💬 直近の学習チャット（削除可能）</div>
          <div style="max-height:170px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;margin-bottom:14px;">
            ${
              chatList.length === 0
                ? `<div style="font-size:12px;color:#64748B;">チャットはありません</div>`
                : [...chatList]
                    .reverse()
                    .map(
                      (m) => `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;border:1px solid #E2E8F0;background:#F8FAFC;font-size:12px;">
                    <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;"><strong>${escapeHtml(m.username)}:</strong> ${escapeHtml(m.text)}</span>
                    <button type="button" class="sp-btn sp-btn-danger" data-sp-del-chat="${escapeHtml(m.id)}" style="padding:3px 8px;font-size:11px;flex-shrink:0;">削除</button>
                  </div>
                `
                    )
                    .join('')
            }
          </div>

          <div class="sp-label">🏆 ランキング登録ユーザー（削除可能）</div>
          <div style="max-height:170px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">
            ${rankingList
              .sort((a, b) => (b.totalAnswered || 0) - (a.totalAnswered || 0))
              .map(
                (r) => `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;border:1px solid #E2E8F0;background:#F8FAFC;font-size:12px;">
                  <span><strong>${escapeHtml(r.username)}</strong> (${r.totalAnswered || 0}問 / ${r.streak || 0}日)</span>
                  <button type="button" class="sp-btn sp-btn-danger" data-sp-del-rank="${escapeHtml(r.userKey)}" style="padding:3px 8px;font-size:11px;flex-shrink:0;">除外</button>
                </div>
              `
              )
              .join('')}
          </div>
        `;
      } else if (adminTab === 'security') {
        html += `
          <form id="sp-admin-pass-form">
            <div class="sp-field">
              <label class="sp-label">新しい管理者パスコード（4文字以上）</label>
              <input type="password" class="sp-input" id="sp-adm-new-pass" placeholder="新しいパスコードを入力" minlength="4" required />
            </div>
            <button type="submit" class="sp-btn sp-btn-primary sp-btn-full">パスコードを変更する</button>
          </form>
          <div style="margin-top:12px;">
            <button type="button" class="sp-btn sp-btn-danger sp-btn-full" id="sp-admin-logout">管理者ロック（ログアウト）</button>
          </div>
        `;
      }

      body.innerHTML = html;
      restoreInputValues(body, draftInputs);

      body.querySelectorAll('[data-sp-admin-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          adminTab = btn.getAttribute('data-sp-admin-tab');
          renderAdminModal();
        });
      });

      body.querySelector('#sp-admin-refresh')?.addEventListener('click', () => renderAdminModal());

      body.querySelector('#sp-admin-settings-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveAdminConfig({
          bannerEnabled: body.querySelector('#sp-adm-banner-on').checked,
          bannerText: body.querySelector('#sp-adm-banner-text').value.trim(),
          chatEnabled: body.querySelector('#sp-adm-chat-on').checked,
        });
        renderAdminModal('ポータル設定を保存しました！');
      });

      body.querySelector('#sp-admin-notif-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = body.querySelector('#sp-adm-notif-title').value.trim();
        const description = body.querySelector('#sp-adm-notif-desc').value.trim();
        if (!title || !description) return;
        const current = Array.isArray(cfg.customUpdates) ? cfg.customUpdates : [];
        const nextUpdates = [
          {
            id: 'custom_' + Date.now(),
            date: getTodayStr(),
            tag: 'new',
            tagLabel: 'お知らせ',
            title,
            description,
          },
          ...current,
        ].slice(0, 15);
        await saveAdminConfig({ customUpdates: nextUpdates });
        body.querySelector('#sp-adm-notif-title').value = '';
        body.querySelector('#sp-adm-notif-desc').value = '';
        renderAdminModal('新しいお知らせを配信しました！');
      });

      body.querySelectorAll('[data-sp-del-chat]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-sp-del-chat');
          await fbFetch(`chat/${id}`, { method: 'DELETE' });
          renderAdminModal('チャットメッセージを削除しました');
        });
      });

      body.querySelectorAll('[data-sp-del-rank]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const uk = btn.getAttribute('data-sp-del-rank');
          await fbFetch(`leaderboard/${uk}`, { method: 'DELETE' });
          renderAdminModal('ランキングから除外しました');
        });
      });

      body.querySelector('#sp-admin-pass-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newPass = body.querySelector('#sp-adm-new-pass').value.trim();
        if (newPass.length < 4) return;
        const hash = await sha256Hex('sp_admin_v1:' + newPass);
        await saveAdminConfig({ passHash: hash });
        renderAdminModal('管理者パスコードを変更しました！');
      });

      body.querySelector('#sp-admin-logout')?.addEventListener('click', () => {
        try {
          sessionStorage.removeItem(ADMIN_SESSION_KEY);
        } catch {
          // ignore
        }
        renderAdminModal();
      });
    } catch (err) {
      body.innerHTML = `<div class="sp-alert sp-alert-error">読み込みエラー: ${escapeHtml(err.message)}</div>`;
    }
  }

  // Secret keyboard shortcut: Ctrl + Shift + A (or Cmd + Shift + A)
  global.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
      e.preventDefault();
      openAdminModal();
    }
  });

  // =========================================================================
  // Site-Wide First-Launch Secret Auth (AES-256 Vault) & Forced Login Gate
  // =========================================================================
  const VAULT_DB_NAME = 'leap_vocab_vault';
  const VAULT_STORE_NAME = 'datasets';
  const VAULT_DATA_KEY = 'master_v1';
  const GATE_UNLOCKED_KEY = 'sp_site_gate_unlocked_v1';

  const currentScript = document.currentScript;
  const resolvedSharedPath = (() => {
    if (currentScript && currentScript.src) {
      try {
        return new URL('.', currentScript.src).href.replace(/\/+$/, '');
      } catch {
        // fallback below
      }
    }
    if (currentScript && currentScript.dataset.shared) {
      return currentScript.dataset.shared.replace(/\/+$/, '');
    }
    if (currentScript) {
      const src = currentScript.getAttribute('src') || '';
      const idx = src.lastIndexOf('/');
      if (idx >= 0) return src.slice(0, idx) || '.';
    }
    return './shared';
  })();

  function isGateFlagSet() {
    try {
      return localStorage.getItem(GATE_UNLOCKED_KEY) === 'true';
    } catch {
      return false;
    }
  }

  function markGateFlagSet() {
    try {
      localStorage.setItem(GATE_UNLOCKED_KEY, 'true');
    } catch {
      // ignore
    }
  }

  function openVaultDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(VAULT_DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(VAULT_STORE_NAME)) {
          req.result.createObjectStore(VAULT_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function hasVaultDataset() {
    try {
      const db = await openVaultDb();
      const data = await new Promise((resolve, reject) => {
        const tx = db.transaction(VAULT_STORE_NAME, 'readonly');
        const req = tx.objectStore(VAULT_STORE_NAME).get(VAULT_DATA_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      return Boolean(data && Array.isArray(data.words) && data.words.length > 0);
    } catch {
      return false;
    }
  }

  async function saveVaultDatasetToIdb(dataset) {
    const db = await openVaultDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
      tx.objectStore(VAULT_STORE_NAME).put(dataset, VAULT_DATA_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function gunzipToString(compressed) {
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
    return await new Response(stream).text();
  }

  let cachedVaultFile = null;
  async function fetchEncryptedVaultFile() {
    if (cachedVaultFile) return cachedVaultFile;
    const url = `${resolvedSharedPath}/data/vault.enc.json`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`暗号化データの取得に失敗しました (${res.status})`);
    }
    cachedVaultFile = await res.json();
    return cachedVaultFile;
  }

  async function unlockSiteVault(vault, slotId, rawAnswer) {
    const slot = (vault.slots || []).find((s) => s.id === slotId);
    if (!slot) throw new Error('認証スロットが見つかりません。');

    const normalized = String(rawAnswer || '').trim().normalize('NFKC');
    if (!normalized) throw new Error('回答を入力してください。');

    const enc = new TextEncoder();
    const passKey = await crypto.subtle.importKey(
      'raw',
      enc.encode(normalized),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    const kek = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: b64ToBytes(slot.salt),
        iterations: vault.iterations,
        hash: 'SHA-256',
      },
      passKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    let rawDek;
    try {
      rawDek = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: b64ToBytes(slot.iv) },
        kek,
        b64ToBytes(slot.wrappedKey)
      );
    } catch {
      throw new Error('回答が正しくありません。ひらがなで正確に入力してください。');
    }

    const dek = await crypto.subtle.importKey('raw', rawDek, { name: 'AES-GCM' }, false, ['decrypt']);
    const decryptedCompressed = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(vault.iv) },
      dek,
      b64ToBytes(vault.ciphertext)
    );

    const jsonText = await gunzipToString(decryptedCompressed);
    const dataset = JSON.parse(jsonText);
    await saveVaultDatasetToIdb(dataset);
    markGateFlagSet();
    dispatchUpdate('studyportal:gate-unlocked', {
      wordCount: Array.isArray(dataset.words) ? dataset.words.length : 0,
    });
    return dataset;
  }

  let gateState = {
    secretUnlocked: false,
    vault: null,
    slotIndex: 0,
    authTab: 'register',
    selectedAnimal: 'cat',
    loadingVault: false,
    vaultError: null,
  };

  function removeGateOverlay() {
    const existing = document.getElementById('sp-site-gate-overlay');
    if (existing) existing.remove();
    if (document.body) {
      document.body.classList.remove('sp-gate-locked');
    }
  }

  function ensureGateOverlayEl() {
    let overlay = document.getElementById('sp-site-gate-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'sp-site-gate-overlay';
      overlay.className = 'sp-gate-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      document.body.appendChild(overlay);
    }
    document.body.classList.add('sp-gate-locked');
    return overlay;
  }

  function renderSiteGate(errorMsg) {
    const acc = loadAccount();
    if (gateState.secretUnlocked && acc) {
      removeGateOverlay();
      return;
    }

    const overlay = ensureGateOverlayEl();
    const draftInputs = snapshotInputValues(overlay);
    const step1Done = gateState.secretUnlocked;

    const stepsHtml = `
      <div class="sp-gate-steps">
        <div class="sp-gate-step ${step1Done ? 'sp-step-done' : 'sp-step-active'}">
          <span>${step1Done ? '✓' : '1'}</span>
          <span>初回アクセス認証</span>
        </div>
        <div class="sp-gate-step ${step1Done ? 'sp-step-active' : ''}">
          <span>2</span>
          <span>アカウントログイン</span>
        </div>
      </div>
    `;

    if (!step1Done) {
      const slots = gateState.vault?.slots || [];
      const currentSlot = slots[gateState.slotIndex] || null;

      let innerBody = '';
      if (gateState.loadingVault) {
        innerBody = `<div class="sp-gate-loading">暗号化データを確認中...</div>`;
      } else if (currentSlot) {
        innerBody = `
          <form id="sp-gate-secret-form">
            <div class="sp-gate-question-box">
              <div class="sp-gate-question-top">
                <span>🔑 秘密の質問</span>
                ${
                  slots.length > 1
                    ? `<button type="button" class="sp-gate-cycle-btn" id="sp-gate-cycle-btn">↻ 別の質問にする</button>`
                    : ''
                }
              </div>
              <div id="sp-gate-question-text" class="sp-gate-question-text">${escapeHtml(currentSlot.prompt)}</div>
            </div>
            <div class="sp-field">
              <label class="sp-label" for="sp-gate-answer-input">回答（ひらがな）</label>
              <input
                id="sp-gate-answer-input"
                type="text"
                class="sp-input"
                placeholder="ひらがなで入力..."
                autocomplete="off"
                required
                style="font-weight:700;letter-spacing:0.06em;"
              />
            </div>
            ${errorMsg ? `<div class="sp-alert sp-alert-error">${escapeHtml(errorMsg)}</div>` : ''}
            <button type="submit" class="sp-btn sp-btn-primary sp-btn-full" id="sp-gate-secret-submit" style="padding:12px 16px;font-size:14px;">
              認証してロックを解除 →
            </button>
            <p class="sp-gate-footnote">
              一度認証するとお使いのブラウザに安全に保存され、次回起動時からは認証不要で全教科をご利用いただけます。
            </p>
          </form>
        `;
      } else {
        innerBody = `
          <div class="sp-alert sp-alert-error">${escapeHtml(gateState.vaultError || errorMsg || '暗号化データが見つかりません。')}</div>
          <button type="button" class="sp-btn sp-btn-secondary sp-btn-full" id="sp-gate-retry-vault">再読み込み</button>
        `;
      }

      overlay.innerHTML = `
        <div class="sp-gate-card">
          <div class="sp-gate-head">
            <div class="sp-gate-brand">
              <div class="sp-gate-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
              </div>
              <div>
                <h1 class="sp-gate-title">初回アクセス認証</h1>
                <p class="sp-gate-sub">関係者限定の秘密の質問に答えてデータ復号を行います</p>
              </div>
            </div>
            <span class="sp-gate-badge">🛡️ AES-256</span>
          </div>
          ${stepsHtml}
          ${innerBody}
        </div>
      `;

      overlay.querySelector('#sp-gate-cycle-btn')?.addEventListener('click', () => {
        if (slots.length > 1) {
          gateState.slotIndex = (gateState.slotIndex + 1) % slots.length;
          renderSiteGate();
        }
      });

      overlay.querySelector('#sp-gate-retry-vault')?.addEventListener('click', () => {
        loadVaultForGate();
      });

      restoreInputValues(overlay, draftInputs);
      const answerInput = overlay.querySelector('#sp-gate-answer-input');
      if (answerInput) answerInput.focus();

      overlay.querySelector('#sp-gate-secret-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!gateState.vault || !currentSlot) return;
        const submitBtn = overlay.querySelector('#sp-gate-secret-submit');
        const val = answerInput ? answerInput.value : '';
        submitBtn.disabled = true;
        submitBtn.textContent = '復号・認証中...';
        try {
          await unlockSiteVault(gateState.vault, currentSlot.id, val);
          gateState.secretUnlocked = true;
          showToast('初回認証が完了しました！');
          renderSiteGate();
        } catch (err) {
          renderSiteGate(err?.message || '認証に失敗しました。');
        }
      });
      return;
    }

    // Step 2: Forced Login
    overlay.innerHTML = `
      <div class="sp-gate-card">
        <div class="sp-gate-head">
          <div class="sp-gate-brand">
            <div class="sp-gate-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </div>
            <div>
              <h1 class="sp-gate-title">アカウントログイン</h1>
              <p class="sp-gate-sub">学習記録の自動同期と全教科ランキングのためにログインしてください</p>
            </div>
          </div>
          <span class="sp-gate-badge">Study Portal</span>
        </div>
        ${stepsHtml}
        <div class="sp-tabs">
          <button type="button" class="sp-tab ${gateState.authTab === 'register' ? 'sp-active' : ''}" data-sp-gate-tab="register">新規登録</button>
          <button type="button" class="sp-tab ${gateState.authTab === 'login' ? 'sp-active' : ''}" data-sp-gate-tab="login">ログイン（引き継ぎ）</button>
        </div>
        ${errorMsg ? `<div class="sp-alert sp-alert-error">${escapeHtml(errorMsg)}</div>` : ''}
        <form id="sp-gate-auth-form">
          <div class="sp-field">
            <label class="sp-label" for="sp-gate-username">ユーザー名（2〜20文字）</label>
            <input type="text" class="sp-input" id="sp-gate-username" placeholder="例: Taro" maxlength="20" autocomplete="username" required />
          </div>
          <div class="sp-field">
            <label class="sp-label" for="sp-gate-passcode">あいことば（4文字以上）</label>
            <input type="password" class="sp-input" id="sp-gate-passcode" placeholder="忘れないあいことばを入力" minlength="4" autocomplete="${gateState.authTab === 'register' ? 'new-password' : 'current-password'}" required />
          </div>
          ${
            gateState.authTab === 'register'
              ? `
            <div class="sp-field">
              <label class="sp-label">動物アイコンを選択</label>
              <div class="sp-animal-grid">
                ${ANIMALS.map(
                  (a) => `
                  <button type="button" class="sp-animal-opt ${gateState.selectedAnimal === a.id ? 'sp-selected' : ''}" data-sp-gate-animal="${a.id}">
                    ${animalSvg(a.id, 26)}
                    <span>${a.name}</span>
                  </button>
                `
                ).join('')}
              </div>
            </div>
          `
              : ''
          }
          <button type="submit" class="sp-btn sp-btn-primary sp-btn-full" id="sp-gate-auth-submit" style="padding:12px 16px;font-size:14px;">
            ${gateState.authTab === 'register' ? 'アカウントを作成してはじめる →' : 'ログインして学習を再開 →'}
          </button>
          <p class="sp-gate-footnote">
            一度ログインするとブラウザに保持され、スマホ・PC間で全8教科の学習履歴を自動同期できます。
          </p>
        </form>
      </div>
    `;

    restoreInputValues(overlay, draftInputs);
    overlay.querySelectorAll('[data-sp-gate-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        gateState.authTab = btn.getAttribute('data-sp-gate-tab');
        renderSiteGate();
      });
    });

    overlay.querySelectorAll('[data-sp-gate-animal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        gateState.selectedAnimal = btn.getAttribute('data-sp-gate-animal');
        renderSiteGate();
      });
    });

    const userInput = overlay.querySelector('#sp-gate-username');
    if (userInput) userInput.focus();

    overlay.querySelector('#sp-gate-auth-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = overlay.querySelector('#sp-gate-username').value;
      const passcode = overlay.querySelector('#sp-gate-passcode').value;
      const submitBtn = overlay.querySelector('#sp-gate-auth-submit');
      submitBtn.disabled = true;
      submitBtn.textContent = '通信中...';
      try {
        if (gateState.authTab === 'register') {
          await registerAccount({ username, passcode, animal: gateState.selectedAnimal });
          showToast('アカウント登録が完了しました！');
        } else {
          await loginAccount({ username, passcode });
          showToast('ログインし、学習データを同期しました！');
        }
        renderSiteGate();
      } catch (err) {
        renderSiteGate(err?.message || 'ログインに失敗しました。');
      }
    });
  }

  async function loadVaultForGate() {
    gateState.loadingVault = true;
    gateState.vaultError = null;
    renderSiteGate();
    try {
      const vault = await fetchEncryptedVaultFile();
      gateState.vault = vault;
      if (Array.isArray(vault.slots) && vault.slots.length > 0) {
        gateState.slotIndex = Math.floor(Math.random() * vault.slots.length);
      }
    } catch (err) {
      gateState.vaultError = err?.message || '暗号化データの読み込みに失敗しました。';
    } finally {
      gateState.loadingVault = false;
      renderSiteGate();
    }
  }

  async function ensureSiteGate() {
    const run = async () => {
      const flagOk = isGateFlagSet();
      const idbOk = flagOk ? await hasVaultDataset() : false;
      gateState.secretUnlocked = flagOk && idbOk;

      if (!gateState.secretUnlocked) {
        if (!gateState.vault && !gateState.loadingVault) {
          await loadVaultForGate();
        } else {
          renderSiteGate();
        }
        return;
      }

      if (!loadAccount()) {
        renderSiteGate();
        return;
      }

      removeGateOverlay();
    };

    if (document.body) {
      await run();
    } else {
      document.addEventListener('DOMContentLoaded', () => {
        run();
      }, { once: true });
    }
  }

  // Listen to storage changes across tabs
  global.addEventListener('storage', (e) => {
    if (e.key === STATS_KEY || e.key === ACCOUNT_KEY || e.key === READ_NOTIFS_KEY || e.key === GATE_UNLOCKED_KEY) {
      dispatchUpdate('studyportal:updated', getSummary());
      updateTopbarDisplays();
      ensureSiteGate();
    }
  });

  // Auto-mount if script tag has data-subject attribute
  if (currentScript && currentScript.dataset.subject) {
    mountHeader(currentScript.dataset.subject, {
      homeHref: currentScript.dataset.home || '../index.html',
      sharedPath: currentScript.dataset.shared || '../shared',
    });
  }

  startPresenceHeartbeat();
  recordVisit();
  fetchAdminConfig();
  ensureSiteGate();

  // =========================================================================
  // Global Command Palette (Cmd/Ctrl + K) — Instant Navigation Across Portal
  // =========================================================================
  let cmdPaletteReturnFocus = null;
  function closeCommandPalette(restoreFocus = true) {
    const backdrop = document.getElementById('sp-cmd-backdrop');
    if (backdrop) backdrop.classList.remove('sp-open');
    if (restoreFocus && cmdPaletteReturnFocus && document.contains(cmdPaletteReturnFocus)) {
      cmdPaletteReturnFocus.focus();
    }
    cmdPaletteReturnFocus = null;
  }
  function openCommandPalette() {
    if (!document.body) return;
    if (!cmdPaletteReturnFocus) cmdPaletteReturnFocus = document.activeElement;
    let backdrop = document.getElementById('sp-cmd-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'sp-cmd-backdrop';
      backdrop.className = 'sp-cmd-backdrop';
      backdrop.innerHTML = `
        <div class="sp-cmd-box" role="dialog" aria-modal="true" aria-label="クイックジャンプ">
          <div class="sp-cmd-input-wrap">
            <span>🔍</span>
            <input type="text" class="sp-cmd-input" id="sp-cmd-input" placeholder="教科・機能へクイックジャンプ..." autocomplete="off" />
            <span class="sp-cmd-kbd">ESC</span>
          </div>
          <div class="sp-cmd-list" id="sp-cmd-list"></div>
        </div>
      `;
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeCommandPalette();
      });
      document.body.appendChild(backdrop);
    }

    const isSub = Boolean(mountedSubjectId);
    const prefix = isSub ? '../' : './';
    const items = [
      { label: 'ホーム（Study Portal）', sub: 'ダッシュボード・チャット', keywords: 'home portal ホーム', run: () => { window.location.href = isSub ? '../index.html' : './index.html'; } },
      ...SUBJECTS.map((s) => ({
        label: `${s.name} · ${s.appName}`,
        sub: s.description,
        keywords: `${s.id} ${s.name} ${s.appName} ${s.shortName}`,
        run: () => { window.location.href = `${prefix}${s.id}/`; },
      })),
      { label: '試験チェックリスト', sub: '範囲・提出物・時間割', keywords: 'checklist チェックリスト 提出物', run: () => { window.location.href = `${prefix}checklist/`; } },
      { label: '🏆 総合ランキングを開く', sub: '全8教科＆連続日数ランキング', keywords: 'ranking ランキング', run: () => { closeCommandPalette(false); openRankingModal('all'); } },
      { label: '🔔 お知らせ・更新履歴', sub: '最新アップデートの確認', keywords: 'notif お知らせ 更新', run: () => { closeCommandPalette(false); openNotificationsModal(); } },
      { label: '👤 アカウント・同期設定', sub: 'クラウド同期・アイコン変更', keywords: 'account アカウント 同期', run: () => { closeCommandPalette(false); openAccountModal(); } },
    ];

    const input = backdrop.querySelector('#sp-cmd-input');
    const listEl = backdrop.querySelector('#sp-cmd-list');
    let activeIdx = 0;
    let filtered = items;

    const renderList = () => {
      const q = (input.value || '').trim().toLowerCase();
      filtered = q
        ? items.filter((it) => `${it.label} ${it.sub} ${it.keywords}`.toLowerCase().includes(q))
        : items;
      activeIdx = Math.min(activeIdx, Math.max(0, filtered.length - 1));
      if (!filtered.length) {
        listEl.innerHTML = `<div class="sp-cmd-empty">該当する教科・機能が見つかりません</div>`;
        return;
      }
      listEl.innerHTML = filtered
        .map(
          (it, idx) => `
          <button type="button" class="sp-cmd-item ${idx === activeIdx ? 'sp-cmd-active' : ''}" data-sp-cmd-idx="${idx}">
            <div class="sp-cmd-item-left">
              <span>${escapeHtml(it.label)}</span>
            </div>
            <span class="sp-cmd-item-sub">${escapeHtml(it.sub.slice(0, 22))}${it.sub.length > 22 ? '…' : ''}</span>
          </button>
        `
        )
        .join('');
      listEl.querySelectorAll('[data-sp-cmd-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.getAttribute('data-sp-cmd-idx'));
          if (filtered[i]) filtered[i].run();
        });
      });
    };

    input.value = '';
    activeIdx = 0;
    backdrop.classList.add('sp-open');
    renderList();
    setTimeout(() => input.focus(), 10);

    input.oninput = () => {
      activeIdx = 0;
      renderList();
    };
    input.onkeydown = (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = filtered.length ? (activeIdx + 1) % filtered.length : 0;
        renderList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = filtered.length ? (activeIdx - 1 + filtered.length) % filtered.length : 0;
        renderList();
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        filtered[activeIdx].run();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeCommandPalette();
      }
    };
  }

  global.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      const backdrop = document.getElementById('sp-cmd-backdrop');
      if (backdrop && backdrop.classList.contains('sp-open')) {
        closeCommandPalette();
      } else {
        openCommandPalette();
      }
    } else if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229) {
      const backdrop = document.getElementById('sp-cmd-backdrop');
      if (backdrop && backdrop.classList.contains('sp-open')) {
        e.preventDefault();
        closeCommandPalette();
      }
    }
  });

  // Lightweight MagicUI-style cursor spotlight tracking across all apps
  if (typeof document !== 'undefined' && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    document.addEventListener(
      'pointermove',
      (e) => {
        const card = e.target && e.target.closest ? e.target.closest('.subject-card, .bento-tile, .surface-card, .card') : null;
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      },
      { passive: true }
    );
  }

  global.StudyPortalTracker = {
    SUBJECTS,
    CHECKLIST_META,
    ANIMALS,
    PORTAL_UPDATES,
    getAllUpdates,
    record,
    getSummary,
    getChecklistSummary,
    loadStats,
    loadAccount,
    registerAccount,
    loginAccount,
    logoutAccount,
    syncNow,
    updateAnimal,
    fetchRanking,
    fetchChatMessages,
    postChatMessage,
    getChatNickname,
    getUnreadUpdatesCount,
    markAllUpdatesRead,
    openNotificationsModal,
    openAdminModal,
    openCommandPalette,
    fetchAdminConfig,
    exportBackupJson,
    importBackupJson,
    openAccountModal,
    openRankingModal,
    mountHeader,
    animalSvg,
    showToast,
    isGateUnlocked: () => gateState.secretUnlocked,
    ensureSiteGate,
  };
})(window);
