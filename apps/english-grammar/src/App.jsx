import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  BookOpen,
  CheckCircle2,
  XCircle,
  Volume2,
  VolumeX,
  Bookmark,
  RotateCcw,
  Play,
  Shuffle,
  Award,
  Flame,
  Target,
  BarChart3,
  List,
  Home,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Sparkles,
  Settings,
  Moon,
  Sun,
  Search,
  Eye,
  EyeOff,
  Clock,
  Trophy,
  Zap,
  Layers,
  Check,
  X,
  Trash2,
  AlertTriangle,
  GraduationCap,
  RefreshCw,
  Headphones,
  SlidersHorizontal,
  Swords,
  Users
} from 'lucide-react';
import { SCRAMBLE_QUESTIONS, SCRAMBLE_SECTIONS } from './scrambleData';
import OnlineBattle from './OnlineBattle';

// ============================================================================
// 1. 全70問 完全データベース (Vision Quest 論理・表現Ⅱ Ace 修行プリント①)
//    ※ スクランブル英文法・語法 修行プリント②の70問は ./scrambleData.js
//      （SCRAMBLE_QUESTIONS / SCRAMBLE_SECTIONS）に同形式で収録。
//      ダッシュボードで2つのプリントを切り替えて学習できる。
//    - 4択用の精密なひっかけ誤答
//    - 語句タップ整序モード用のチャンク配列
//    - 文法タグ & 詳細解説
// ============================================================================
const QUESTIONS = [
  // ================= SECTION 1: 空所補充 (1〜18) =================
  {
    id: 1,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "私は母に「1得点したよ」と言った。",
    enPrompt: "I said to my mother, \"( ___ ).\"",
    answer: "I scored a goal",
    fullEn: 'I said to my mother, "I scored a goal."',
    choices: ["I scored a goal", "Scored I a goal", "I a goal scored", "I goal a scored"],
    builderPrefix: "I said to my mother, \"",
    builderSuffix: ".\"",
    chunks: ["I", "scored", "a", "goal"],
    grammar: ["話法・動詞", "コロケーション"],
    explanation: "say to 人「人に〜と言う」（tellは直後に目的語をとりto不要）。「得点する」は score a goal という決まった表現を使います。"
  },
  {
    id: 2,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "1位になるため、懸命に努力しなければならなかった。",
    enPrompt: "I had to work hard ( ___ ) ( ___ ) ( ___ ) ( ___ ) first place.",
    answer: "in / order / to / win",
    fullEn: "I had to work hard in order to win first place.",
    choices: [
      "in / order / to / win",
      "so / as / to / winning",
      "in / order / that / win",
      "for / order / to / win"
    ],
    builderPrefix: "I had to work hard",
    builderSuffix: "first place.",
    chunks: ["in", "order", "to", "win"],
    grammar: ["不定詞", "目的表現"],
    explanation: "「〜するために」という目的を明確にする表現は in order to + 動詞の原形。「1位を勝ち取る」は win first place です。"
  },
  {
    id: 3,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "幸福は人生の目的ではないし、そうであるべきでもないのです。",
    enPrompt: "Happiness is not the goal of life, ( ___ ) ( ___ ) ( ___ ) ( ___ ).",
    answer: "nor / should / it / be",
    fullEn: "Happiness is not the goal of life, nor should it be.",
    choices: [
      "nor / should / it / be",
      "nor / it / should / be",
      "or / should / it / be",
      "nor / should / be / it"
    ],
    builderPrefix: "Happiness is not the goal of life,",
    builderSuffix: ".",
    chunks: ["nor", "should", "it", "be"],
    grammar: ["倒置", "否定表現"],
    explanation: "否定文を受けて「〜でもない」と続けるときは nor + 助動詞 + 主語（倒置）の形になります。should it be の後ろには the goal of life が省略されています。"
  },
  {
    id: 4,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "先生は私たちに英語で日記をつけてはどうかと言った。",
    enPrompt: "Our teacher ( ___ ) ( ___ ) we ( ___ ) a diary in English.",
    answer: "suggested / that / keep",
    fullEn: "Our teacher suggested that we keep a diary in English.",
    choices: [
      "suggested / that / keep",
      "suggested / that / kept",
      "suggested / us / to keep",
      "advised / that / keeping"
    ],
    builderPrefix: "Our teacher",
    builderSuffix: "a diary in English.",
    chunks: ["suggested", "that", "we", "keep"],
    grammar: ["仮定法現在", "重要動詞"],
    explanation: "提案を表す suggest + that + S + (should) 動詞の原形。主節が過去でもthat節内は原形 keep にします。また suggest 人 to do の形は不可なので要注意！"
  },
  {
    id: 5,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "こんな大雪になったのは15年ぶりらしい。",
    enPrompt: "They say that we had heavy snowfall like this ( ___ ) ( ___ ) ( ___ ) ( ___ ) in 15 years.",
    answer: "for / the / first / time",
    fullEn: "They say that we had heavy snowfall like this for the first time in 15 years.",
    choices: [
      "for / the / first / time",
      "at / the / first / time",
      "for / a / first / time",
      "in / the / first / time"
    ],
    builderPrefix: "They say that we had heavy snowfall like this",
    builderSuffix: "in 15 years.",
    chunks: ["for", "the", "first", "time"],
    grammar: ["重要熟語", "前置詞"],
    explanation: "for the first time in + 期間 で「〜ぶりに」という意味の超頻出表現です。前置詞は for、序数なので定冠詞 the を使います。"
  },
  {
    id: 6,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "彼らの親たちは貧し過ぎて、彼らを学校にやることができないのだ。",
    enPrompt: "Their parents are too poor to ( ___ ) ( ___ ) ( ___ ) ( ___ ).",
    answer: "send / them / to / school",
    fullEn: "Their parents are too poor to send them to school.",
    choices: [
      "send / them / to / school",
      "go / them / to / school",
      "send / them / for / school",
      "take / them / at / school"
    ],
    builderPrefix: "Their parents are too poor to",
    builderSuffix: ".",
    chunks: ["send", "them", "to", "school"],
    grammar: ["不定詞", "too ~ to構文"],
    explanation: "too + 形容詞 + to do で「〜過ぎて…できない」。「（人）を学校にやる」は send 人 to school（本来の目的のため無冠詞）を使います。"
  },
  {
    id: 7,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "客室乗務員は私に毛布が必要かどうか尋ねた。",
    enPrompt: "The flight attendant ( ___ ) ( ___ ) ( ___ ) I needed a blanket.",
    answer: "asked / me / if",
    fullEn: "The flight attendant asked me if I needed a blanket.",
    choices: [
      "asked / me / if",
      "asked / me / that",
      "asked / to me / if",
      "told / me / if"
    ],
    builderPrefix: "The flight attendant",
    builderSuffix: "I needed a blanket.",
    chunks: ["asked", "me", "if"],
    grammar: ["間接話法", "接続詞 if"],
    explanation: "疑問詞のない疑問文を間接話法にする際は ask + 人 + if (whether) + S + V を使います。ask の後に前置詞 to は不要です。"
  },
  {
    id: 8,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "彼女は好きな音楽を聴きながら、新聞を読んでいた。",
    enPrompt: "She was reading the newspaper, ( ___ ).",
    answer: "listening to her favorite music",
    fullEn: "She was reading the newspaper, listening to her favorite music.",
    choices: ["listening to her favorite music", "listening her favorite music to", "to listening her favorite music", "listening to favorite her music"],
    builderPrefix: "She was reading the newspaper,",
    builderSuffix: ".",
    chunks: ["listening", "to", "her", "favorite", "music"],
    grammar: ["分詞構文", "付帯状況"],
    explanation: "「〜しながら」という付帯状況を表す分詞構文。主語 She が「聴く」という能動関係なので現在分詞 listening を使い、目的語をとるため to を続けます。"
  },
  {
    id: 9,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "私はバスで通学している。そのバスはしばしば雨で遅れる。",
    enPrompt: "I go to school by bus. ( ___ ) ( ___ ) ( ___ ) often ( ___ ) by rain.",
    answer: "The / bus / is / delayed",
    fullEn: "I go to school by bus. The bus is often delayed by rain.",
    choices: [
      "The / bus / is / delayed",
      "The / bus / is / delaying",
      "A / bus / is / delayed",
      "The / bus / has / delaying"
    ],
    builderPrefix: "I go to school by bus.",
    builderSuffix: "by rain.",
    chunks: ["The", "bus", "is", "often", "delayed"],
    grammar: ["受動態", "冠詞・情報構造"],
    explanation: "前の文で出た bus を指すので定冠詞 The を使います。delay は他動詞「〜を遅らせる」なので「遅れる」は受動態 be delayed にします。"
  },
  {
    id: 10,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "彼女は彼らに、その件はもう一度考え直してみるようにと提案した。",
    enPrompt: "She ( ___ ) ( ___ ) them ( ___ ) they ( ___ ) the matter once again.",
    answer: "suggested / to / that / consider",
    fullEn: "She suggested to them that they consider the matter once again.",
    choices: [
      "suggested / to / that / consider",
      "suggested / to / that / considered",
      "suggested / for / that / consider",
      "told / to / that / consider"
    ],
    builderPrefix: "She",
    builderSuffix: "the matter once again.",
    chunks: ["suggested", "to", "them", "that", "they", "consider"],
    grammar: ["仮定法現在", "重要動詞"],
    explanation: "suggest to 人 that S (should) + 動詞の原形。「人に〜と提案する」では必ず to 人 と前置詞 to を入れ、that節の動詞は原形 consider にします。"
  },
  {
    id: 11,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "とても寒い日に、彼女はたいてい湖でスケートをする。",
    enPrompt: "She usually skates on the lake ( ___ ).",
    answer: "on very cold days",
    fullEn: "She usually skates on the lake on very cold days.",
    choices: ["on very cold days", "on cold very days", "very on cold days", "on very days cold"],
    builderPrefix: "She usually skates on the lake",
    builderSuffix: ".",
    chunks: ["on", "very", "cold", "days"],
    grammar: ["副詞の位置", "基本語法"],
    explanation: "頻度を表す副詞 usually は一般動詞の前に置きます。形容詞の原級 cold を強める副詞は very（much は比較級などに使用）です。"
  },
  {
    id: 12,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "「あんなに長いこと歩いて、疲れたなあ。」「僕もだよ。」",
    enPrompt: '"I am tired after that long walk." "( ___ ) ( ___ ) ( ___ )."',
    answer: "So / am / I",
    fullEn: '"I am tired after that long walk." "So am I."',
    choices: [
      "So / am / I",
      "So / do / I",
      "So / I / am",
      "Neither / am / I"
    ],
    builderPrefix: '"I am tired after that long walk." "',
    builderSuffix: '."',
    chunks: ["So", "am", "I"],
    grammar: ["倒置", "同意表現"],
    explanation: "肯定文に対して「私もそうです」と同意するときは So + V + S の倒置。元の文が be動詞（am）なので So am I と受けます。"
  },
  {
    id: 13,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "私は父に「試合に勝ったよ」と言った。",
    enPrompt: "I said to my father, \"( ___ ).\"",
    answer: "I won the game",
    fullEn: 'I said to my father, "I won the game."',
    choices: ["I won the game", "Won I the game", "I the game won", "I game the won"],
    builderPrefix: "I said to my father, \"",
    builderSuffix: ".\"",
    chunks: ["I", "won", "the", "game"],
    grammar: ["話法・動詞", "語法"],
    explanation: "say to 人 で「人に〜と言う」。win は試合や賞を目的語にとり（win the game）、beat は対戦相手を目的語にとります。"
  },
  {
    id: 14,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "みんなに聞こえるように、もっと大きな声で話してくれませんか。",
    enPrompt: "Can you speak louder ( ___ )?",
    answer: "so that everyone can hear you",
    fullEn: "Can you speak louder so that everyone can hear you?",
    choices: ["so that everyone can hear you", "so everyone that can hear you", "that so everyone can hear you", "so that everyone hear can you"],
    builderPrefix: "Can you speak louder",
    builderSuffix: "?",
    chunks: ["so", "that", "everyone", "can", "hear", "you"],
    grammar: ["接続詞", "目的表現"],
    explanation: "so that S can ~ で「Sが〜できるように」という目的を表す接続詞。in order は後ろに節が続く場合 in order that（3語）が必要です。"
  },
  {
    id: 15,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "今日できることを明日に延ばすな。",
    enPrompt: "Never put off till tomorrow ( ___ ) ( ___ ) ( ___ ) ( ___ ) today.",
    answer: "what / you / can / do",
    fullEn: "Never put off till tomorrow what you can do today.",
    choices: [
      "what / you / can / do",
      "that / you / can / do",
      "what / can / you / do",
      "which / you / can / do"
    ],
    builderPrefix: "Never put off till tomorrow",
    builderSuffix: "today.",
    chunks: ["what", "you", "can", "do"],
    grammar: ["関係代名詞 what", "ことわざ"],
    explanation: "「〜すること」は先行詞を含む関係代名詞 what を使って what you can do（あなたができること）とします。疑問文ではないので S+V の語順です。"
  },
  {
    id: 16,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "アメリカは強い国だと言われている。",
    enPrompt: "The United States ( ___ ) ( ___ ) ( ___ ) ( ___ ) a powerful nation.",
    answer: "is / said / to / be",
    fullEn: "The United States is said to be a powerful nation.",
    choices: [
      "is / said / to / be",
      "are / said / to / be",
      "is / saying / to / be",
      "is / said / that / be"
    ],
    builderPrefix: "The United States",
    builderSuffix: "a powerful nation.",
    chunks: ["is", "said", "to", "be"],
    grammar: ["受動態", "伝聞構文"],
    explanation: "S is said to + 動詞の原形 で「Sは〜だと言われている」。The United States は s がついていますが1つの国名なので単数扱い（is）になります。"
  },
  {
    id: 17,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "少し気分がすぐれなかったにもかかわらず、私は授業に出た。",
    enPrompt: "I went to class ( ___ ) ( ___ ) ( ___ ) ( ___ ) a little sick.",
    answer: "in / spite / of / feeling",
    fullEn: "I went to class in spite of feeling a little sick.",
    choices: [
      "in / spite / of / feeling",
      "in / spite / of / felt",
      "despite / of / feeling / being",
      "in / spite / that / feeling"
    ],
    builderPrefix: "I went to class",
    builderSuffix: "a little sick.",
    chunks: ["in", "spite", "of", "feeling"],
    grammar: ["前置詞句", "動名詞"],
    explanation: "in spite of + 名詞/動名詞 で「〜にもかかわらず」。前置詞 of の後ろなので動詞 feel は動名詞 feeling にします。"
  },
  {
    id: 18,
    section: 1,
    sectionLabel: "1. 空所補充",
    ja: "健康を当然であると思うことは簡単だ。",
    enPrompt: "( ___ ) easy ( ___ ) ( ___ ) your health for granted.",
    answer: "It's / to / take",
    fullEn: "It's easy to take your health for granted.",
    choices: [
      "It's / to / take",
      "That's / to / take",
      "It's / to / have",
      "It's / for / taking"
    ],
    builderPrefix: "",
    builderSuffix: "your health for granted.",
    chunks: ["It's", "easy", "to", "take"],
    grammar: ["形式主語 It", "重要熟語"],
    explanation: "It is + 形容詞 + to do（〜することは…だ）の形式主語構文と、take ~ for granted（〜を当然と思う）の重要熟語の組み合わせです。"
  },

  // ================= SECTION 2: 語句整序 (19〜36) =================
  {
    id: 19,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "自由な時間が持てるなら、私は幸せだ。",
    enPrompt: "( ___ ), I'm happy.",
    answer: "As long as I have free time",
    fullEn: "As long as I have free time, I'm happy.",
    choices: [
      "As long as I have free time",
      "As far as I have free time",
      "Long as I have as free time",
      "As long as free time I have"
    ],
    builderPrefix: "",
    builderSuffix: ", I'm happy.",
    chunks: ["As", "long", "as", "I", "have", "free", "time"],
    grammar: ["接続詞", "条件表現"],
    explanation: "as long as + S + V で「〜しさえすれば / 〜する限り（条件）」。as far as（〜の範囲で）と混同しないようにしましょう。"
  },
  {
    id: 20,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "これまでにコンピューターを直してもらったことがあるかと、ピーターは私に聞いた。",
    enPrompt: "Peter ( ___ ) my computer repaired.",
    answer: "asked me if I had ever had",
    fullEn: "Peter asked me if I had ever had my computer repaired.",
    choices: [
      "asked me if I had ever had",
      "asked me if had I ever had",
      "asked if me I had ever had",
      "asked me if I have ever had"
    ],
    builderPrefix: "Peter",
    builderSuffix: "my computer repaired.",
    chunks: ["asked", "me", "if", "I", "had ever", "had"],
    grammar: ["間接話法", "過去完了", "使役 have"],
    explanation: "ask me if + S + V。主節が過去（asked）なので時制の一致で現在完了が過去完了（had ever had）に。後半は have + O + 過去分詞「Oを〜してもらう」です。"
  },
  {
    id: 21,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "彼はとても緊張するので人前でスピーチをしたがらない。",
    enPrompt: "He gets ( ___ ) to make speeches in public.",
    answer: "so nervous that he doesn't want",
    fullEn: "He gets so nervous that he doesn't want to make speeches in public.",
    choices: [
      "so nervous that he doesn't want",
      "so that nervous he doesn't want",
      "nervous so that he doesn't want",
      "so nervous he doesn't want that"
    ],
    builderPrefix: "He gets",
    builderSuffix: "to make speeches in public.",
    chunks: ["so", "nervous", "that", "he", "doesn't", "want"],
    grammar: ["so ~ that構文", "結果表現"],
    explanation: "so + 形容詞 + that + S + V で「とても〜なので…だ」。get nervous（緊張する）の nervous の直前に so を置きます。"
  },
  {
    id: 22,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "歩きながら携帯を使っている人が多いことにいちばん驚きました。",
    enPrompt: "What surprised me most is ( ___ ).",
    answer: "many people use their cell phones while walking",
    fullEn: "What surprised me most is many people use their cell phones while walking.",
    choices: [
      "many people use their cell phones while walking",
      "while walking many people use their cell phones",
      "many people walking while use their cell phones",
      "use their cell phones while many people walking"
    ],
    builderPrefix: "What surprised me most is",
    builderSuffix: ".",
    chunks: ["many", "people", "use", "their", "cell phones", "while", "walking"],
    grammar: ["接続詞 + 分詞", "関係代名詞 what"],
    explanation: "is の後ろに（that節のthat省略の形で）S+V が続きます。while walking は while they are walking の主語＋be動詞が省略された「〜しながら」の形です。"
  },
  {
    id: 23,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "すぐに行ってはどうかと言った。",
    enPrompt: "( ___ ) right away.",
    answer: "I suggested that we go",
    fullEn: "I suggested that we go right away.",
    choices: [
      "I suggested that we go",
      "I suggested that we went",
      "I suggested we that go",
      "That we go I suggested"
    ],
    builderPrefix: "",
    builderSuffix: "right away.",
    chunks: ["I", "suggested", "that", "we", "go"],
    grammar: ["仮定法現在", "重要動詞"],
    explanation: "suggest + that + S + (should) 動詞の原形。「すぐに行くこと」を提案しているので、主節が過去でも that節内は原形 go を用います。"
  },
  {
    id: 24,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "何が起ころうとも、あなたが自分の義務だと信じることをしなさい。",
    enPrompt: "( ___ ), do what you believe to be your duty.",
    answer: "Whatever may happen",
    fullEn: "Whatever may happen, do what you believe to be your duty.",
    choices: [
      "Whatever may happen",
      "Whatever happen may",
      "May whatever happen",
      "Happen whatever may"
    ],
    builderPrefix: "",
    builderSuffix: ", do what you believe to be your duty.",
    chunks: ["Whatever", "may", "happen"],
    grammar: ["複合関係詞", "譲歩"],
    explanation: "Whatever + (S) + may + V で「何が〜しようとも」（= No matter what may happen）。譲歩の複合関係代名詞の定番表現です。"
  },
  {
    id: 25,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "君が戻って来るまでには、すべて準備が整っているだろう。",
    enPrompt: "Everything will be ready ( ___ ).",
    answer: "by the time you get back",
    fullEn: "Everything will be ready by the time you get back.",
    choices: [
      "by the time you get back",
      "by the time you will get back",
      "the time by you get back",
      "by you get back the time"
    ],
    builderPrefix: "Everything will be ready",
    builderSuffix: ".",
    chunks: ["by", "the", "time", "you", "get", "back"],
    grammar: ["接続詞", "時・条件の副詞節"],
    explanation: "by the time + S + V で「〜するまでには」。時を表す副詞節なので、未来のことでも現在形（get back）を使います。"
  },
  {
    id: 26,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "日本の昔話を英語で読んでみると、とてもおもしろいです。",
    enPrompt: "I ( ___ ) old Japanese folk tales in English.",
    answer: "found it very interesting to read",
    fullEn: "I found it very interesting to read old Japanese folk tales in English.",
    choices: [
      "found it very interesting to read",
      "found very interesting it to read",
      "found it to read very interesting",
      "it found very interesting to read"
    ],
    builderPrefix: "I",
    builderSuffix: "old Japanese folk tales in English.",
    chunks: ["found", "it", "very", "interesting", "to", "read"],
    grammar: ["形式目的語 it", "第5文型 SVOC"],
    explanation: "find + it(形式目的語) + C(very interesting) + to do(真の目的語) で「〜することが…だとわかる」。語順が超頻出です。"
  },
  {
    id: 27,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "エマは私に、前日の夜に私に電話したと言った。",
    enPrompt: "Emma told me ( ___ ) the previous night.",
    answer: "that she had called me",
    fullEn: "Emma told me that she had called me the previous night.",
    choices: [
      "that she had called me",
      "that had she called me",
      "she that had called me",
      "that she called had me"
    ],
    builderPrefix: "Emma told me",
    builderSuffix: "the previous night.",
    chunks: ["that", "she", "had", "called", "me"],
    grammar: ["間接話法", "過去完了"],
    explanation: "言った（told：過去）時点よりさらに前の出来事（前日の夜に電話した）なので、過去完了形 had called を使います。"
  },
  {
    id: 28,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "彼とは半年ぶりに会った。",
    enPrompt: "I saw him ( ___ ).",
    answer: "for the first time in six months",
    fullEn: "I saw him for the first time in six months.",
    choices: [
      "for the first time in six months",
      "in the first time for six months",
      "for first the time in six months",
      "for the time first in six months"
    ],
    builderPrefix: "I saw him",
    builderSuffix: ".",
    chunks: ["for", "the", "first", "time", "in", "six", "months"],
    grammar: ["重要熟語", "前置詞"],
    explanation: "for the first time in + 期間 で「〜ぶりに」。for と in の位置を逆にしないようしっかり定着させましょう。"
  },
  {
    id: 29,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "警察に止められた時、テッドは酔っていた。",
    enPrompt: "Ted ( ___ ) by the police.",
    answer: "was drunk when he was stopped",
    fullEn: "Ted was drunk when he was stopped by the police.",
    choices: [
      "was drunk when he was stopped",
      "was stopped when he was drunk",
      "drunk was when he was stopped",
      "was drunk when was he stopped"
    ],
    builderPrefix: "Ted",
    builderSuffix: "by the police.",
    chunks: ["was", "drunk", "when", "he", "was", "stopped"],
    grammar: ["受動態", "接続詞 when"],
    explanation: "後ろに by the police があるので、直前に受動態 was stopped が来ます。主節は Ted was drunk（酔っていた）です。"
  },
  {
    id: 30,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "日本料理が海外で人気だと言われている。",
    enPrompt: "( ___ ) popular abroad.",
    answer: "They say that Japanese dishes are",
    fullEn: "They say that Japanese dishes are popular abroad.",
    choices: [
      "They say that Japanese dishes are",
      "They say Japanese dishes that are",
      "That they say Japanese dishes are",
      "Japanese dishes say that they are"
    ],
    builderPrefix: "",
    builderSuffix: "popular abroad.",
    chunks: ["They", "say", "that", "Japanese", "dishes", "are"],
    grammar: ["伝聞構文", "一般の they"],
    explanation: "They say that S + V で「（世間の人々は）〜だと言う → 〜だと言われている」。It is said that ~ と同じ意味になります。"
  },
  {
    id: 31,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "資金不足のため、私は海外旅行に行けなかった。",
    enPrompt: "I couldn't travel abroad ( ___ ).",
    answer: "because of a lack of funds",
    fullEn: "I couldn't travel abroad because of a lack of funds.",
    choices: [
      "because of a lack of funds",
      "because a lack of funds of",
      "of a lack because of funds",
      "because of lack a of funds"
    ],
    builderPrefix: "I couldn't travel abroad",
    builderSuffix: ".",
    chunks: ["because", "of", "a", "lack", "of", "funds"],
    grammar: ["前置詞句", "理由表現"],
    explanation: "because of + 名詞句「〜のため」と a lack of + 名詞「〜の不足」を組み合わせた表現です。"
  },
  {
    id: 32,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "彼は当然みんながその提案に同意するものと思っていた。",
    enPrompt: "He ( ___ ) everyone would agree to the suggestion.",
    answer: "took it for granted that",
    fullEn: "He took it for granted that everyone would agree to the suggestion.",
    choices: [
      "took it for granted that",
      "took for granted it that",
      "took that it for granted",
      "for granted took it that"
    ],
    builderPrefix: "He",
    builderSuffix: "everyone would agree to the suggestion.",
    chunks: ["took", "it", "for", "granted", "that"],
    grammar: ["形式目的語 it", "重要熟語"],
    explanation: "take it for granted that S + V で「〜ということを当然と思う」。that節が長いので形式目的語 it を置きます。"
  },
  {
    id: 33,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "私は彼に元気にしていたかどうか尋ねた。",
    enPrompt: "I ( ___ ) good.",
    answer: "asked him if he had been",
    fullEn: "I asked him if he had been good.",
    choices: [
      "asked him if he had been",
      "asked him if had he been",
      "asked if him he had been",
      "asked him he if had been"
    ],
    builderPrefix: "I",
    builderSuffix: "good.",
    chunks: ["asked", "him", "if", "he", "had", "been"],
    grammar: ["間接話法", "過去完了"],
    explanation: "ask + 人 + if + S + V。尋ねた時点（過去）までの様子なので過去完了形 had been を使います。"
  },
  {
    id: 34,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "ジョンの支援のおかげで、私は締め切りに間に合うことができた。",
    enPrompt: "( ___ ), I was able to meet the deadline.",
    answer: "Thanks to John's assistance",
    fullEn: "Thanks to John's assistance, I was able to meet the deadline.",
    choices: [
      "Thanks to John's assistance",
      "Thanks for John's assistance",
      "To thanks John's assistance",
      "John's assistance thanks to"
    ],
    builderPrefix: "",
    builderSuffix: ", I was able to meet the deadline.",
    chunks: ["Thanks", "to", "John's", "assistance"],
    grammar: ["前置詞句", "理由表現"],
    explanation: "Thanks to + 名詞 で「〜のおかげで」。Thanks for（〜をありがとう）と区別しましょう。meet the deadline（締め切りに間に合う）も重要です。"
  },
  {
    id: 35,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "彼がまだ到着していないのは変だと思います。",
    enPrompt: "I ( ___ ) yet.",
    answer: "find it strange that he hasn't arrived",
    fullEn: "I find it strange that he hasn't arrived yet.",
    choices: [
      "find it strange that he hasn't arrived",
      "find strange it that he hasn't arrived",
      "find that it strange he hasn't arrived",
      "find it strange he that hasn't arrived"
    ],
    builderPrefix: "I",
    builderSuffix: "yet.",
    chunks: ["find", "it", "strange", "that", "he", "hasn't", "arrived"],
    grammar: ["形式目的語 it", "第5文型 SVOC"],
    explanation: "find + it(形式目的語) + 形容詞(strange) + that節(真の目的語) で「〜ということは奇妙だと思う」。"
  },
  {
    id: 36,
    section: 2,
    sectionLabel: "2. 語句整序",
    ja: "私たちは情報化時代と呼ばれる時代に生きています。",
    enPrompt: "We ( ___ ) the Information Age.",
    answer: "are living in what is called",
    fullEn: "We are living in what is called the Information Age.",
    choices: [
      "are living in what is called",
      "are living what in is called",
      "living are in what is called",
      "are living in is what called"
    ],
    builderPrefix: "We",
    builderSuffix: "the Information Age.",
    chunks: ["are", "living", "in", "what", "is", "called"],
    grammar: ["関係代名詞 what", "慣用表現"],
    explanation: "what is called ~ で「いわゆる〜 / 〜と呼ばれるもの」。live in の前置詞 in を忘れないようにしましょう。"
  },

  // ================= SECTION 3: 下線部補充 (37〜53) =================
  {
    id: 37,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "ねえ、急いで! 電車が来たよ!",
    enPrompt: "Hey, hurry up! ( ___ )!",
    answer: "Here comes the train",
    fullEn: "Hey, hurry up! Here comes the train!",
    choices: [
      "Here comes the train",
      "Here the train comes",
      "Here is come the train",
      "There comes a train here"
    ],
    builderPrefix: "Hey, hurry up!",
    builderSuffix: "!",
    chunks: ["Here", "comes", "the train"],
    grammar: ["倒置", "Here/There構文"],
    explanation: "Here / There が文頭に来ると、主語が名詞の場合は「Here + 動詞 + 主語（倒置）」になります（代名詞なら Here it comes）。"
  },
  {
    id: 38,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "残念ながら、登山者の中にはごみを持ち帰らない人もいる。",
    enPrompt: "Unfortunately, ( ___ ) home.",
    answer: "some climbers don't take their trash",
    fullEn: "Unfortunately, some climbers don't take their trash home.",
    choices: [
      "some climbers don't take their trash",
      "any climbers don't take their trash",
      "some climbers aren't taking trash",
      "not all climber takes their trash"
    ],
    builderPrefix: "Unfortunately,",
    builderSuffix: "home.",
    chunks: ["some climbers", "don't take", "their trash"],
    grammar: ["否定文", "語法"],
    explanation: "「〜の中には…しない人もいる」は some + 複数名詞 + don't ~ で表します。take ~ home で「〜を持ち帰る」。"
  },
  {
    id: 39,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "メアリーは午後7時までに上司にメールを送ることになっていた。",
    enPrompt: "Mary ( ___ ) her boss by 7:00 p.m.",
    answer: "was supposed to send an email to",
    fullEn: "Mary was supposed to send an email to her boss by 7:00 p.m.",
    choices: [
      "was supposed to send an email to",
      "supposed to send an email to",
      "was supposed sending an email to",
      "was supposed to send an email for"
    ],
    builderPrefix: "Mary",
    builderSuffix: "her boss by 7:00 p.m.",
    chunks: ["was supposed to", "send", "an email", "to"],
    grammar: ["重要熟語", "be supposed to"],
    explanation: "be supposed to + 動詞の原形 で「〜することになっている（予定・義務）」。send A to B で「BにAを送る」。"
  },
  {
    id: 40,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "私がお風呂に入っている間にソフィアが電話をくれた。",
    enPrompt: "Sophia called me ( ___ ).",
    answer: "while I was taking a bath",
    fullEn: "Sophia called me while I was taking a bath.",
    choices: [
      "while I was taking a bath",
      "during I was taking a bath",
      "while I took a bath",
      "during taking a bath"
    ],
    builderPrefix: "Sophia called me",
    builderSuffix: ".",
    chunks: ["while", "I was", "taking a bath"],
    grammar: ["接続詞 while", "過去進行形"],
    explanation: "後ろに S+V が続く「〜している間に」は接続詞 while を使います（during は前置詞なので不可）。「お風呂に入っていた」は過去進行形。"
  },
  {
    id: 41,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "彼は野球部の一員だそうだ。",
    enPrompt: "( ___ ) of the baseball team.",
    answer: "I hear (that) he is a member",
    fullEn: "I hear (that) he is a member of the baseball team.",
    choices: [
      "I hear (that) he is a member",
      "I am heard (that) he is a member",
      "I listen (that) he is a member",
      "It hears (that) he is a member"
    ],
    builderPrefix: "",
    builderSuffix: "of the baseball team.",
    chunks: ["I hear", "that", "he is", "a member"],
    grammar: ["伝聞構文", "現在形"],
    explanation: "I hear (that) S + V で「〜だそうだ（伝聞）」。現在形で「そう聞いている」という情報保持を表します。"
  },
  {
    id: 42,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "このジャケットを試着したいのですが。",
    enPrompt: "( ___ ) on.",
    answer: "I'd like to try this jacket",
    fullEn: "I'd like to try this jacket on.",
    choices: [
      "I'd like to try this jacket",
      "I like trying this jacket",
      "I'd like to wear this jacket",
      "I'd like trying this jacket"
    ],
    builderPrefix: "",
    builderSuffix: "on.",
    chunks: ["I'd like to", "try", "this jacket"],
    grammar: ["重要熟語", "丁寧表現"],
    explanation: "I'd like to do で「〜したいのですが」。try ~ on で「〜を試着する」という句動詞です。"
  },
  {
    id: 43,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "彼女はコーヒーを飲みながら、新聞を読んでいた。",
    enPrompt: "She was ( ___ ).",
    answer: "reading the newspaper, drinking coffee",
    fullEn: "She was reading the newspaper, drinking coffee.",
    choices: [
      "reading the newspaper, drinking coffee",
      "reading the newspaper, drunk coffee",
      "read the newspaper, drinking coffee",
      "reading the newspaper, to drink coffee"
    ],
    builderPrefix: "She was",
    builderSuffix: ".",
    chunks: ["reading", "the newspaper,", "drinking", "coffee"],
    grammar: ["分詞構文", "付帯状況"],
    explanation: "主節「新聞を読んでいた」に、付帯状況の分詞構文「, drinking coffee（コーヒーを飲みながら）」を続けます。"
  },
  {
    id: 44,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "その俳優はイギリスに移住すると言われている。",
    enPrompt: "( ___ ) to Britain.",
    answer: "They say that the actor is moving",
    fullEn: "They say that the actor is moving to Britain.",
    choices: [
      "They say that the actor is moving",
      "They are said that the actor moves",
      "It says that the actor is moving",
      "They say what the actor is moving"
    ],
    builderPrefix: "",
    builderSuffix: "to Britain.",
    chunks: ["They say", "that", "the actor", "is moving"],
    grammar: ["伝聞構文", "現在進行形(予定)"],
    explanation: "They say that ~ で「〜と言われている」。確定した近未来の予定（移住することになっている）は現在進行形 is moving で表します。"
  },
  {
    id: 45,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "彼女が茶道を習うのは、主に日本の文化が好きだからです。",
    enPrompt: "She learns tea ceremony ( ___ ).",
    answer: "mainly because she likes Japanese culture",
    fullEn: "She learns tea ceremony mainly because she likes Japanese culture.",
    choices: [
      "mainly because she likes Japanese culture",
      "mainly because of she likes Japanese culture",
      "because mainly she likes Japanese culture",
      "mostly because of she likes Japanese culture"
    ],
    builderPrefix: "She learns tea ceremony",
    builderSuffix: ".",
    chunks: ["mainly", "because", "she likes", "Japanese culture"],
    grammar: ["接続詞 because", "修飾語の位置"],
    explanation: "「主に〜だから」は副詞 mainly を接続詞 because の直前に置いて mainly because + S + V とします。"
  },
  {
    id: 46,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "庭にある木が見える? あれは私のおじいさんが植えたの。",
    enPrompt: "Do you see the tree in the yard? It ( ___ ).",
    answer: "was planted by my grandfather",
    fullEn: "Do you see the tree in the yard? It was planted by my grandfather.",
    choices: [
      "was planted by my grandfather",
      "planted by my grandfather",
      "is planted by my grandfather",
      "was planting by my grandfather"
    ],
    builderPrefix: "Do you see the tree in the yard? It",
    builderSuffix: ".",
    chunks: ["was planted", "by", "my grandfather"],
    grammar: ["受動態", "過去形"],
    explanation: "主語 It (= the tree) は「植えられた」側なので過去の受動態 was planted by ~ にします。"
  },
  {
    id: 47,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "その知らせに驚いて、彼女は何も言えなかった。",
    enPrompt: "( ___ ), she couldn't say anything.",
    answer: "Surprised at the news",
    fullEn: "Surprised at the news, she couldn't say anything.",
    choices: [
      "Surprised at the news",
      "Surprising at the news",
      "To surprise at the news",
      "Being surprising at the news"
    ],
    builderPrefix: "",
    builderSuffix: ", she couldn't say anything.",
    chunks: ["Surprised", "at", "the news"],
    grammar: ["分詞構文", "過去分詞"],
    explanation: "「〜に驚く」は be surprised at ~。分詞構文にすると Being が省略され、過去分詞から始まる Surprised at the news になります。"
  },
  {
    id: 48,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "父は翌朝5キロ走るつもりだと言った。",
    enPrompt: "My father ( ___ ) run five kilometers the next morning.",
    answer: "said that he was going to",
    fullEn: "My father said that he was going to run five kilometers the next morning.",
    choices: [
      "said that he was going to",
      "said that he is going to",
      "told that he was going to",
      "said to that he was going to"
    ],
    builderPrefix: "My father",
    builderSuffix: "run five kilometers the next morning.",
    chunks: ["said", "that", "he", "was going to"],
    grammar: ["間接話法", "時制の一致"],
    explanation: "主節が過去形 said なので、that節の be going to も時制の一致で過去形 was going to にします。tell は直後に人が必要なので不可。"
  },
  {
    id: 49,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "ティムが自転車に乗り始めたのは、1つにはお金を節約したかったからです。",
    enPrompt: "Tim started riding a bike ( ___ ).",
    answer: "partly because he wanted to save money",
    fullEn: "Tim started riding a bike partly because he wanted to save money.",
    choices: [
      "partly because he wanted to save money",
      "partly because of he wanted to save money",
      "because partly he wanted to save money",
      "one because he wanted to save money"
    ],
    builderPrefix: "Tim started riding a bike",
    builderSuffix: ".",
    chunks: ["partly", "because", "he wanted to", "save money"],
    grammar: ["接続詞 because", "理由表現"],
    explanation: "「1つには〜だから（部分的な理由）」は partly because + S + V。because の直前に副詞 partly を置きます。"
  },
  {
    id: 50,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "コーチは私に朝練をしてはどうかと言った。",
    enPrompt: "( ___ ) in the early morning.",
    answer: "My coach suggested (that) I practice",
    fullEn: "My coach suggested (that) I practice in the early morning.",
    choices: [
      "My coach suggested (that) I practice",
      "My coach suggested me to practice",
      "My coach suggested (that) I practiced",
      "My coach suggested (that) I practicing"
    ],
    builderPrefix: "",
    builderSuffix: "in the early morning.",
    chunks: ["My coach", "suggested", "that", "I", "practice"],
    grammar: ["仮定法現在", "重要動詞"],
    explanation: "定番の suggest + (that) + S + 原形！主節が過去でも動詞は原形 practice。suggest me to do にしてしまうミスに注意！"
  },
  {
    id: 51,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "1時間後に戻ります。",
    enPrompt: "I ( ___ ).",
    answer: "will be back in an hour",
    fullEn: "I will be back in an hour.",
    choices: [
      "will be back in an hour",
      "will be back after an hour",
      "will back in an hour",
      "am back for an hour"
    ],
    builderPrefix: "I",
    builderSuffix: ".",
    chunks: ["will", "be back", "in", "an hour"],
    grammar: ["前置詞 in", "未来表現"],
    explanation: "現在を起点に「〜後に（経過して）」と言うときは前置詞 in（in an hour）を使います。また back は副詞なので be動詞が必要です。"
  },
  {
    id: 52,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "そのような情報は責任を持って取り扱う必要がある。",
    enPrompt: "( ___ ) responsibly.",
    answer: "Such information needs to be handled",
    fullEn: "Such information needs to be handled responsibly.",
    choices: [
      "Such information needs to be handled",
      "Such an information needs to be handled",
      "Such information needs to handle",
      "Such informations need to be handled"
    ],
    builderPrefix: "",
    builderSuffix: "responsibly.",
    chunks: ["Such information", "needs", "to be handled"],
    grammar: ["不可算名詞", "不定詞の受動態"],
    explanation: "information は不可算名詞（a や s をつけない）。「取り扱われる必要がある」なので不定詞の受動態 needs to be handled にします。"
  },
  {
    id: 53,
    section: 3,
    sectionLabel: "3. 下線部補充",
    ja: "私が友達と電話でしゃべっている間に、父は出て行ってしまった。",
    enPrompt: "My father left while I ( ___ ) on the phone.",
    answer: "was talking with my friend",
    fullEn: "My father left while I was talking with my friend on the phone.",
    choices: [
      "was talking with my friend",
      "talked to my friend",
      "am talking with my friend",
      "was speaking my friend"
    ],
    builderPrefix: "My father left while I",
    builderSuffix: "on the phone.",
    chunks: ["was talking", "with", "my friend"],
    grammar: ["過去進行形", "接続詞 while"],
    explanation: "主節が過去（left）で「電話で話している最中に」なので過去進行形 was talking with my friend を使います。"
  },

  // ================= SECTION 4: 和文英訳 (54〜70) =================
  {
    id: 54,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "このイスは座り心地が良い。",
    enPrompt: "このイスは座り心地が良い。",
    answer: "This chair is comfortable to sit on.",
    fullEn: "This chair is comfortable to sit on.",
    choices: [
      "This chair is comfortable to sit on.",
      "This chair is comfortable to sit.",
      "This chair is comfortable to sit on it.",
      "This chair is comfortably to sit on."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["This chair", "is", "comfortable", "to sit on."],
    grammar: ["不定詞(副詞的用法)", "前置詞の残留"],
    explanation: "sit は自動詞なので「イスに座る」は sit on the chair。主語が This chair のため、最後の前置詞 on を残し、it は付けません。"
  },
  {
    id: 55,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "彼はおじさんが前日にそこに到着したと言った。",
    enPrompt: "彼はおじさんが前日にそこに到着したと言った。",
    answer: "He said that his uncle had arrived there the day before.",
    fullEn: "He said that his uncle had arrived there the day before.",
    choices: [
      "He said that his uncle had arrived there the day before.",
      "He said that his uncle arrived there yesterday.",
      "He told that his uncle had arrived there the day before.",
      "He said that his uncle had arrived to there the day before."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["He said", "that", "his uncle", "had arrived there", "the day before."],
    grammar: ["間接話法", "過去完了"],
    explanation: "間接話法では yesterday → the day before、過去形 → 過去完了形（had arrived）に転換します。there は副詞なので前置詞 to は不要。"
  },
  {
    id: 56,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "ボランティア活動をするのは、1つには新しい人と会うのが好きだからです。",
    enPrompt: "ボランティア活動をするのは、1つには新しい人と会うのが好きだからです。",
    answer: "I do volunteer work partly because I like meeting new people.",
    fullEn: "I do volunteer work partly because I like meeting new people.",
    choices: [
      "I do volunteer work partly because I like meeting new people.",
      "I do volunteer work partly because of I like meeting new people.",
      "I make volunteer work partly because I like meeting new people.",
      "I do volunteer work because partly I like meeting new people."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["I do", "volunteer work", "partly because", "I like meeting", "new people."],
    grammar: ["接続詞 because", "動名詞"],
    explanation: "「ボランティア活動をする」は do volunteer work。「1つには〜だから」は partly because + S + V です。"
  },
  {
    id: 57,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "旅は自分とは何者かを考える機会になる。",
    enPrompt: "旅は自分とは何者かを考える機会になる。",
    answer: "Travel gives us the opportunity to think about who and what we are.",
    fullEn: "Travel gives us the opportunity to think about who and what we are.",
    choices: [
      "Travel gives us the opportunity to think about who and what we are.",
      "Travel gives us the opportunity to think about who and what are we.",
      "Travel gives to us the opportunity thinking about who and what we are.",
      "Travel gives us the opportunity to think who and what we are."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["Travel gives us", "the opportunity", "to think about", "who and what", "we are."],
    grammar: ["無生物主語", "間接疑問文"],
    explanation: "give 人 the opportunity to do「人に〜する機会を与える」。who and what we are（私たちが誰で何者か）は間接疑問文なので S+V の語順。"
  },
  {
    id: 58,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "祖父はよく、人は健康を失って初めてそのありがたさを知るものだと言っていました。",
    enPrompt: "祖父はよく、人は健康を失って初めてそのありがたさを知るものだと言っていました。",
    answer: "My grandfather would often say (that) it is not until you lose your health that you realize its value.",
    fullEn: "My grandfather would often say (that) it is not until you lose your health that you realize its value.",
    choices: [
      "My grandfather would often say (that) it is not until you lose your health that you realize its value.",
      "My grandfather would often say (that) it is until not you lose your health that you realize its value.",
      "My grandfather would often say (that) it is not until you will lose your health that you realize its value.",
      "My grandfather would often say (that) not until you lose your health that you realize its value."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["My grandfather", "would often say", "that it is not until", "you lose your health", "that you realize its value."],
    grammar: ["強調構文", "not until構文", "助動詞 would"],
    explanation: "would often V「よく〜したものだ」＋ It is not until A that B「Aして初めてBする」の強調構文。普遍的真理なのでthat節内は現在形です。"
  },
  {
    id: 59,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "私は彼に疲れているかどうか尋ねた。",
    enPrompt: "私は彼に疲れているかどうか尋ねた。",
    answer: "I asked him if he was tired.",
    fullEn: "I asked him if he was tired.",
    choices: [
      "I asked him if he was tired.",
      "I asked him if was he tired.",
      "I asked him that he was tired.",
      "I asked to him if he was tired."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["I", "asked him", "if", "he was tired."],
    grammar: ["間接話法", "接続詞 if"],
    explanation: "ask + 人 + if + S + V。主節が過去形 asked なので、if節の中も時制の一致で過去形 was tired にします。"
  },
  {
    id: 60,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "あなたのおかげで別の仕事が見つかりました。",
    enPrompt: "あなたのおかげで別の仕事が見つかりました。",
    answer: "Thanks to you, I found another job.",
    fullEn: "Thanks to you, I found another job.",
    choices: [
      "Thanks to you, I found another job.",
      "Thanks for you, I found another job.",
      "Thanks to you, I found other job.",
      "Because of thank you, I found another job."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["Thanks to you,", "I found", "another job."],
    grammar: ["前置詞句", "代名詞 another"],
    explanation: "Thanks to ~「〜のおかげで」。「別の1つの仕事」は単数名詞なので other ではなく another job にします。"
  },
  {
    id: 61,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "私の知る限りでは、彼はいい人です。",
    enPrompt: "私の知る限りでは、彼はいい人です。",
    answer: "As far as I know, he is a good guy.",
    fullEn: "As far as I know, he is a good guy.",
    choices: [
      "As far as I know, he is a good guy.",
      "As long as I know, he is a good guy.",
      "So far as I am knowing, he is a good guy.",
      "As far as knowing, he is a good guy."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["As far as", "I know,", "he is", "a good guy."],
    grammar: ["重要熟語", "as far as"],
    explanation: "As far as I know で「私の知る限りでは（知識・範囲の限界）」。条件を表す As long as との違いを確実に押さえましょう。"
  },
  {
    id: 62,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "日本料理が海外で人気だと言われている。",
    enPrompt: "日本料理が海外で人気だと言われている。",
    answer: "It is said (that) Japanese dishes are popular abroad.",
    fullEn: "It is said (that) Japanese dishes are popular abroad.",
    choices: [
      "It is said (that) Japanese dishes are popular abroad.",
      "It says (that) Japanese dishes are popular abroad.",
      "It is said (that) Japanese dishes are popular in abroad.",
      "That is said Japanese dishes are popular abroad."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["It is said", "that", "Japanese dishes", "are popular", "abroad."],
    grammar: ["伝聞構文", "形式主語 It"],
    explanation: "It is said that S + V「〜だと言われている」。abroad は副詞なので前置詞 in は不要です。"
  },
  {
    id: 63,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "彼は目を閉じてソファに座っていた。",
    enPrompt: "彼は目を閉じてソファに座っていた。",
    answer: "He was sitting on the sofa with his eyes closed.",
    fullEn: "He was sitting on the sofa with his eyes closed.",
    choices: [
      "He was sitting on the sofa with his eyes closed.",
      "He was sitting on the sofa with his eyes closing.",
      "He was seating on the sofa with his eyes closed.",
      "He was sitting on the sofa by his eyes closed."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["He was sitting", "on the sofa", "with", "his eyes", "closed."],
    grammar: ["付帯状況の with", "過去分詞"],
    explanation: "with + O + C（付帯状況のwith）。目は「閉じられる」受動の関係なので過去分詞 closed を使います（closingは不可）。"
  },
  {
    id: 64,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "私はサムに、スコットランドへの旅行中の天気はどうだったかと尋ねた。",
    enPrompt: "私はサムに、スコットランドへの旅行中の天気はどうだったかと尋ねた。",
    answer: "I asked Sam what the weather had been like during his trip to Scotland.",
    fullEn: "I asked Sam what the weather had been like during his trip to Scotland.",
    choices: [
      "I asked Sam what the weather had been like during his trip to Scotland.",
      "I asked Sam how the weather had been like during his trip to Scotland.",
      "I asked Sam what had the weather been like during his trip to Scotland.",
      "I asked Sam what the weather had been like while his trip to Scotland."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["I asked Sam", "what the weather", "had been like", "during his trip", "to Scotland."],
    grammar: ["間接疑問文", "過去完了", "what ~ like"],
    explanation: "「天気はどうだったか」は what ~ be like（how には like をつけない）。間接疑問なので語順は what + S + V。名詞の前は during を使います。"
  },
  {
    id: 65,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "「誰にそのお話を読んで聞かせてあげるのですか。」「私の子どもたちにです。」",
    enPrompt: "「誰にそのお話を読んで聞かせてあげるのですか。」「私の子どもたちにです。」",
    answer: '"Who are you going to read that story to?" "I\'m going to read it to my children."',
    fullEn: '"Who are you going to read that story to?" "I\'m going to read it to my children."',
    choices: [
      '"Who are you going to read that story to?" "I\'m going to read it to my children."',
      '"Who are you going to read that story?" "I\'m going to read it my children."',
      '"Who are you going to read that story to?" "I\'m going to read to my children it."',
      '"Who do you going to read that story to?" "I\'m going to read it to my children."'
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ['"Who are you going to', "read that story", 'to?"', '"I\'m going to', "read it", 'to my children."'],
    grammar: ["第4文型の書き換え", "疑問文"],
    explanation: "read A to B「BにAを読んであげる」（相手が必要な動詞なので前置詞は to）。疑問詞 Who を使うと文末に to が残ります。"
  },
  {
    id: 66,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "どんなに忙しくても、必ず少なくとも6時間は睡眠を取るべきだ。",
    enPrompt: "どんなに忙しくても、必ず少なくとも6時間は睡眠を取るべきだ。",
    answer: "However busy you are, you should never fail to have at least six hours of sleep.",
    fullEn: "However busy you are, you should never fail to have at least six hours of sleep.",
    choices: [
      "However busy you are, you should never fail to have at least six hours of sleep.",
      "Whatever busy you are, you should never fail to have at least six hours of sleep.",
      "However you are busy, you should never fail to have at least six hours of sleep.",
      "However busy are you, you should never fail to have at least six hours of sleep."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["However busy", "you are,", "you should never fail to", "have at least", "six hours of sleep."],
    grammar: ["複合関係副詞", "重要熟語"],
    explanation: "However + 形容詞 + S + V で「どんなに〜でも」（形容詞 busy を直後に引き寄せる）。never fail to do で「必ず〜する」。"
  },
  {
    id: 67,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "市が病院を建てるために土地を購入したらしい。",
    enPrompt: "市が病院を建てるために土地を購入したらしい。",
    answer: "I hear that the city bought some land to build a hospital.",
    fullEn: "I hear that the city bought some land to build a hospital.",
    choices: [
      "I hear that the city bought some land to build a hospital.",
      "I hear that the city bought some lands to build a hospital.",
      "I listen that the city bought some land to build a hospital.",
      "I hear that the city buys some land building a hospital."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["I hear that", "the city bought", "some land", "to build", "a hospital."],
    grammar: ["伝聞構文", "不可算名詞"],
    explanation: "I hear that ~「〜らしい（聞いている）」。「土地」を意味する land は不可算名詞なので s をつけず some land とします。"
  },
  {
    id: 68,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "私たちはカフェでお茶を飲んでいた。そのテーブルに、茶色のコートを着た男性がやって来た。",
    enPrompt: "私たちはカフェでお茶を飲んでいた。そのテーブルに、茶色のコートを着た男性がやって来た。",
    answer: "We were having tea in a cafe. To the table came a man in a brown coat.",
    fullEn: "We were having tea in a cafe. To the table came a man in a brown coat.",
    choices: [
      "We were having tea in a cafe. To the table came a man in a brown coat.",
      "We were having tea in a cafe. To the table did a man in a brown coat come.",
      "We were having tea in a cafe. To the table a man in a brown coat came.",
      "We had tea in a cafe. Came to the table a man in a brown coat."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["We were having tea", "in a cafe.", "To the table", "came", "a man in a brown coat."],
    grammar: ["場所の副詞句の倒置", "情報構造"],
    explanation: "場所を表す副詞句（To the table）を文頭に出して強調・新情報を後ろに置くため、自動詞 came + 主語（a man in a brown coat）の完全倒置になります。"
  },
  {
    id: 69,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "母は私に、宿題を終えたのか尋ねた。",
    enPrompt: "母は私に、宿題を終えたのか尋ねた。",
    answer: "My mother asked me if I had finished my homework.",
    fullEn: "My mother asked me if I had finished my homework.",
    choices: [
      "My mother asked me if I had finished my homework.",
      "My mother asked me if had I finished my homework.",
      "My mother asked me that I had finished my homework.",
      "My mother asked me if I have finished my homework."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["My mother", "asked me", "if", "I had finished", "my homework."],
    grammar: ["間接話法", "過去完了"],
    explanation: "ask me if + S + V。尋ねた（過去）より前に終えたかどうかなので、時制の一致により過去完了形 had finished を使います。"
  },
  {
    id: 70,
    section: 4,
    sectionLabel: "4. 和文英訳",
    ja: "たとえコンテストで勝てなくても、私たちは後悔しないだろう。",
    enPrompt: "たとえコンテストで勝てなくても、私たちは後悔しないだろう。",
    answer: "Even if we don't win the contest, we won't regret it.",
    fullEn: "Even if we don't win the contest, we won't regret it.",
    choices: [
      "Even if we don't win the contest, we won't regret it.",
      "Even if we won't win the contest, we won't regret it.",
      "Even though we won't win the contest, we don't regret it.",
      "Even if we don't win the contest, we won't regret."
    ],
    builderPrefix: "",
    builderSuffix: "",
    chunks: ["Even if", "we don't win", "the contest,", "we won't", "regret it."],
    grammar: ["接続詞 even if", "時・条件の副詞節"],
    explanation: "even if「たとえ〜でも」の条件節では未来のことも現在形（don't win）。regret は他動詞なので目的語 it を補います。"
  }
];

const SECTIONS = [
  { id: 1, name: "大問1：空所補充", short: "空所補充", range: "1〜18", count: 18, color: "indigo", desc: "重要構文・動詞の語法を空所選択で定着" },
  { id: 2, name: "大問2：語句整序", short: "語句整序", range: "19〜36", count: 18, color: "emerald", desc: "正確な語順と構文パターンを完全攻略" },
  { id: 3, name: "大問3：下線部補充", short: "下線部補充", range: "37〜53", count: 17, color: "amber", desc: "実践的なフレーズと倒置・分詞構文" },
  { id: 4, name: "大問4：和文英訳", short: "和文英訳", range: "54〜70", count: 17, color: "rose", desc: "日本語から瞬時に正しい英文を見抜く" }
];

// ============================================================================
// 2. ユーティリティ関数 & Web Audio / Speech エンジン
// ============================================================================
const shuffleArray = (arr) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const formatDuration = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

// Web Audio API で外部ファイル不要のプレミアムSEを合成
const useSoundEngine = (enabled) => {
  const audioCtxRef = useRef(null);

  const getContext = useCallback(() => {
    if (!enabled) return null;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, [enabled]);

  const playTone = useCallback((freq, duration, type = 'sine', delay = 0, gainVal = 0.12) => {
    const ctx = getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(gainVal, ctx.currentTime + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration + 0.02);
    } catch {
      // ignore audio errors
    }
  }, [getContext]);

  const playCorrect = useCallback((combo = 1) => {
    const boost = Math.min(combo - 1, 6) * 28;
    playTone(587.33 + boost, 0.14, 'triangle', 0, 0.13);
    playTone(880.0 + boost, 0.28, 'sine', 0.09, 0.14);
  }, [playTone]);

  const playWrong = useCallback(() => {
    playTone(230, 0.16, 'sawtooth', 0, 0.07);
    playTone(185, 0.24, 'sawtooth', 0.11, 0.07);
  }, [playTone]);

  const playTap = useCallback(() => {
    playTone(520, 0.05, 'sine', 0, 0.06);
  }, [playTone]);

  const playComplete = useCallback(() => {
    playTone(523.25, 0.14, 'triangle', 0, 0.12);
    playTone(659.25, 0.14, 'triangle', 0.11, 0.12);
    playTone(783.99, 0.16, 'triangle', 0.22, 0.13);
    playTone(1046.5, 0.4, 'sine', 0.34, 0.15);
  }, [playTone]);

  return { playCorrect, playWrong, playTap, playComplete };
};

// Web Speech API ネイティブ英語読み上げフック
const useSpeechEngine = (rate = 1.0) => {
  const [speakingId, setSpeakingId] = useState(null);

  const stop = useCallback(() => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
    setSpeakingId(null);
  }, []);

  const speak = useCallback((text, id = 'default') => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      // 読み上げやすいように (that) などの括弧を除去
      const cleanText = text.replace(/\(([^)]+)\)/g, '$1').replace(/\s+/g, ' ').trim();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'en-US';
      utterance.rate = rate;

      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang === 'en-US' && /Google|Samantha|Alex|Natural/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith('en-US')) ||
        voices.find((v) => v.lang.startsWith('en'));
      if (preferred) utterance.voice = preferred;

      utterance.onstart = () => setSpeakingId(id);
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);

      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeakingId(null);
    }
  }, [rate]);

  useEffect(() => () => stop(), [stop]);

  return { speak, stop, speakingId };
};

// ============================================================================
// 3. エラーバウンダリ
// ============================================================================
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-6">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-4">
            <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto" />
            <h2 className="text-xl font-bold">予期せぬエラーが発生しました</h2>
            <p className="text-sm text-slate-400">画面をリロードして再開してください。</p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-semibold transition"
            >
              アプリを再読み込み
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// 4. サブコンポーネント：確認モーダル & 進捗リング
// ============================================================================
const ConfirmModal = ({ open, title, message, confirmLabel, onConfirm, onCancel, darkMode }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div
        className={`max-w-sm w-full rounded-2xl p-6 shadow-2xl border ${
          darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-500">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-lg">{title}</h3>
        </div>
        <p className={`text-sm leading-relaxed mb-6 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
          {message}
        </p>
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              darkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            キャンセル
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/20 transition"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

const MasteryRing = ({ percentage, size = 112, stroke = 10, darkMode }) => {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={darkMode ? '#1e293b' : '#e2e8f0'}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#masteryGradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
        <defs>
          <linearGradient id="masteryGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold tracking-tight">{percentage}%</span>
        <span className={`text-[10px] font-semibold uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
          Mastery
        </span>
      </div>
    </div>
  );
};

// 空所ハイライト表示ヘルパー
const PromptSentence = ({ text, revealedAnswer, isCorrect, darkMode }) => {
  const parts = text.split('( ___ )');
  if (parts.length === 1) {
    return <span className="leading-relaxed">{text}</span>;
  }
  const answerTokens = revealedAnswer ? revealedAnswer.split(' / ') : [];
  return (
    <span className="leading-relaxed">
      {parts.map((part, idx) => (
        <React.Fragment key={idx}>
          {part}
          {idx < parts.length - 1 && (
            revealedAnswer ? (
              <span
                className={`inline-block mx-1 px-2.5 py-0.5 rounded-lg font-bold border-b-2 transition-all ${
                  isCorrect === true
                    ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500'
                    : isCorrect === false
                    ? 'bg-rose-500/20 text-rose-500 border-rose-500'
                    : 'bg-indigo-500/20 text-indigo-400 border-indigo-400'
                }`}
              >
                {answerTokens[idx] || revealedAnswer}
              </span>
            ) : (
              <span
                className={`inline-flex items-center justify-center mx-1 px-3 py-0.5 min-w-[3.5rem] rounded-lg border-2 border-dashed text-sm font-mono font-bold align-baseline ${
                  darkMode
                    ? 'border-indigo-400/60 bg-indigo-500/10 text-indigo-300'
                    : 'border-indigo-400 bg-indigo-50 text-indigo-600'
                }`}
              >
                {parts.length > 2 ? `(${idx + 1})` : ' ? '}
              </span>
            )
          )}
        </React.Fragment>
      ))}
    </span>
  );
};

// ============================================================================
// 5. メインアプリケーション
// ============================================================================
function VisionQuestApp() {
  // ---- 永続化ステート読み込み ----
  const loadJSON = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const [progress, setProgress] = useState(() => loadJSON('vq_ace_progress_v1', {}));
  const [settings, setSettings] = useState(() => {
    const loaded = loadJSON('vq_ace_settings_v1', {
      darkMode: false,
      soundEnabled: true,
      autoSpeak: true,
      speechRate: 1.0,
      quizStyle: 'choice', // 'choice' (4択) | 'builder' (語句タップ整序) | 'hybrid' (最適自動切替)
      examMode: false, // false: 演習モード(即解説), true: 本番テスト(一括採点)
      shuffleQuestions: true
    });
    try {
      if (!localStorage.getItem('vq_portal_light_v1')) {
        localStorage.setItem('vq_portal_light_v1', '1');
        return { ...loaded, darkMode: false };
      }
    } catch {
      // ignore
    }
    return loaded;
  });
  const [stats, setStats] = useState(() =>
    loadJSON('vq_ace_stats_v1', {
      totalAnswered: 0,
      bestStreak: 0,
      sessions: []
    })
  );

  // ---- 教材データセット切替（Vision Quest 修行プリント① / スクランブル 修行プリント②） ----
  const [dataset, setDataset] = useState(() => loadJSON('vq_ace_dataset_v2', 'vision'));
  const activeQuestions = dataset === 'scramble' ? SCRAMBLE_QUESTIONS : QUESTIONS;
  const activeSections = dataset === 'scramble' ? SCRAMBLE_SECTIONS : SECTIONS;

  // ---- ナビゲーション & UIステート ----
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'quiz' | 'result' | 'reference' | 'analytics'
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  // ---- クイズセッションステート ----
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionQuestions, setSessionQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentChoices, setCurrentChoices] = useState([]);
  const [builderPool, setBuilderPool] = useState([]);
  const [builderSelected, setBuilderSelected] = useState([]);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState(null);
  const [sessionRecords, setSessionRecords] = useState([]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeExamMode, setActiveExamMode] = useState(false);
  const [activeQuizStyle, setActiveQuizStyle] = useState('choice');

  // ---- リファレンス（暗記帳）ステート ----
  const [refSearch, setRefSearch] = useState('');
  const [refSection, setRefSection] = useState('all');
  const [refFilter, setRefFilter] = useState('all'); // 'all' | 'weak' | 'bookmarked' | 'mastered'
  const [redSheetMode, setRedSheetMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState({});

  // ---- エンジン ----
  const sound = useSoundEngine(settings.soundEnabled);
  const speech = useSpeechEngine(settings.speechRate);

  // ---- CPU対戦ステート ----
  const BATTLE_CPUS = {
    easy: { name: 'CPU ハナ', label: '弱い', acc: 0.45, desc: '正答率ひかえめ。まずは勝利に慣れよう' },
    normal: { name: 'CPU タロウ', label: '普通', acc: 0.65, desc: '標準的な強さ。油断すると負ける' },
    hard: { name: 'CPU サクラ', label: '強い', acc: 0.85, desc: '高正答率の強敵。速さと正確さが勝負' }
  };
  const [battlePhase, setBattlePhase] = useState('setup'); // 'setup' | 'playing' | 'done'
  const [battleQuestions, setBattleQuestions] = useState([]);
  const [battleIndex, setBattleIndex] = useState(0);
  const [battleChoices, setBattleChoices] = useState([]);
  const [battlePlayerScore, setBattlePlayerScore] = useState(0);
  const [battleCpuScore, setBattleCpuScore] = useState(0);
  const [battleDifficulty, setBattleDifficulty] = useState('normal');
  const [battlePicked, setBattlePicked] = useState(null);
  const [battleCpuPicked, setBattleCpuPicked] = useState(null);
  const [battleRecords, setBattleRecords] = useState([]);
  const [battleQStart, setBattleQStart] = useState(0);
  const battleTimerRef = useRef(null);

  const clearBattleTimer = useCallback(() => {
    if (battleTimerRef.current) {
      clearTimeout(battleTimerRef.current);
      battleTimerRef.current = null;
    }
  }, []);

  const startBattle = useCallback(
    (difficulty) => {
      clearBattleTimer();
      speech.stop();
      const qs = shuffleArray(activeQuestions).slice(0, 10);
      if (qs.length === 0) return;
      setBattleDifficulty(difficulty);
      setBattleQuestions(qs);
      setBattleIndex(0);
      setBattlePlayerScore(0);
      setBattleCpuScore(0);
      setBattleRecords([]);
      setBattlePicked(null);
      setBattleCpuPicked(null);
      setBattleChoices(shuffleArray(qs[0].choices));
      setBattleQStart(Date.now());
      setBattlePhase('playing');
    },
    [activeQuestions, clearBattleTimer, speech]
  );

  const answerBattle = useCallback(
    (choice) => {
      if (battlePhase !== 'playing' || battlePicked !== null) return;
      const q = battleQuestions[battleIndex];
      if (!q) return;
      const cpu = BATTLE_CPUS[battleDifficulty];
      const correct = choice === q.answer;
      const elapsed = (Date.now() - battleQStart) / 1000;
      const bonus = correct ? (elapsed <= 3 ? 30 : elapsed <= 6 ? 15 : 0) : 0;
      const cpuCorrect = Math.random() < cpu.acc;
      const cpuPick = cpuCorrect
        ? q.answer
        : shuffleArray(q.choices.filter((c) => c !== q.answer))[0];

      setBattlePicked(choice);
      setBattleCpuPicked(cpuPick);
      if (correct) {
        setBattlePlayerScore((s) => s + 100 + bonus);
        sound.playCorrect(1);
      } else {
        sound.playWrong();
      }
      if (cpuCorrect) setBattleCpuScore((s) => s + 100);

      // ランキング＆進捗に反映（通常演習と同じ記録方法）
      window.StudyPortalTracker?.record('english-grammar', { count: 1, correct });
      setProgress((prev) => {
        const cur = prev[q.id] || { correct: 0, wrong: 0, bookmarked: false };
        return {
          ...prev,
          [q.id]: {
            ...cur,
            correct: cur.correct + (correct ? 1 : 0),
            wrong: cur.wrong + (correct ? 0 : 1),
            lastResult: correct ? 'correct' : 'wrong',
            lastAnsweredAt: Date.now()
          }
        };
      });
      setStats((prev) => ({ ...prev, totalAnswered: prev.totalAnswered + 1 }));
      setBattleRecords((prev) => [...prev, { question: q, userAnswer: choice, correct, cpuCorrect }]);

      clearBattleTimer();
      battleTimerRef.current = setTimeout(() => {
        if (battleIndex + 1 >= battleQuestions.length) {
          setBattlePhase('done');
        } else {
          const next = battleIndex + 1;
          setBattleIndex(next);
          setBattleChoices(shuffleArray(battleQuestions[next].choices));
          setBattlePicked(null);
          setBattleCpuPicked(null);
          setBattleQStart(Date.now());
        }
      }, 1700);
    },
    [battlePhase, battlePicked, battleQuestions, battleIndex, battleDifficulty, battleQStart, sound, clearBattleTimer]
  );


  // ---- 永続化保存 ----
  useEffect(() => {
    try {
      localStorage.setItem('vq_ace_progress_v1', JSON.stringify(progress));
    } catch {}
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem('vq_ace_settings_v1', JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem('vq_ace_stats_v1', JSON.stringify(stats));
    } catch {}
  }, [stats]);

  useEffect(() => {
    try {
      localStorage.setItem('vq_ace_dataset_v2', JSON.stringify(dataset));
    } catch {}
  }, [dataset]);

  // ---- タイマー ----
  useEffect(() => {
    if (activeTab !== 'quiz') return;
    const timer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeTab]);

  // ---- 集計メトリクス ----
  const metrics = useMemo(() => {
    let mastered = 0;
    let weak = 0;
    let bookmarked = 0;
    let attempted = 0;
    let totalCorrect = 0;
    let totalWrong = 0;

    activeQuestions.forEach((q) => {
      const p = progress[q.id];
      if (!p) return;
      if (p.bookmarked) bookmarked++;
      if ((p.correct || 0) + (p.wrong || 0) > 0) {
        attempted++;
        totalCorrect += p.correct || 0;
        totalWrong += p.wrong || 0;
        if (p.lastResult === 'wrong') {
          weak++;
        } else if ((p.correct || 0) >= 1 && p.lastResult === 'correct') {
          mastered++;
        }
      }
    });

    const masteryRate = Math.round((mastered / activeQuestions.length) * 100);
    const accuracyRate =
      totalCorrect + totalWrong > 0 ? Math.round((totalCorrect / (totalCorrect + totalWrong)) * 100) : 0;

    const bySection = activeSections.map((sec) => {
      const qs = activeQuestions.filter((q) => q.section === sec.id);
      const secMastered = qs.filter((q) => progress[q.id]?.lastResult === 'correct').length;
      const secWeak = qs.filter((q) => progress[q.id]?.lastResult === 'wrong').length;
      return {
        ...sec,
        mastered: secMastered,
        weak: secWeak,
        rate: Math.round((secMastered / qs.length) * 100)
      };
    });

    return { mastered, weak, bookmarked, attempted, masteryRate, accuracyRate, bySection };
  }, [progress, dataset]);

  // ---- 問題セットアップ（現在の問題が変わった時） ----
  const currentQuestion = sessionQuestions[currentIndex] || null;

  const effectiveModeForQuestion = useMemo(() => {
    if (!currentQuestion) return 'choice';
    if (activeQuizStyle === 'hybrid') {
      return currentQuestion.section === 2 || currentQuestion.section === 6 ? 'builder' : 'choice';
    }
    return activeQuizStyle;
  }, [activeQuizStyle, currentQuestion]);

  useEffect(() => {
    if (!currentQuestion || activeTab !== 'quiz') return;
    setCurrentChoices(shuffleArray(currentQuestion.choices));
    const indexedChunks = currentQuestion.chunks.map((text, idx) => ({ id: `${currentQuestion.id}-${idx}`, text }));
    setBuilderPool(shuffleArray(indexedChunks));
    setBuilderSelected([]);
    setSelectedChoice(null);
    setIsAnswered(false);
    setIsCurrentCorrect(null);
  }, [currentQuestion, activeTab]);

  // ---- セッション開始ロジック ----
  const startSession = useCallback(
    (questionsList, title, overrideOptions = {}) => {
      if (!questionsList || questionsList.length === 0) return;
      speech.stop();
      const shouldShuffle =
        overrideOptions.shuffle !== undefined ? overrideOptions.shuffle : settings.shuffleQuestions;
      const list = shouldShuffle ? shuffleArray(questionsList) : [...questionsList];
      const limited = overrideOptions.limit ? list.slice(0, overrideOptions.limit) : list;

      setSessionTitle(title);
      setSessionQuestions(limited);
      setCurrentIndex(0);
      setSessionRecords([]);
      setCurrentStreak(0);
      setElapsedSec(0);
      setActiveExamMode(overrideOptions.examMode !== undefined ? overrideOptions.examMode : settings.examMode);
      setActiveQuizStyle(overrideOptions.quizStyle || settings.quizStyle);
      setActiveTab('quiz');
    },
    [settings.shuffleQuestions, settings.examMode, settings.quizStyle, speech]
  );

  // ---- ブックマーク切替 ----
  const toggleBookmark = useCallback((qId) => {
    sound.playTap();
    setProgress((prev) => {
      const cur = prev[qId] || { correct: 0, wrong: 0, bookmarked: false };
      return {
        ...prev,
        [qId]: { ...cur, bookmarked: !cur.bookmarked }
      };
    });
  }, [sound]);

  // ---- 解答判定の共通処理 ----
  const submitAnswer = useCallback(
    (userAnswerText, isCorrectBool) => {
      if (!currentQuestion || isAnswered) return;

      setIsAnswered(true);
      setIsCurrentCorrect(isCorrectBool);
      setSelectedChoice(userAnswerText);
      window.StudyPortalTracker?.record('english-grammar', { count: 1, correct: !!isCorrectBool });

      // ストリーク更新
      const nextStreak = isCorrectBool ? currentStreak + 1 : 0;
      setCurrentStreak(nextStreak);

      // 効果音 & 音声読み上げ
      if (!activeExamMode) {
        if (isCorrectBool) {
          sound.playCorrect(nextStreak);
        } else {
          sound.playWrong();
        }
        if (settings.autoSpeak) {
          setTimeout(() => speech.speak(currentQuestion.fullEn, `quiz-${currentQuestion.id}`), 260);
        }
      } else {
        sound.playTap();
      }

      // 進捗保存
      setProgress((prev) => {
        const cur = prev[currentQuestion.id] || { correct: 0, wrong: 0, bookmarked: false };
        return {
          ...prev,
          [currentQuestion.id]: {
            ...cur,
            correct: cur.correct + (isCorrectBool ? 1 : 0),
            wrong: cur.wrong + (isCorrectBool ? 0 : 1),
            lastResult: isCorrectBool ? 'correct' : 'wrong',
            lastAnsweredAt: Date.now()
          }
        };
      });

      setStats((prev) => ({
        ...prev,
        totalAnswered: prev.totalAnswered + 1,
        bestStreak: Math.max(prev.bestStreak, nextStreak)
      }));

      const record = {
        question: currentQuestion,
        userAnswer: userAnswerText,
        correct: isCorrectBool
      };

      setSessionRecords((prev) => {
        const nextRecords = [...prev, record];
        // 本番テストモードなら自動で次へ進む
        if (activeExamMode) {
          setTimeout(() => {
            if (currentIndex + 1 < sessionQuestions.length) {
              setCurrentIndex((i) => i + 1);
            } else {
              finishSession(nextRecords);
            }
          }, 260);
        }
        return nextRecords;
      });
    },
    [
      currentQuestion,
      isAnswered,
      currentStreak,
      activeExamMode,
      sound,
      settings.autoSpeak,
      speech,
      currentIndex,
      sessionQuestions.length
    ]
  );

  // ---- セッション終了 ----
  const finishSession = useCallback(
    (finalRecords) => {
      speech.stop();
      sound.playComplete();
      const correctCount = finalRecords.filter((r) => r.correct).length;
      const scorePct = Math.round((correctCount / Math.max(finalRecords.length, 1)) * 100);
      setStats((prev) => ({
        ...prev,
        sessions: [
          {
            id: Date.now(),
            title: sessionTitle,
            total: finalRecords.length,
            correct: correctCount,
            score: scorePct,
            duration: elapsedSec,
            date: new Date().toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
          },
          ...(prev.sessions || []).slice(0, 14)
        ]
      }));
      setActiveTab('result');
    },
    [speech, sound, sessionTitle, elapsedSec]
  );

  // ---- 次の問題へ ----
  const handleNextQuestion = useCallback(() => {
    speech.stop();
    if (currentIndex + 1 < sessionQuestions.length) {
      setCurrentIndex((i) => i + 1);
    } else {
      finishSession(sessionRecords);
    }
  }, [speech, currentIndex, sessionQuestions.length, finishSession, sessionRecords]);

  // ---- 語句タップ整序の操作 ----
  const handlePickChunk = (chunkObj) => {
    if (isAnswered) return;
    sound.playTap();
    setBuilderPool((prev) => prev.filter((c) => c.id !== chunkObj.id));
    setBuilderSelected((prev) => [...prev, chunkObj]);
  };

  const handleReturnChunk = (chunkObj) => {
    if (isAnswered) return;
    sound.playTap();
    setBuilderSelected((prev) => prev.filter((c) => c.id !== chunkObj.id));
    setBuilderPool((prev) => [...prev, chunkObj]);
  };

  const handleClearBuilder = () => {
    if (isAnswered) return;
    sound.playTap();
    setBuilderPool((prev) => shuffleArray([...prev, ...builderSelected]));
    setBuilderSelected([]);
  };

  const handleCheckBuilder = () => {
    if (!currentQuestion || isAnswered || builderSelected.length === 0) return;
    const userBuilt = builderSelected.map((c) => c.text).join(' ');
    const expected = currentQuestion.chunks.join(' ');
    const normalize = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
    const ok = normalize(userBuilt) === normalize(expected);
    submitAnswer(userBuilt, ok);
  };

  // ---- キーボードショートカット (PC操作を爆速化) ----
  useEffect(() => {
    if (activeTab !== 'quiz') return;
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (effectiveModeForQuestion === 'choice' && !isAnswered) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          if (currentChoices[idx]) {
            submitAnswer(currentChoices[idx], currentChoices[idx] === currentQuestion.answer);
          }
        }
      }
      if (isAnswered && !activeExamMode && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleNextQuestion();
      }
      if (e.key.toLowerCase() === 'r' && currentQuestion && isAnswered) {
        speech.speak(currentQuestion.fullEn, `quiz-${currentQuestion.id}`);
      }
      if (e.key.toLowerCase() === 'b' && currentQuestion) {
        toggleBookmark(currentQuestion.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    effectiveModeForQuestion,
    isAnswered,
    activeExamMode,
    currentChoices,
    currentQuestion,
    submitAnswer,
    handleNextQuestion,
    speech,
    toggleBookmark
  ]);

  // ---- リファレンス一覧フィルタ ----
  const filteredReferenceQuestions = useMemo(() => {
    return activeQuestions.filter((q) => {
      if (refSection !== 'all' && q.section !== Number(refSection)) return false;
      const p = progress[q.id];
      if (refFilter === 'weak' && p?.lastResult !== 'wrong') return false;
      if (refFilter === 'bookmarked' && !p?.bookmarked) return false;
      if (refFilter === 'mastered' && p?.lastResult !== 'correct') return false;
      if (refSearch.trim()) {
        const kw = refSearch.toLowerCase();
        const hay = `${q.id} ${q.ja} ${q.fullEn} ${q.answer} ${q.grammar.join(' ')} ${q.explanation}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [refSection, refFilter, refSearch, progress, dataset]);

  // ---- 全データリセット ----
  const handleResetAllData = () => {
    setProgress({});
    setStats({ totalAnswered: 0, bestStreak: 0, sessions: [] });
    setResetModalOpen(false);
  };

  // ---- テーマ用スタイルヘルパー ----
  const dm = settings.darkMode;
  const cardCls = dm
    ? 'bg-slate-900/90 border-slate-800/90 text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-sm';
  const subTextCls = dm ? 'text-slate-400' : 'text-slate-500';
  const mutedBgCls = dm ? 'bg-slate-800/70' : 'bg-slate-100';

  // ============================================================================
  // 6. 各画面のレンダリング
  // ============================================================================

  // ---- CPU対戦画面 ----
  const renderBattle = () => {
    const cpu = BATTLE_CPUS[battleDifficulty];
    const datasetName = dataset === 'vision' ? 'Vision Quest 修行プリント①' : 'スクランブル 修行プリント②';

    if (battlePhase === 'setup') {
      return (
        <div className="max-w-3xl mx-auto space-y-5 pb-12 animate-fadeIn">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              dm ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            ホームへ戻る
          </button>

          <div className={`rounded-3xl border p-6 sm:p-8 space-y-6 ${cardCls}`}>
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-rose-500/15 text-rose-500">
                <Swords className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-extrabold text-xl sm:text-2xl">CPU対戦バトル</h1>
                <p className={`text-xs sm:text-sm ${subTextCls}`}>{datasetName} からランダム10問でスコア対決</p>
              </div>
            </div>

            <div className={`rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${mutedBgCls}`}>
              ルール: 1問ごとにあなたとCPUが同時に解答。正解で <span className="font-extrabold">100点</span>、さらに
              <span className="font-extrabold">3秒以内の正解で+30点、6秒以内で+15点</span> のスピードボーナス。
              解答結果は通常の演習と同じく進捗とポータルのランキングに反映されます。
            </div>

            <div className="space-y-3">
              <h2 className="font-bold text-sm">相手の強さを選んで対戦開始</h2>
              {Object.entries(BATTLE_CPUS).map(([key, c]) => (
                <button
                  key={key}
                  onClick={() => startBattle(key)}
                  className={`w-full text-left rounded-2xl border p-4 sm:p-5 transition hover:-translate-y-0.5 flex items-center justify-between gap-3 ${cardCls} hover:border-rose-500/50`}
                >
                  <div>
                    <div className="font-extrabold text-base">
                      {c.name}
                      <span className="ml-2 px-2 py-0.5 rounded-lg text-xs font-bold bg-rose-500/15 text-rose-500">{c.label}</span>
                    </div>
                    <p className={`text-xs mt-1 ${subTextCls}`}>{c.desc}</p>
                  </div>
                  <ChevronRight className="w-5 h-5 shrink-0 text-rose-500" />
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (battlePhase === 'done') {
      const win = battlePlayerScore > battleCpuScore;
      const draw = battlePlayerScore === battleCpuScore;
      const playerCorrect = battleRecords.filter((r) => r.correct).length;
      return (
        <div className="max-w-3xl mx-auto space-y-5 pb-12 animate-fadeIn">
          <div
            className={`rounded-3xl p-6 sm:p-8 text-center text-white shadow-xl ${
              win
                ? 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/20'
                : draw
                ? 'bg-gradient-to-br from-slate-500 to-slate-600 shadow-slate-500/20'
                : 'bg-gradient-to-br from-rose-600 to-orange-500 shadow-rose-500/20'
            }`}
          >
            <Trophy className="w-10 h-10 mx-auto mb-2" />
            <h1 className="font-extrabold text-2xl sm:text-3xl">{win ? '勝利！' : draw ? '引き分け' : '敗北…'}</h1>
            <p className="text-sm mt-1 text-white/85">
              {cpu.name} との対決結果（正解 {playerCorrect} / {battleRecords.length} 問）
            </p>
            <div className="flex items-center justify-center gap-6 mt-4">
              <div>
                <div className="text-[11px] font-bold text-white/75">あなた</div>
                <div className="font-extrabold text-3xl font-mono">{battlePlayerScore}</div>
              </div>
              <div className="font-extrabold text-xl text-white/70">-</div>
              <div>
                <div className="text-[11px] font-bold text-white/75">{cpu.name}</div>
                <div className="font-extrabold text-3xl font-mono">{battleCpuScore}</div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setBattlePhase('setup')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-500/20 active:scale-[0.98] transition"
            >
              <Swords className="w-4 h-4" />
              もう一度対戦
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm border active:scale-[0.98] transition ${cardCls}`}
            >
              <Home className="w-4 h-4" />
              ホームへ戻る
            </button>
          </div>

          <div className="space-y-3">
            <h2 className="font-extrabold text-lg">対戦の振り返り</h2>
            {battleRecords.map((rec, i) => (
              <div key={i} className={`rounded-2xl border p-4 sm:p-5 space-y-2 ${cardCls}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                      rec.correct ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'
                    }`}
                  >
                    {rec.correct ? '正解' : '不正解'}
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${mutedBgCls}`}>
                    CPUは{rec.cpuCorrect ? '正解' : '不正解'}
                  </span>
                  <span className={`text-xs font-semibold ${subTextCls}`}>
                    No.{rec.question.no ?? rec.question.id}｜{rec.question.sectionLabel}
                  </span>
                </div>
                <p className="font-bold text-sm sm:text-base">{rec.question.fullEn}</p>
                <p className={`text-xs sm:text-sm ${subTextCls}`}>{rec.question.ja}</p>
                {!rec.correct && (
                  <p className="text-xs sm:text-sm">
                    あなたの解答: <span className="font-bold text-rose-500">{rec.userAnswer}</span>
                    <span className="mx-1.5">/</span>
                    正解: <span className="font-bold text-emerald-500">{rec.question.answer}</span>
                  </p>
                )}
                <p className={`text-xs sm:text-sm leading-relaxed rounded-xl p-3 ${dm ? 'bg-slate-800/70' : 'bg-slate-50'}`}>
                  {rec.question.explanation}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // playing
    const q = battleQuestions[battleIndex];
    if (!q) return null;
    const maxScore = Math.max(battlePlayerScore, battleCpuScore, 1);
    return (
      <div className="max-w-3xl mx-auto space-y-5 pb-12 animate-fadeIn">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => {
              clearBattleTimer();
              setActiveTab('dashboard');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              dm ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            中断
          </button>
          <span className="text-xs sm:text-sm font-extrabold">
            第{battleIndex + 1}問 <span className={subTextCls}>/ {battleQuestions.length}</span>
          </span>
        </div>

        {/* スコアボード */}
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          {[
            { name: 'あなた', score: battlePlayerScore, bar: 'bg-indigo-500', text: 'text-indigo-500' },
            { name: cpu.name, score: battleCpuScore, bar: 'bg-rose-500', text: 'text-rose-500' }
          ].map((row) => (
            <div key={row.name} className="flex items-center gap-3">
              <span className="w-24 shrink-0 text-xs sm:text-sm font-extrabold truncate">{row.name}</span>
              <div className={`flex-1 h-2.5 rounded-full overflow-hidden ${mutedBgCls}`}>
                <div
                  className={`h-full rounded-full transition-all duration-500 ${row.bar}`}
                  style={{ width: `${Math.round((row.score / (maxScore * 1.15)) * 100)}%` }}
                />
              </div>
              <span className={`w-14 text-right font-mono font-extrabold ${row.text}`}>{row.score}</span>
            </div>
          ))}
          {battlePicked !== null && (
            <p className="text-xs sm:text-sm font-bold text-center pt-1">
              {battlePicked === q.answer ? (
                <span className="text-emerald-500">正解！ {cpu.name}は{battleCpuPicked === q.answer ? '正解' : '不正解'}</span>
              ) : (
                <span className="text-rose-500">不正解… 正解は「{q.answer}」。{cpu.name}は{battleCpuPicked === q.answer ? '正解' : '不正解'}</span>
              )}
            </p>
          )}
        </div>

        {/* 問題カード */}
        <div className={`rounded-3xl border p-5 sm:p-8 space-y-5 ${cardCls}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-extrabold">
              No.{q.no ?? q.id}
            </span>
            <span className={`px-2.5 py-1 rounded-xl text-xs font-bold ${mutedBgCls}`}>{q.sectionLabel}</span>
            <span className={`px-2.5 py-1 rounded-xl text-xs font-bold ${mutedBgCls}`}>{datasetName}</span>
          </div>
          <p className={`text-sm sm:text-base font-semibold ${subTextCls}`}>{q.ja}</p>
          <p className="text-base sm:text-xl font-bold leading-relaxed">{q.enPrompt}</p>

          <div className="grid grid-cols-1 gap-2.5">
            {battleChoices.map((choice) => {
              const isPicked = battlePicked === choice;
              const isAnswer = choice === q.answer;
              const isCpuPick = battleCpuPicked === choice;
              let cls = dm
                ? 'border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-slate-100'
                : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800';
              if (battlePicked !== null) {
                if (isAnswer) cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
                else if (isPicked) cls = 'border-rose-500 bg-rose-500/15 text-rose-500';
                else cls = dm ? 'border-slate-800 bg-slate-900 text-slate-500' : 'border-slate-200 bg-white text-slate-400';
              }
              return (
                <button
                  key={choice}
                  disabled={battlePicked !== null}
                  onClick={() => answerBattle(choice)}
                  className={`relative text-left px-4 py-3.5 rounded-2xl border font-bold text-sm sm:text-base transition active:scale-[0.99] ${cls}`}
                >
                  {choice}
                  {battlePicked !== null && isCpuPick && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-rose-500 text-white">
                      CPUの解答
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className={`text-[11px] sm:text-xs ${subTextCls}`}>早く正解するほどスピードボーナス（最大+30点）が付きます</p>
        </div>
      </div>
    );
  };

  // ---- オンライン対戦画面 ----
  const renderOnline = () => (
    <OnlineBattle
      visionQuestions={QUESTIONS}
      scrambleQuestions={SCRAMBLE_QUESTIONS}
      initialDataset={dataset}
      dm={dm}
      onExit={() => setActiveTab('dashboard')}
      onRecordAnswer={(q, correct) => {
        // 通常演習・CPU対戦と同じく、進捗とポータルのランキングに反映する
        window.StudyPortalTracker?.record('english-grammar', { count: 1, correct });
        setProgress((prev) => {
          const cur = prev[q.id] || { correct: 0, wrong: 0, bookmarked: false };
          return {
            ...prev,
            [q.id]: {
              ...cur,
              correct: cur.correct + (correct ? 1 : 0),
              wrong: cur.wrong + (correct ? 0 : 1),
              lastResult: correct ? 'correct' : 'wrong',
              lastAnsweredAt: Date.now()
            }
          };
        });
        setStats((prev) => ({ ...prev, totalAnswered: prev.totalAnswered + 1 }));
        if (correct) sound.playCorrect(1);
        else sound.playWrong();
      }}
    />
  );

  // ---- A. ダッシュボード（ホーム画面） ----
  const renderDashboard = () => {
    const weakQuestions = activeQuestions.filter((q) => progress[q.id]?.lastResult === 'wrong');
    const bookmarkedQuestions = activeQuestions.filter((q) => progress[q.id]?.bookmarked);
    const unattemptedQuestions = activeQuestions.filter((q) => !progress[q.id] || ((progress[q.id].correct || 0) + (progress[q.id].wrong || 0) === 0));

    return (
      <div className="space-y-6 pb-8 animate-fadeIn">
        {/* ヒーローバナー */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 sm:p-8 text-white shadow-xl shadow-indigo-500/20">
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-16 w-48 h-48 rounded-full bg-emerald-400/20 blur-2xl pointer-events-none" />

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-bold tracking-wide">
                <GraduationCap className="w-4 h-4" />
                <span>{dataset === 'vision' ? 'Vision Quest 論理・表現Ⅱ Ace｜Build Up 3・L7・L8' : 'スクランブル英文法・語法［5訂版］｜第16回 修行プリント②'}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                {dataset === 'vision' ? '修行プリント①' : '修行プリント②'} 全70問<br className="sm:hidden" /> 完全制覇トレーニング
              </h1>
              <p className="text-sm sm:text-base text-indigo-100 leading-relaxed">
                ひっかけを見抜く「4択モード」と語順を体得する「語句タップ整序モード」を自在に切替。全問プロ解説＆ネイティブ音声付き。
              </p>

              {/* クイックアクションボタン */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={() => startSession(activeQuestions, '全70問 ランダム10問チャレンジ', { limit: 10, shuffle: true })}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-indigo-700 font-bold text-sm shadow-lg hover:bg-indigo-50 active:scale-[0.98] transition"
                >
                  <Zap className="w-4 h-4 fill-indigo-600" />
                  クイック10問
                </button>
                <button
                  onClick={() => startSession(activeQuestions, '全70問 通しチャレンジ', { shuffle: settings.shuffleQuestions })}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-950/40 hover:bg-indigo-950/60 border border-white/25 text-white font-bold text-sm backdrop-blur-md active:scale-[0.98] transition"
                >
                  <Play className="w-4 h-4 fill-white" />
                  全70問に挑戦
                </button>
                <button
                  onClick={() =>
                    startSession(activeQuestions, '本番模擬テスト（ランダム20問）', {
                      limit: 20,
                      shuffle: true,
                      examMode: true
                    })
                  }
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-100 font-bold text-sm backdrop-blur-md active:scale-[0.98] transition"
                >
                  <Trophy className="w-4 h-4" />
                  模擬テスト(20問)
                </button>
              </div>
            </div>

            {/* 習得度サマリーカード */}
            <div className="flex items-center gap-5 bg-slate-950/25 backdrop-blur-md border border-white/15 rounded-2xl p-4 sm:p-5 self-start md:self-center">
              <div className="relative">
                <MasteryRing percentage={metrics.masteryRate} size={102} stroke={9} darkMode={true} />
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-indigo-100">習得済み</span>
                  <span className="font-extrabold text-emerald-300">{metrics.mastered} / 70</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-indigo-100">要復習</span>
                  <span className="font-extrabold text-rose-300">{metrics.weak} 問</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-indigo-100">正答率</span>
                  <span className="font-extrabold text-white">{metrics.accuracyRate}%</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-indigo-100">最大連続</span>
                  <span className="font-extrabold text-amber-300 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 fill-amber-300" />
                    {stats.bestStreak}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 教材（プリント）切替 */}
        <div className={`rounded-2xl border p-4 sm:p-5 ${cardCls}`}>
          <div className="flex items-center gap-2.5 mb-3">
            <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-500">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base">教材を選ぶ</h2>
              <p className={`text-xs ${subTextCls}`}>2つの修行プリントを切り替えて学習できます（進捗はプリントごとに保存されます）</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { id: 'vision', title: 'Vision Quest 論理・表現Ⅱ Ace', sub: '修行プリント①｜Build Up 3・L7・L8', icon: GraduationCap },
              { id: 'scramble', title: 'スクランブル英文法・語法', sub: '修行プリント②｜英文法・語法［5訂版］', icon: Layers }
            ].map((d) => {
              const active = dataset === d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => {
                    if (dataset === d.id) return;
                    sound.playTap();
                    setDataset(d.id);
                    setRefSection('all');
                  }}
                  className={`text-left rounded-2xl border p-4 transition flex items-start gap-3 ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/20'
                      : dm
                      ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl ${active ? 'bg-white/20 text-white' : 'bg-indigo-500/15 text-indigo-500'}`}>
                    <d.icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm sm:text-base leading-snug">{d.title}</div>
                    <div className={`text-xs mt-0.5 ${active ? 'text-indigo-100' : subTextCls}`}>{d.sub}</div>
                    <div className={`text-[11px] font-bold mt-1.5 ${active ? 'text-emerald-300' : 'text-indigo-500'}`}>
                      {active ? '選択中・全70問' : '全70問｜タップで切替'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 対戦バナー（CPU対戦 / オンライン対戦） */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => {
              sound.playTap();
              clearBattleTimer();
              setBattlePhase('setup');
              setActiveTab('battle');
            }}
            className="group w-full text-left rounded-3xl bg-gradient-to-r from-rose-600 via-rose-500 to-orange-500 p-5 sm:p-6 text-white shadow-lg shadow-rose-500/20 transition hover:-translate-y-0.5 active:scale-[0.99]"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-sm shrink-0">
                <Swords className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-extrabold text-lg sm:text-xl leading-tight">CPU対戦バトル</h2>
                <p className="text-xs sm:text-sm text-rose-100 mt-0.5">
                  選択中のプリントから10問、CPUとスコア対決！ 早く正解するとボーナス点。解答はランキングにも反映されます
                </p>
              </div>
            </div>
          </button>

          <button
            onClick={() => {
              sound.playTap();
              setActiveTab('online');
            }}
            className="group w-full text-left rounded-3xl bg-gradient-to-r from-sky-600 via-sky-500 to-indigo-500 p-5 sm:p-6 text-white shadow-lg shadow-sky-500/20 transition hover:-translate-y-0.5 active:scale-[0.99]"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-sm shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-extrabold text-lg sm:text-xl leading-tight">オンライン対戦</h2>
                <p className="text-xs sm:text-sm text-sky-100 mt-0.5">
                  ルームIDを共有して友達とリアルタイム対戦（最大4人）。公開ルームへの飛び入り参加やチャットもできます
                </p>
              </div>
            </div>
          </button>
        </div>

        {/* 出題スタイル切替バー */}
        <div className={`rounded-2xl border p-4 sm:p-5 ${cardCls}`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-500">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm sm:text-base">出題スタイル設定</h2>
                <p className={`text-xs ${subTextCls}`}>全70問を好みの選択形式で解けます</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'choice', label: '4択マスター', desc: '全問4択' },
                { id: 'builder', label: '語句タップ整序', desc: 'チップ選択' },
                { id: 'hybrid', label: 'ハイブリッド', desc: '整序大問のみ整序' }
              ].map((mode) => {
                const active = settings.quizStyle === mode.id;
                return (
                  <button
                    key={mode.id}
                    onClick={() => {
                      sound.playTap();
                      setSettings((s) => ({ ...s, quizStyle: mode.id }));
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition flex items-center gap-2 ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/20'
                        : dm
                        ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{mode.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${active ? 'bg-white/20 text-white' : mutedBgCls}`}>
                      {mode.desc}
                    </span>
                  </button>
                );
              })}

              <button
                onClick={() => {
                  sound.playTap();
                  setSettings((s) => ({ ...s, shuffleQuestions: !s.shuffleQuestions }));
                }}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition flex items-center gap-1.5 ${
                  settings.shuffleQuestions
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                    : dm
                    ? 'bg-slate-800/80 border-slate-700 text-slate-400'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                {settings.shuffleQuestions ? 'ランダム順' : '番号順 (1→70)'}
              </button>
            </div>
          </div>
        </div>

        {/* スマート復習（弱点・未学習・ブックマーク） */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            disabled={weakQuestions.length === 0}
            onClick={() => startSession(weakQuestions, '苦手・間違えた問題リベンジ', { shuffle: true })}
            className={`group text-left rounded-2xl border p-5 transition relative overflow-hidden ${cardCls} ${
              weakQuestions.length > 0
                ? 'hover:border-rose-500/60 hover:-translate-y-0.5 cursor-pointer'
                : 'opacity-60 cursor-not-allowed'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-500">
                <RotateCcw className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-rose-500/15 text-rose-500">
                {weakQuestions.length} 問
              </span>
            </div>
            <h3 className="font-bold text-base mb-1">苦手リベンジ</h3>
            <p className={`text-xs ${subTextCls}`}>直近で間違えた問題だけを集中特訓</p>
          </button>

          <button
            disabled={unattemptedQuestions.length === 0}
            onClick={() => startSession(unattemptedQuestions, '未学習問題チャレンジ', { shuffle: settings.shuffleQuestions })}
            className={`group text-left rounded-2xl border p-5 transition ${cardCls} ${
              unattemptedQuestions.length > 0
                ? 'hover:border-indigo-500/60 hover:-translate-y-0.5 cursor-pointer'
                : 'opacity-60 cursor-not-allowed'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-500">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-indigo-500/15 text-indigo-500">
                {unattemptedQuestions.length} 問
              </span>
            </div>
            <h3 className="font-bold text-base mb-1">未学習のみ解く</h3>
            <p className={`text-xs ${subTextCls}`}>まだ解いていない問題から網羅</p>
          </button>

          <button
            disabled={bookmarkedQuestions.length === 0}
            onClick={() => startSession(bookmarkedQuestions, 'ブックマーク特訓', { shuffle: false })}
            className={`group text-left rounded-2xl border p-5 transition ${cardCls} ${
              bookmarkedQuestions.length > 0
                ? 'hover:border-amber-500/60 hover:-translate-y-0.5 cursor-pointer'
                : 'opacity-60 cursor-not-allowed'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-500">
                <Bookmark className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-500/15 text-amber-500">
                {bookmarkedQuestions.length} 問
              </span>
            </div>
            <h3 className="font-bold text-base mb-1">付箋ブックマーク</h3>
            <p className={`text-xs ${subTextCls}`}>気になる重要問題をピンポイント復習</p>
          </button>
        </div>

        {/* 大問別コースカード */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-lg flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-500" />
              大問別トレーニング
            </h2>
            <span className={`text-xs font-semibold ${subTextCls}`}>タップして即スタート</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {metrics.bySection.map((sec) => {
              const colorStyles = {
                indigo: { badge: 'bg-indigo-500/15 text-indigo-500', bar: 'bg-indigo-500', hover: 'hover:border-indigo-500/50' },
                emerald: { badge: 'bg-emerald-500/15 text-emerald-500', bar: 'bg-emerald-500', hover: 'hover:border-emerald-500/50' },
                amber: { badge: 'bg-amber-500/15 text-amber-500', bar: 'bg-amber-500', hover: 'hover:border-amber-500/50' },
                rose: { badge: 'bg-rose-500/15 text-rose-500', bar: 'bg-rose-500', hover: 'hover:border-rose-500/50' }
              }[sec.color];

              return (
                <div
                  key={sec.id}
                  onClick={() =>
                    startSession(
                      activeQuestions.filter((q) => q.section === sec.id),
                      sec.name
                    )
                  }
                  className={`group rounded-2xl border p-5 cursor-pointer transition hover:-translate-y-0.5 ${cardCls} ${colorStyles.hover}`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${colorStyles.badge}`}>
                          問 {sec.range}
                        </span>
                        <span className={`text-xs font-semibold ${subTextCls}`}>全{sec.count}問</span>
                      </div>
                      <h3 className="font-bold text-base sm:text-lg group-hover:text-indigo-500 transition">
                        {sec.name}
                      </h3>
                    </div>
                    <div
                      className={`p-2 rounded-xl transition ${
                        dm ? 'bg-slate-800 group-hover:bg-indigo-600 text-slate-300 group-hover:text-white' : 'bg-slate-100 group-hover:bg-indigo-600 text-slate-600 group-hover:text-white'
                      }`}
                    >
                      <ChevronRight className="w-5 h-5" />
                    </div>
                  </div>
                  <p className={`text-xs mb-4 ${subTextCls}`}>{sec.desc}</p>

                  {/* 進捗バー */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className={subTextCls}>
                        習得 {sec.mastered}/{sec.count}
                        {sec.weak > 0 && <span className="ml-2 text-rose-500">要復習 {sec.weak}</span>}
                      </span>
                      <span>{sec.rate}%</span>
                    </div>
                    <div className={`h-2 rounded-full overflow-hidden ${mutedBgCls}`}>
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${colorStyles.bar}`}
                        style={{ width: `${sec.rate}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // ---- B. クイズ演習・模擬テスト画面 ----
  const renderQuiz = () => {
    if (!currentQuestion) return null;
    const isBookmarked = !!progress[currentQuestion.id]?.bookmarked;
    const progressPct = Math.round(((currentIndex + (isAnswered ? 1 : 0)) / sessionQuestions.length) * 100);

    return (
      <div className="max-w-3xl mx-auto space-y-5 pb-12 animate-fadeIn">
        {/* トップバー */}
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => {
              speech.stop();
              setActiveTab('dashboard');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              dm ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            中断
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            {currentStreak >= 2 && !activeExamMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-500 text-xs font-extrabold animate-bounce">
                <Flame className="w-3.5 h-3.5 fill-amber-500" />
                {currentStreak}連続!
              </span>
            )}
            <span className={`inline-flex items-center gap-1 text-xs font-mono font-bold px-2.5 py-1 rounded-lg ${mutedBgCls}`}>
              <Clock className="w-3.5 h-3.5 text-indigo-500" />
              {formatDuration(elapsedSec)}
            </span>
            <span className="text-xs sm:text-sm font-extrabold">
              {currentIndex + 1} <span className={subTextCls}>/ {sessionQuestions.length}</span>
            </span>
          </div>
        </div>

        {/* プログレスバー */}
        <div className={`h-2.5 rounded-full overflow-hidden ${mutedBgCls}`}>
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* メイン問題カード */}
        <div className={`rounded-3xl border p-5 sm:p-8 space-y-6 ${cardCls}`}>
          {/* ヘッダーメタ情報 */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-xl bg-indigo-500/15 text-indigo-500 text-xs font-extrabold">
                No.{currentQuestion.no ?? currentQuestion.id}
              </span>
              <span className={`px-2.5 py-1 rounded-xl text-xs font-bold ${mutedBgCls}`}>
                {currentQuestion.sectionLabel}
              </span>
              {activeExamMode && (
                <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-500 text-xs font-bold">
                  本番テスト中
                </span>
              )}
              <span className={`px-2.5 py-1 rounded-xl text-xs font-bold ${dm ? 'bg-slate-800 text-emerald-400' : 'bg-emerald-50 text-emerald-700'}`}>
                {effectiveModeForQuestion === 'choice' ? '4択モード' : '語句タップ整序'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* この問題だけ一時的にモード切替 */}
              {!isAnswered && (
                <button
                  onClick={() => {
                    sound.playTap();
                    setActiveQuizStyle((prev) => (prev === 'builder' ? 'choice' : 'builder'));
                  }}
                  title="出題形式を切り替え"
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                    dm ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800' : 'border-slate-200 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {effectiveModeForQuestion === 'choice' ? '整序に切替' : '4択に切替'}
                </button>
              )}
              <button
                onClick={() => toggleBookmark(currentQuestion.id)}
                className={`p-2 rounded-xl border transition ${
                  isBookmarked
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                    : dm
                    ? 'border-slate-800 text-slate-400 hover:text-amber-400'
                    : 'border-slate-200 text-slate-400 hover:text-amber-500'
                }`}
                aria-label="ブックマーク"
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500' : ''}`} />
              </button>
            </div>
          </div>

          {/* 日本語訳 */}
          <div className="space-y-2">
            <p className={`text-xs font-bold uppercase tracking-wider ${subTextCls}`}>日本語訳</p>
            <h2 className="text-lg sm:text-xl font-extrabold leading-relaxed">{currentQuestion.ja}</h2>
          </div>

          {/* 英文プロンプト表示（セクション4以外、または解答後） */}
          {currentQuestion.section !== 4 && (
            <div
              className={`rounded-2xl p-4 sm:p-5 border text-base sm:text-xl font-semibold tracking-wide ${
                dm ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <PromptSentence
                text={currentQuestion.enPrompt}
                revealedAnswer={isAnswered && !activeExamMode ? currentQuestion.answer : null}
                isCorrect={isCurrentCorrect}
                darkMode={dm}
              />
            </div>
          )}

          {/* ========= 回答エリア：4択モード ========= */}
          {effectiveModeForQuestion === 'choice' && (
            <div className="grid grid-cols-1 gap-3 pt-1">
              {currentChoices.map((choiceText, idx) => {
                const isSelected = selectedChoice === choiceText;
                const isRightChoice = choiceText === currentQuestion.answer;

                let btnStyle = dm
                  ? 'bg-slate-800/70 border-slate-700/80 hover:border-indigo-500 hover:bg-slate-800 text-slate-100'
                  : 'bg-white border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40 text-slate-800';

                if (isAnswered && !activeExamMode) {
                  if (isRightChoice) {
                    btnStyle = 'bg-emerald-500/15 border-emerald-500 text-emerald-500 ring-2 ring-emerald-500/20';
                  } else if (isSelected && !isRightChoice) {
                    btnStyle = 'bg-rose-500/15 border-rose-500 text-rose-500';
                  } else {
                    btnStyle = dm
                      ? 'bg-slate-900/50 border-slate-800 text-slate-500 opacity-60'
                      : 'bg-slate-50 border-slate-200 text-slate-400 opacity-60';
                  }
                } else if (isAnswered && activeExamMode && isSelected) {
                  btnStyle = 'bg-indigo-600 text-white border-indigo-500';
                }

                return (
                  <button
                    key={idx}
                    disabled={isAnswered}
                    onClick={() => submitAnswer(choiceText, isRightChoice)}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition-all duration-150 flex items-center justify-between gap-3 active:scale-[0.99] ${btnStyle}`}
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <span
                        className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold ${
                          isAnswered && !activeExamMode && isRightChoice
                            ? 'bg-emerald-500 text-white'
                            : isAnswered && !activeExamMode && isSelected && !isRightChoice
                            ? 'bg-rose-500 text-white'
                            : dm
                            ? 'bg-slate-700 text-slate-300'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-sm sm:text-base leading-snug break-words">
                        {choiceText}
                      </span>
                    </div>

                    {isAnswered && !activeExamMode && isRightChoice && (
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-500" />
                    )}
                    {isAnswered && !activeExamMode && isSelected && !isRightChoice && (
                      <XCircle className="w-5 h-5 shrink-0 text-rose-500" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* ========= 回答エリア：語句タップ整序モード ========= */}
          {effectiveModeForQuestion === 'builder' && (
            <div className="space-y-4">
              {/* 組み立てエリア */}
              <div
                className={`min-h-[88px] rounded-2xl border-2 border-dashed p-4 flex flex-wrap items-center gap-2 transition ${
                  isAnswered && !activeExamMode
                    ? isCurrentCorrect
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-rose-500 bg-rose-500/10'
                    : dm
                    ? 'border-slate-700 bg-slate-950/50'
                    : 'border-slate-300 bg-slate-50'
                }`}
              >
                {currentQuestion.builderPrefix && (
                  <span className={`text-sm sm:text-base font-medium mr-1 ${subTextCls}`}>
                    {currentQuestion.builderPrefix}
                  </span>
                )}

                {builderSelected.length === 0 ? (
                  <span className={`text-xs sm:text-sm ${subTextCls}`}>
                    下の語句チップを正しい順にタップして英文を完成させてください
                  </span>
                ) : (
                  builderSelected.map((chip) => (
                    <button
                      key={chip.id}
                      disabled={isAnswered}
                      onClick={() => handleReturnChunk(chip)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm sm:text-base shadow-sm active:scale-95 transition"
                    >
                      {chip.text}
                    </button>
                  ))
                )}

                {currentQuestion.builderSuffix && (
                  <span className={`text-sm sm:text-base font-medium ml-1 ${subTextCls}`}>
                    {currentQuestion.builderSuffix}
                  </span>
                )}
              </div>

              {/* 語句プール */}
              <div className="flex flex-wrap gap-2.5 min-h-[52px]">
                {builderPool.map((chip) => (
                  <button
                    key={chip.id}
                    disabled={isAnswered}
                    onClick={() => handlePickChunk(chip)}
                    className={`px-3.5 py-2.5 rounded-xl border-2 font-bold text-sm sm:text-base active:scale-95 transition ${
                      dm
                        ? 'bg-slate-800 border-slate-700 hover:border-indigo-400 text-slate-100'
                        : 'bg-white border-slate-200 hover:border-indigo-500 text-slate-800 shadow-sm'
                    }`}
                  >
                    {chip.text}
                  </button>
                ))}
              </div>

              {/* 整序操作ボタン */}
              {!isAnswered && (
                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    onClick={handleClearBuilder}
                    disabled={builderSelected.length === 0}
                    className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                      builderSelected.length === 0
                        ? 'opacity-40 cursor-not-allowed'
                        : dm
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    やり直す
                  </button>
                  <button
                    onClick={handleCheckBuilder}
                    disabled={builderPool.length > 0}
                    className={`px-6 py-3 rounded-2xl text-sm font-extrabold transition flex items-center gap-2 ${
                      builderPool.length > 0
                        ? dm
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25 active:scale-[0.98]'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    答え合わせをする
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ========= 解説＆音声パネル（演習モード解答後） ========= */}
          {isAnswered && !activeExamMode && (
            <div
              className={`rounded-2xl border p-5 space-y-4 animate-fadeIn ${
                isCurrentCorrect
                  ? dm
                    ? 'bg-emerald-950/30 border-emerald-500/40'
                    : 'bg-emerald-50/80 border-emerald-200'
                  : dm
                  ? 'bg-rose-950/30 border-rose-500/40'
                  : 'bg-rose-50/80 border-rose-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {isCurrentCorrect ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                  ) : (
                    <XCircle className="w-6 h-6 text-rose-500" />
                  )}
                  <span className={`font-extrabold text-lg ${isCurrentCorrect ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {isCurrentCorrect ? '正解！ナイス！' : '惜しい！ここを押さえよう'}
                  </span>
                </div>

                {/* 音声再生ボタン */}
                <button
                  onClick={() => speech.speak(currentQuestion.fullEn, `quiz-${currentQuestion.id}`)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                    speech.speakingId === `quiz-${currentQuestion.id}`
                      ? 'bg-indigo-600 text-white animate-pulse'
                      : dm
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  <Volume2 className="w-4 h-4" />
                  英文を聴く (R)
                </button>
              </div>

              {/* 完全英文 */}
              <div className={`rounded-xl p-3.5 ${dm ? 'bg-slate-900/80' : 'bg-white/90 border border-slate-200/70'}`}>
                <p className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${subTextCls}`}>正解の完全英文</p>
                <p className="font-bold text-base sm:text-lg leading-relaxed text-indigo-500">
                  {currentQuestion.fullEn}
                </p>
              </div>

              {/* 文法タグ & 詳細解説 */}
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {currentQuestion.grammar.map((tag) => (
                    <span
                      key={tag}
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                        dm ? 'bg-slate-800 text-indigo-300' : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                <p className={`text-sm leading-relaxed ${dm ? 'text-slate-300' : 'text-slate-700'}`}>
                  {currentQuestion.explanation}
                </p>
              </div>

              {/* 次へボタン */}
              <button
                onClick={handleNextQuestion}
                className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-sm sm:text-base shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 active:scale-[0.99] transition"
              >
                <span>{currentIndex + 1 < sessionQuestions.length ? '次の問題へ' : '結果を見る'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* PC向けショートカットガイド */}
        <div className={`hidden sm:flex items-center justify-center gap-4 text-xs ${subTextCls}`}>
          <span>ショートカット:</span>
          <span><kbd className={`px-1.5 py-0.5 rounded ${mutedBgCls}`}>1</kbd>〜<kbd className={`px-1.5 py-0.5 rounded ${mutedBgCls}`}>4</kbd> 選択</span>
          <span><kbd className={`px-1.5 py-0.5 rounded ${mutedBgCls}`}>Enter</kbd> 次へ</span>
          <span><kbd className={`px-1.5 py-0.5 rounded ${mutedBgCls}`}>R</kbd> 音声再生</span>
          <span><kbd className={`px-1.5 py-0.5 rounded ${mutedBgCls}`}>B</kbd> 付箋</span>
        </div>
      </div>
    );
  };

  // ---- C. 結果＆振り返り画面 ----
  const renderResult = () => {
    const total = sessionRecords.length;
    const correctCount = sessionRecords.filter((r) => r.correct).length;
    const wrongRecords = sessionRecords.filter((r) => !r.correct);
    const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    const rank =
      pct === 100
        ? { grade: 'S+', label: 'PERFECT MASTER!', color: 'from-amber-400 to-orange-500' }
        : pct >= 85
        ? { grade: 'S', label: '圧倒的な実力！', color: 'from-emerald-400 to-teal-500' }
        : pct >= 70
        ? { grade: 'A', label: 'あと少しで完璧！', color: 'from-indigo-400 to-violet-500' }
        : pct >= 50
        ? { grade: 'B', label: '着実に成長中！', color: 'from-sky-400 to-blue-500' }
        : { grade: 'C', label: '復習が伸びしろ！', color: 'from-rose-400 to-pink-500' };

    return (
      <div className="max-w-3xl mx-auto space-y-6 pb-12 animate-fadeIn">
        {/* スコアカード */}
        <div className={`rounded-3xl border p-6 sm:p-8 text-center space-y-5 ${cardCls}`}>
          <p className={`text-xs font-bold uppercase tracking-wider ${subTextCls}`}>{sessionTitle}</p>

          <div
            className={`inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br ${rank.color} text-white text-4xl font-black shadow-xl`}
          >
            {rank.grade}
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">{rank.label}</h2>
            <p className={`text-sm mt-1 ${subTextCls}`}>
              {total}問中 <span className="font-extrabold text-indigo-500">{correctCount}問正解</span>（正答率 {pct}%・タイム {formatDuration(elapsedSec)}）
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {wrongRecords.length > 0 && (
              <button
                onClick={() =>
                  startSession(
                    wrongRecords.map((r) => r.question),
                    '間違えた問題リベンジ',
                    { examMode: false, shuffle: false }
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-500/25 transition"
              >
                <RotateCcw className="w-4 h-4" />
                間違えた{wrongRecords.length}問を今すぐ復習
              </button>
            )}
            <button
              onClick={() => startSession(sessionQuestions, sessionTitle, { shuffle: true })}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 transition"
            >
              <RefreshCw className="w-4 h-4" />
              もう一度挑戦
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm transition ${
                dm ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <Home className="w-4 h-4" />
              ホームへ
            </button>
          </div>
        </div>

        {/* 全問レビューリスト */}
        <div className="space-y-3">
          <h3 className="font-extrabold text-lg">解答詳細レビュー</h3>
          {sessionRecords.map((rec, idx) => (
            <div
              key={idx}
              className={`rounded-2xl border p-4 sm:p-5 space-y-2.5 ${cardCls} ${
                rec.correct ? 'border-l-4 border-l-emerald-500' : 'border-l-4 border-l-rose-500'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  {rec.correct ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                  )}
                  <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-indigo-500/15 text-indigo-500">
                    No.{rec.question.no ?? rec.question.id}
                  </span>
                  <span className="text-sm font-bold">{rec.question.ja}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => speech.speak(rec.question.fullEn, `res-${rec.question.id}`)}
                    className={`p-1.5 rounded-lg transition ${mutedBgCls} hover:text-indigo-500`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => toggleBookmark(rec.question.id)}
                    className={`p-1.5 rounded-lg transition ${
                      progress[rec.question.id]?.bookmarked ? 'text-amber-500 bg-amber-500/15' : mutedBgCls
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${progress[rec.question.id]?.bookmarked ? 'fill-amber-500' : ''}`} />
                  </button>
                </div>
              </div>

              {!rec.correct && (
                <div className="text-xs sm:text-sm text-rose-500 font-semibold">
                  あなたの解答: {rec.userAnswer}
                </div>
              )}
              <div className="text-sm sm:text-base font-bold text-indigo-500">{rec.question.fullEn}</div>
              <p className={`text-xs leading-relaxed ${subTextCls}`}>{rec.question.explanation}</p>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // ---- D. 全70問リファレンス＆赤シート暗記帳 ----
  const renderReference = () => {
    return (
      <div className="space-y-5 pb-12 animate-fadeIn">
        {/* ヘッダー＆赤シートトグル */}
        <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${cardCls}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-extrabold text-lg flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-500" />
                全70問 暗記帳＆リファレンス
              </h2>
              <p className={`text-xs mt-0.5 ${subTextCls}`}>
                検索・絞り込み・音声確認。赤シートONで答えを隠してタップ確認できます
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  sound.playTap();
                  setRedSheetMode((prev) => !prev);
                  setRevealedIds({});
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition ${
                  redSheetMode
                    ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-500/20'
                    : dm
                    ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {redSheetMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                赤シート {redSheetMode ? 'ON' : 'OFF'}
              </button>

              {filteredReferenceQuestions.length > 0 && (
                <button
                  onClick={() =>
                    startSession(filteredReferenceQuestions, `絞り込み特訓 (${filteredReferenceQuestions.length}問)`)
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  この{filteredReferenceQuestions.length}問を解く
                </button>
              )}
            </div>
          </div>

          {/* 検索＆フィルタ */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${subTextCls}`} />
              <input
                type="text"
                value={refSearch}
                onChange={(e) => setRefSearch(e.target.value)}
                placeholder="日本語・英語・文法タグ（例: suggest, 倒置, 15）で検索..."
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none transition ${
                  dm
                    ? 'bg-slate-950/60 border-slate-700 text-white focus:border-indigo-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
                }`}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={refSection}
                onChange={(e) => setRefSection(e.target.value)}
                className={`px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-bold outline-none ${
                  dm ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <option value="all">全セクション (70)</option>
                {activeSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={refFilter}
                onChange={(e) => setRefFilter(e.target.value)}
                className={`px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-bold outline-none ${
                  dm ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <option value="all">すべて表示</option>
                <option value="weak">要復習のみ</option>
                <option value="bookmarked">付箋のみ</option>
                <option value="mastered">習得済みのみ</option>
              </select>
            </div>
          </div>
        </div>

        {/* 問題カードリスト */}
        <div className="space-y-3">
          {filteredReferenceQuestions.length === 0 ? (
            <div className={`rounded-2xl border p-10 text-center ${cardCls}`}>
              <p className={`text-sm font-semibold ${subTextCls}`}>条件に一致する問題が見つかりませんでした。</p>
            </div>
          ) : (
            filteredReferenceQuestions.map((q) => {
              const p = progress[q.id];
              const isHidden = redSheetMode && !revealedIds[q.id];

              return (
                <div key={q.id} className={`rounded-2xl border p-4 sm:p-5 space-y-2.5 transition ${cardCls}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-indigo-500/15 text-indigo-500 text-xs font-extrabold">
                        No.{q.no ?? q.id}
                      </span>
                      <span className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${mutedBgCls}`}>
                        {q.sectionLabel}
                      </span>
                      {p?.lastResult === 'correct' && (
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-500 text-[11px] font-bold">
                          習得済
                        </span>
                      )}
                      {p?.lastResult === 'wrong' && (
                        <span className="px-2 py-0.5 rounded-lg bg-rose-500/15 text-rose-500 text-[11px] font-bold">
                          要復習
                        </span>
                      )}
                      {q.grammar.map((g) => (
                        <span key={g} className={`text-[11px] font-semibold ${subTextCls}`}>
                          #{g}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => speech.speak(q.fullEn, `ref-${q.id}`)}
                        className={`p-2 rounded-xl transition ${
                          speech.speakingId === `ref-${q.id}`
                            ? 'bg-indigo-600 text-white'
                            : `${mutedBgCls} hover:text-indigo-500`
                        }`}
                        aria-label="音声再生"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => toggleBookmark(q.id)}
                        className={`p-2 rounded-xl transition ${
                          p?.bookmarked ? 'bg-amber-500/15 text-amber-500' : mutedBgCls
                        }`}
                        aria-label="ブックマーク"
                      >
                        <Bookmark className={`w-4 h-4 ${p?.bookmarked ? 'fill-amber-500' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <p className="font-bold text-sm sm:text-base">{q.ja}</p>

                  {/* 英文（赤シート時はタップで開閉） */}
                  <div
                    onClick={() => {
                      if (redSheetMode) {
                        sound.playTap();
                        setRevealedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }));
                      }
                    }}
                    className={`rounded-xl p-3.5 transition ${
                      redSheetMode ? 'cursor-pointer select-none' : ''
                    } ${
                      isHidden
                        ? 'bg-rose-600/90 text-transparent hover:bg-rose-600'
                        : dm
                        ? 'bg-slate-950/60 text-indigo-300'
                        : 'bg-indigo-50/70 text-indigo-700'
                    }`}
                  >
                    <div className="relative">
                      <p className={`font-bold text-sm sm:text-base ${isHidden ? 'opacity-0' : 'opacity-100'}`}>
                        {q.fullEn}
                      </p>
                      {isHidden && (
                        <span className="absolute inset-0 flex items-center justify-center text-white text-xs font-bold gap-1.5">
                          <Eye className="w-4 h-4" /> タップして正解を表示
                        </span>
                      )}
                    </div>
                  </div>

                  {!isHidden && <p className={`text-xs leading-relaxed ${subTextCls}`}>{q.explanation}</p>}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  // ---- E. 分析＆70問ヒートマップ画面 ----
  const renderAnalytics = () => {
    return (
      <div className="space-y-6 pb-12 animate-fadeIn">
        {/* KPI 4カード */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: '総合習得率', value: `${metrics.masteryRate}%`, sub: `${metrics.mastered}/70 問`, icon: Target, color: 'text-indigo-500 bg-indigo-500/15' },
            { label: '通算正答率', value: `${metrics.accuracyRate}%`, sub: `総解答 ${stats.totalAnswered}回`, icon: Award, color: 'text-emerald-500 bg-emerald-500/15' },
            { label: '最高連続正解', value: `${stats.bestStreak}`, sub: 'Combo Record', icon: Flame, color: 'text-amber-500 bg-amber-500/15' },
            { label: '要復習・付箋', value: `${metrics.weak} / ${metrics.bookmarked}`, sub: '苦手 / ブックマーク', icon: Bookmark, color: 'text-rose-500 bg-rose-500/15' }
          ].map((item, i) => (
            <div key={i} className={`rounded-2xl border p-4 sm:p-5 ${cardCls}`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${item.color}`}>
                <item.icon className="w-5 h-5" />
              </div>
              <p className={`text-xs font-bold ${subTextCls}`}>{item.label}</p>
              <p className="text-2xl font-extrabold mt-0.5">{item.value}</p>
              <p className={`text-[11px] mt-1 ${subTextCls}`}>{item.sub}</p>
            </div>
          ))}
        </div>

        {/* 70問習得ヒートマップ */}
        <div className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${cardCls}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-base sm:text-lg">全70問 習得マップ</h3>
              <p className={`text-xs ${subTextCls}`}>番号をタップすると、その問題からすぐに演習を開始できます</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500" /> 習得</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-rose-500" /> 要復習</span>
              <span className="flex items-center gap-1.5"><span className={`w-3 h-3 rounded ${dm ? 'bg-slate-800' : 'bg-slate-200'}`} /> 未学習</span>
            </div>
          </div>

          <div className="grid grid-cols-7 sm:grid-cols-10 gap-2">
            {activeQuestions.map((q) => {
              const p = progress[q.id];
              const tileStyle =
                p?.lastResult === 'correct'
                  ? 'bg-emerald-500 text-white hover:bg-emerald-400 shadow-sm shadow-emerald-500/20'
                  : p?.lastResult === 'wrong'
                  ? 'bg-rose-500 text-white hover:bg-rose-400 shadow-sm shadow-rose-500/20'
                  : dm
                  ? 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200';

              return (
                <button
                  key={q.id}
                  onClick={() => startSession([q], `ピンポイント演習 No.${q.no ?? q.id}`, { shuffle: false, examMode: false })}
                  className={`relative h-10 rounded-xl font-extrabold text-xs sm:text-sm transition active:scale-95 ${tileStyle}`}
                  title={`No.${q.no ?? q.id}: ${q.ja}`}
                >
                  {q.no ?? q.id}
                  {p?.bookmarked && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-slate-900" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 最近の学習履歴 & データリセット */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className={`lg:col-span-2 rounded-2xl border p-5 space-y-3 ${cardCls}`}>
            <h3 className="font-extrabold text-base">最近のトレーニング履歴</h3>
            {(!stats.sessions || stats.sessions.length === 0) ? (
              <p className={`text-sm py-6 text-center ${subTextCls}`}>まだ完了したトレーニング履歴がありません。</p>
            ) : (
              <div className="space-y-2">
                {stats.sessions.slice(0, 8).map((s) => (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between gap-3 p-3 rounded-xl ${mutedBgCls}`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">{s.title}</p>
                      <p className={`text-xs ${subTextCls}`}>
                        {s.date} ・ タイム {formatDuration(s.duration)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`text-sm font-extrabold ${
                          s.score >= 80 ? 'text-emerald-500' : s.score >= 50 ? 'text-amber-500' : 'text-rose-500'
                        }`}
                      >
                        {s.score}%
                      </span>
                      <p className={`text-[11px] ${subTextCls}`}>
                        {s.correct}/{s.total}問
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={`rounded-2xl border p-5 flex flex-col justify-between space-y-4 ${cardCls}`}>
            <div className="space-y-2">
              <h3 className="font-extrabold text-base">学習データの管理</h3>
              <p className={`text-xs leading-relaxed ${subTextCls}`}>
                進捗・ブックマーク・履歴はブラウザに自動保存されています。テスト前に最初からやり直したい場合は初期化できます。
              </p>
            </div>
            <button
              onClick={() => setResetModalOpen(true)}
              className="w-full py-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              <Trash2 className="w-4 h-4" />
              全学習記録をリセット
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================================
  // 7. 全体レイアウト（ヘッダー・設定ドロワー・メイン・モバイルボトムナビ）
  // ============================================================================
  const renderMainView = () => {
    switch (activeTab) {
      case 'quiz':
        return renderQuiz();
      case 'battle':
        return renderBattle();
      case 'online':
        return renderOnline();
      case 'result':
        return renderResult();
      case 'reference':
        return renderReference();
      case 'analytics':
        return renderAnalytics();
      case 'dashboard':
      default:
        return renderDashboard();
    }
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        dm ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* スタイル微調整 */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.25s ease-out forwards;
        }
      `}</style>

      {/* ヘッダー */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl ${
          dm ? 'bg-slate-950/80 border-slate-800/80' : 'bg-white/80 border-slate-200/80'
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <button
            onClick={() => {
              speech.stop();
              setActiveTab('dashboard');
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/25">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-sm sm:text-base tracking-tight block leading-none">
                英文法・語法マスター
              </span>
              <span className={`text-[11px] font-semibold ${subTextCls}`}>{dataset === 'vision' ? 'Vision Quest 修行プリント①' : 'スクランブル 修行プリント②'}</span>
            </div>
          </button>

          {/* デスクトップナビゲーション */}
          <nav className="hidden md:flex items-center gap-1">
            {[
              { id: 'dashboard', label: 'ホーム', icon: Home },
              { id: 'reference', label: '全70問 暗記帳', icon: List },
              { id: 'analytics', label: '分析・マップ', icon: BarChart3 }
            ].map((nav) => {
              const active = activeTab === nav.id || (nav.id === 'dashboard' && (activeTab === 'quiz' || activeTab === 'result'));
              return (
                <button
                  key={nav.id}
                  onClick={() => {
                    speech.stop();
                    setActiveTab(nav.id);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : dm
                      ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <nav.icon className="w-4 h-4" />
                  {nav.label}
                </button>
              );
            })}
          </nav>

          {/* 右側ユーティリティ */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))}
              className={`p-2.5 rounded-xl transition ${mutedBgCls} ${
                settings.soundEnabled ? 'text-indigo-500' : subTextCls
              }`}
              aria-label="効果音切替"
              title="効果音 ON/OFF"
            >
              {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setSettings((s) => ({ ...s, darkMode: !s.darkMode }))}
              className={`p-2.5 rounded-xl transition ${mutedBgCls}`}
              aria-label="テーマ切替"
              title="ダーク / ライト切替"
            >
              {dm ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>
            <button
              onClick={() => setShowSettingsDrawer(true)}
              className={`p-2.5 rounded-xl transition ${mutedBgCls}`}
              aria-label="詳細設定"
              title="学習設定"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main className="max-w-5xl mx-auto px-4 pt-6 pb-24 md:pb-10">{renderMainView()}</main>

      {/* モバイル用ボトムナビゲーション */}
      {activeTab !== 'quiz' && (
        <nav
          className={`md:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-xl px-4 py-2 flex items-center justify-around ${
            dm ? 'bg-slate-950/90 border-slate-800' : 'bg-white/90 border-slate-200'
          }`}
        >
          {[
            { id: 'dashboard', label: 'ホーム', icon: Home },
            { id: 'reference', label: '暗記帳', icon: List },
            { id: 'analytics', label: '分析', icon: BarChart3 }
          ].map((nav) => {
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                onClick={() => {
                  speech.stop();
                  setActiveTab(nav.id);
                }}
                className={`flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl transition ${
                  active ? 'text-indigo-500' : subTextCls
                }`}
              >
                <nav.icon className="w-5 h-5" />
                <span className="text-[11px] font-bold">{nav.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* 詳細設定ドロワー */}
      {showSettingsDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
          <div
            className={`w-full max-w-sm h-full p-6 overflow-y-auto shadow-2xl space-y-6 ${
              dm ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-500" />
                学習・音声設定
              </h3>
              <button
                onClick={() => setShowSettingsDrawer(false)}
                className={`p-2 rounded-xl ${mutedBgCls}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* 音声自動読み上げ */}
              <div className={`p-4 rounded-2xl flex items-center justify-between gap-3 ${mutedBgCls}`}>
                <div className="flex items-center gap-3">
                  <Headphones className="w-5 h-5 text-indigo-500 shrink-0" />
                  <div>
                    <p className="font-bold text-sm">正解後に自動発音</p>
                    <p className={`text-xs ${subTextCls}`}>ネイティブ英語音声を自動再生</p>
                  </div>
                </div>
                <button
                  onClick={() => setSettings((s) => ({ ...s, autoSpeak: !s.autoSpeak }))}
                  className={`w-12 h-7 rounded-full transition relative ${
                    settings.autoSpeak ? 'bg-indigo-600' : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${
                      settings.autoSpeak ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              {/* 読み上げスピード */}
              <div className={`p-4 rounded-2xl space-y-2.5 ${mutedBgCls}`}>
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>英語音声スピード</span>
                  <span className="text-indigo-500">{settings.speechRate}x</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[0.75, 1.0, 1.25].map((r) => (
                    <button
                      key={r}
                      onClick={() => setSettings((s) => ({ ...s, speechRate: r }))}
                      className={`py-2 rounded-xl text-xs font-bold transition ${
                        settings.speechRate === r
                          ? 'bg-indigo-600 text-white'
                          : dm
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-white text-slate-700'
                      }`}
                    >
                      {r === 0.75 ? 'ゆっくり (0.75x)' : r === 1.0 ? '標準 (1.0x)' : '速め (1.25x)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* デフォルト解答方式 */}
              <div className={`p-4 rounded-2xl flex items-center justify-between gap-3 ${mutedBgCls}`}>
                <div>
                  <p className="font-bold text-sm">本番テストモード</p>
                  <p className={`text-xs ${subTextCls}`}>1問ごとの解説を隠し最後に一括採点</p>
                </div>
                <button
                  onClick={() => setSettings((s) => ({ ...s, examMode: !s.examMode }))}
                  className={`w-12 h-7 rounded-full transition relative ${
                    settings.examMode ? 'bg-amber-500' : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${
                      settings.examMode ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowSettingsDrawer(false)}
              className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition"
            >
              閉じる
            </button>
          </div>
        </div>
      )}

      {/* データ初期化確認モーダル */}
      <ConfirmModal
        open={resetModalOpen}
        title="学習記録をすべて削除しますか？"
        message="習得状況、ブックマーク、トレーニング履歴がすべて初期化されます。この操作は取り消せません。"
        confirmLabel="リセットする"
        onConfirm={handleResetAllData}
        onCancel={() => setResetModalOpen(false)}
        darkMode={dm}
      />
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <VisionQuestApp />
    </AppErrorBoundary>
  );
}