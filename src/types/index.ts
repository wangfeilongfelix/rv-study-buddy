export type AppRole = 'home' | 'kid' | 'adult';

export type KidTab = 'letters' | 'words' | 'pinyin' | 'speaking' | 'pokemon';
export type AdultTab = 'roots' | 'speaking' | 'settings';

export interface LetterItem {
  upper: string;
  lower: string;
  namePron: string;
  phonics: string;
  phonicsTip: string;
  word: string;
  wordCn: string;
  emoji: string;
  confusable?: string;
  strokeTip: string;
}

export interface KidWord {
  id: string;
  word: string;
  cn: string;
  emoji: string;
  category: string;
  phonicsHint: string;
  sentence: string;
  sentenceCn: string;
  isCustom?: boolean;
}

export interface PinyinSymbol {
  symbol: string;
  group: 'initial' | 'single_final' | 'compound_final' | 'nasal_front' | 'nasal_back' | 'whole';
  audioId: string;
  readChar: string; // Standard elementary-school calling character (呼读音)
  rhyme: string; // Kid-friendly memory chant
  exampleWord: string;
  examplePinyin: string;
  emoji: string;
  confusable?: string;
}

export interface PinyinBlendEntry {
  syllable: string; // e.g. 'ba'
  initial: string;
  medial?: string;
  final: string;
  tones: [
    { marked: string; char: string; word: string; emoji: string } | null,
    { marked: string; char: string; word: string; emoji: string } | null,
    { marked: string; char: string; word: string; emoji: string } | null,
    { marked: string; char: string; word: string; emoji: string } | null
  ];
  uRuleNote?: string;
}

export interface RootWord {
  word: string;
  phonetic: string;
  pos: string;
  meaning: string;
  formula: string;
  logic: string;
  example: string;
  exampleCn: string;
  tier: 'core' | 'advanced';
}

export interface WordRootEntry {
  id: string;
  root: string;
  variants?: string;
  meaning: string;
  origin: string;
  icon: string;
  category: '旅游探索' | '动作感知' | '方向移动' | '表达思维' | '构建变化' | '自然人文';
  coreImage: string;
  words: RootWord[];
  story: string;
  storyCn: string;
  quiz: {
    targetWord: string;
    formulaHint: string;
    question: string;
    options: string[];
    answerIndex: number;
    explanation: string;
  };
  isCustom?: boolean;
}

export interface SpeakingTurn {
  speaker: 'ai' | 'user';
  en: string;
  cn: string;
  tip?: string;
  audioId?: string;
}

export interface SpeakingScenario {
  id: string;
  audience: 'kid' | 'adult';
  title: string;
  subtitle: string;
  emoji: string;
  tag: string;
  color: string;
  turns: SpeakingTurn[];
  aiSystemPrompt: string;
}

export interface AISettings {
  provider: 'gemini' | 'openai';
  apiKey: string;
  baseUrl: string;
  model: string;
  useProxy: boolean;
}

export interface TripDayProgress {
  day: number; // 1..10
  kidStars: number;
  adultStars: number;
  kidTasks: string[];
  adultTasks: string[];
}
