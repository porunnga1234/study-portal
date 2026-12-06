export type UnitId = 'battery' | 'electrolysis' | 'rate';
export type SourceName = '問題集' | '基本トレ' | '授業プリント';
export type QuestionType = 'choice' | 'electrode_knock' | 'input' | 'calc_step';

export interface QuestionOption {
  id: string;
  label: string;
  isCorrect: boolean;
  explanation: string;
  relatedSheetId?: string;
}

export interface CalcStep {
  stepTitle: string;
  formula: string;
  calculation: string;
  intermediateResult: string;
}

export interface SvgDiagramConfig {
  type: string;
  leftMetal?: string;
  rightMetal?: string;
  anode?: string;
  cathode?: string;
  solution?: string;
  electrolyte?: string;
  cellA?: string;
  cellB?: string;
  cell1?: string;
  cell2?: string;
  reactant?: string;
  product?: string;
  peak?: string;
}

export interface Question {
  id: string;
  unit: UnitId;
  subtopic: string;
  source: SourceName;
  sourceRef: string;
  difficulty: number;
  type: QuestionType;
  modes: string[];
  prompt: string;
  svgDiagram?: SvgDiagramConfig | null;
  options?: QuestionOption[];
  displayAnswer?: string;
  acceptedAnswers?: string[];
  keyboardPresets?: string[];
  explanation?: string;
  commonMistakes?: string[];
  relatedSheetId?: string;
  givenConstants?: string;
  steps?: CalcStep[];
  finalAnswer?: string;
}

export interface MemorizeSegment {
  text: string;
  cloak?: 'term' | 'formula';
}

export interface MemorizeItem {
  id: string;
  heading: string;
  segments: MemorizeSegment[];
}

export interface MemorizeSheet {
  id: string;
  unit: UnitId;
  title: string;
  source: string;
  items: MemorizeItem[];
}

export interface PracticalBatteryRow {
  category: string;
  name: string;
  anode: string;
  electrolyte: string;
  cathode: string;
  voltage: string;
  usage: string;
  note?: string;
}

export interface CatalystRow {
  reaction: string;
  catalyst: string;
  note: string;
}

export interface MemorizeData {
  version: string;
  sheets: MemorizeSheet[];
  tables: {
    practicalBatteries: {
      title: string;
      source: string;
      rows: PracticalBatteryRow[];
    };
    catalystComparison: {
      title: string;
      source: string;
      rows: CatalystRow[];
    };
  };
  electrolysisFlowchart: {
    title: string;
    source: string;
    cathode: { title: string; steps: { condition: string; result: string; equation: string }[] };
    anode: { title: string; steps: { condition: string; result: string; equation: string }[] };
  };
}

export type CloakLevel = 'term' | 'formula' | 'all';
export type MasteryStatus = 'unseen' | 'mastered' | 'shaky';

// ==========================================
// Phase 3: Online Battle & Lobby Chat Types
// ==========================================

export type BattleUnitFilter = 'all' | UnitId;
export type BattleSourceFilter = 'all' | SourceName;
export type BattleMode = 'choice' | 'electrode_knock' | 'mix';

export interface BattleRules {
  unit: BattleUnitFilter;
  source: BattleSourceFilter;
  mode: BattleMode;
  questionCount: number;
  timeLimitSec: number;
  lifeMode: boolean;
}

export interface PlayerAnswer {
  choiceId?: string;
  inputText?: string;
  isCorrect: boolean;
  timeMs: number;
  pointsEarned: number;
}

export interface BattlePlayer {
  id: string;
  name: string;
  isBot?: boolean;
  ready: boolean;
  score: number;
  combo: number;
  maxCombo: number;
  life: number;
  answers: Record<number, PlayerAnswer>;
}

export type ChatMessageType = 'text' | 'quick' | 'question_card';

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  type: ChatMessageType;
  text: string;
  questionId?: string;
  timestamp: number;
}

export interface BattleRoomMeta {
  hostId: string;
  status: 'waiting' | 'playing' | 'finished';
  rules: BattleRules;
  createdAt: number;
}

export interface BattleRoom {
  roomId: string;
  meta: BattleRoomMeta;
  players: Record<string, BattlePlayer>;
  questionIds: string[];
  currentQIndex: number;
  chat: Record<string, ChatMessage>;
}

export type AppTab = 'home' | 'memorize' | 'quiz' | 'battle';
