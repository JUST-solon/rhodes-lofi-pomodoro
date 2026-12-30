export type OperatorId = 'amiya' | 'texas' | 'wisadel' | 'kaltsit' | 'exusiai' | 'muelsyse';

export type TimerPhase = 'focus' | 'shortBreak' | 'longBreak';

export type StageCharacterMode = 'study' | 'live2d' | 'skins';

export type StudyPropMode = 'read' | 'blueprint';

export type StageViewPreset = 'portrait' | 'full' | 'closeup';

export type DormActionMode = 'auto' | 'Sit' | 'Relax' | 'Move' | 'Special' | 'Interact' | 'Sleep';

export type Live2DActionMode = 'Idle' | 'Interact' | 'Special';

export type ExpressionMood = 'neutral' | 'focus' | 'happy' | 'shy' | 'sleepy' | 'smug' | 'surprised';

export type SceneryId =
  | 'cozy_dorm'
  | 'cozy_canteen'
  | 'cozy_courtyard'
  | 'cozy_town_sun'
  | 'cozy_manor_study'
  | 'penguin_bar'
  | 'kjerag_cabin'
  | 'ri_deck_sunset';

export type WeatherEffect = 'sunbeams' | 'rain' | 'snow' | 'embers' | 'dust';

export interface SceneryConfig {
  id: SceneryId;
  name: string;
  subtitle: string;
  image: string;
  weather: WeatherEffect;
  overlayGradient: string;
  lampGlowColor: string;
  bgFilter: string;
  recommendedAmbient?: Partial<Record<AmbientChannelId, number>>;
}

export type AmbientChannelId = 'rain' | 'wind' | 'cafe' | 'fire' | 'keyboard' | 'ship';

export interface AmbientChannelMeta {
  id: AmbientChannelId;
  name: string;
  subtitle: string;
  icon: string;
}

export interface LofiTrack {
  id: string;
  title: string;
  artist: string;
  mood: string;
  bpm: number;
  durationLabel: string;
  isCustom?: boolean;
  customUrl?: string;
  synthPresetIndex?: number;
}

export interface OperatorSkin {
  id: string;
  name: string;
  series: string;
  image: string;
  portraitScale: number;
  portraitOffsetX: number;
  portraitOffsetY: number;
  fullScale: number;
  fullOffsetY: number;
}

export interface SpineLive2DConfig {
  basePath: string; // e.g. /assets/spine/live2d/amiya
  title: string;    // e.g. 寰宇独奏 · Live2D 动态骨骼
  /** World X/Y of visual focal point (torso/face) for Portrait view */
  centerX: number;
  centerY: number;
  /** Orthographic viewport height in Spine world units for Portrait / Full / Closeup */
  portraitHeight: number;
  fullHeight: number;
  fullCenterY: number;
  hasStart: boolean;
  animations: string[];
}

export interface SpineDormConfig {
  basePath: string; // e.g. /assets/spine/dorm/amiya
  title: string;    // e.g. 报童 · 基建动作小人
  hasSpecial: boolean;
  animations: string[];
}

export interface FocusActivityItem {
  mode: 'write' | 'read' | 'study' | 'music';
  label: string;
}

export interface StoryChoice {
  text: string;
  trustBonus: number;
  replySpeaker: string;
  replyLines: { text: string; expression?: ExpressionMood }[];
}

export interface StoryLine {
  speaker: string; // 'operator' | 'doctor' | 'narrator'
  text: string;
  expression?: ExpressionMood;
  artVariant?: 'base' | 'e2';
  choices?: StoryChoice[];
}

export interface StoryChapter {
  id: string;
  chapterNumber: number;
  title: string;
  subtitle: string;
  requiredBondLevel: number;
  sceneryId: SceneryId;
  summary: string;
  lines: StoryLine[];
}

export interface OperatorProfile {
  id: OperatorId;
  name: string;
  codename: string;
  faction: string;
  title: string;
  race: string;
  accentColor: string;
  secondaryColor: string;
  avatar: string;
  defaultSkinId: string;
  defaultSceneryId: SceneryId;
  live2d: SpineLive2DConfig;
  dorm: SpineDormConfig;
  skins: OperatorSkin[];
  focusActivities: FocusActivityItem[];
  mascotName: string;
  mascotBadge: string;
  mascotHint: string;
  mascotEasterEggLine: string;
  quote: string;
  welcomeGreeting: string;
  farewellLines: string[];
  focusLines: string[];
  pokeDuringFocusLines: string[];
  breakLines: string[];
  hydrationPrompt: {
    question: string;
    choices: { label: string; reply: string }[];
  };
  taskDoneLines: string[];
  idleChatTopics: {
    topicTitle: string;
    prompt: string;
    choices: { label: string; reply: string; mood: ExpressionMood }[];
  }[];
  chapters: StoryChapter[];
}

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
  priority: 'normal' | 'high';
  createdAt: number;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface DiaryEntry {
  dateKey: string; // YYYY-MM-DD
  mood: 'calm' | 'focused' | 'tired' | 'inspired';
  content: string;
  operatorId: OperatorId;
  updatedAt: number;
}

export interface FocusDayRecord {
  dateKey: string; // YYYY-MM-DD
  minutes: number;
  pomodoros: number;
}

export interface ChatLogEntry {
  id: string;
  timestamp: number;
  operatorId: OperatorId;
  speaker: string;
  text: string;
  tag: 'chat' | 'focus' | 'break' | 'story' | 'system';
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  referenceNote: string;
}

export interface OperatorBondState {
  exp: number;
  level: number;
  completedChapters: string[];
  mascotClicks: number;
}

export interface ActiveDialogueBubble {
  id: string;
  speaker: string;
  text: string;
  mood?: ExpressionMood;
  voiceTag?: string;
  voiceSlot?: 'CN_001' | 'CN_042' | 'CN_002' | 'CN_007' | 'CN_011' | 'CN_018' | 'CN_029' | 'CN_034';
  choices?: {
    label: string;
    onSelect: () => void;
  }[];
}
