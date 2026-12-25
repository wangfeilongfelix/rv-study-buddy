import { AISettings, KidWord, TripDayProgress, WordRootEntry } from '../types';

const KEYS = {
  TRIP_DAYS: 'starroad_trip_days_v1',
  CURRENT_DAY: 'starroad_current_day_v1',
  CUSTOM_WORDS: 'starroad_custom_kid_words_v1',
  WRONG_WORDS: 'starroad_wrong_words_v1',
  WRONG_LETTERS: 'starroad_wrong_letters_v1',
  MASTERED_ROOT_WORDS: 'starroad_mastered_root_words_v1',
  CUSTOM_ROOTS: 'starroad_custom_roots_v1',
  AI_SETTINGS: 'starroad_ai_settings_v1',
  KID_NAME: 'starroad_kid_name_v1',
  POKEMON_TRAINER: 'starroad_pokemon_trainer_v1',
};

export interface PokemonTrainerState {
  partnerId: string;
  caughtIds: string[];
  pokeBalls: number;
  greatBalls: number;
  xp: number;
  energyCharge: number; // 0..2, hits 3 -> awards a Poké Ball!
}

export const DEFAULT_TRAINER_STATE: PokemonTrainerState = {
  partnerId: 'pikachu',
  caughtIds: ['pikachu'],
  pokeBalls: 2, // Start with 2 gift Poké Balls so she gets an exciting first catch tonight!
  greatBalls: 0,
  xp: 15,
  energyCharge: 0,
};

export function getTrainerState(): PokemonTrainerState {
  return {
    ...DEFAULT_TRAINER_STATE,
    ...safeRead<Partial<PokemonTrainerState>>(KEYS.POKEMON_TRAINER, {}),
  };
}

export function saveTrainerState(state: PokemonTrainerState) {
  safeWrite(KEYS.POKEMON_TRAINER, state);
}

export function rewardTrainerProgress(opts: { xp?: number; bonusBall?: boolean; greatBall?: boolean }): {
  next: PokemonTrainerState;
  earnedBall: boolean;
} {
  const cur = getTrainerState();
  const addXp = opts.xp ?? 12;
  let energy = cur.energyCharge + 1;
  let pokeBalls = cur.pokeBalls + (opts.bonusBall ? 1 : 0);
  let greatBalls = cur.greatBalls + (opts.greatBall ? 1 : 0);
  let earnedBall = Boolean(opts.bonusBall || opts.greatBall);

  if (energy >= 2) {
    energy = 0;
    pokeBalls += 1;
    earnedBall = true;
  }

  const next: PokemonTrainerState = {
    ...cur,
    xp: cur.xp + addXp,
    energyCharge: energy,
    pokeBalls,
    greatBalls,
  };
  saveTrainerState(next);
  return { next, earnedBall };
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function getInitialTripDays(): TripDayProgress[] {
  const saved = safeRead<TripDayProgress[] | null>(KEYS.TRIP_DAYS, null);
  if (saved && saved.length === 10) return saved;
  return Array.from({ length: 10 }, (_, i) => ({
    day: i + 1,
    kidStars: 0,
    adultStars: 0,
    kidTasks: [],
    adultTasks: [],
  }));
}

export function saveTripDays(days: TripDayProgress[]) {
  safeWrite(KEYS.TRIP_DAYS, days);
}

export function getCurrentTripDay(): number {
  return safeRead<number>(KEYS.CURRENT_DAY, 1);
}

export function saveCurrentTripDay(day: number) {
  safeWrite(KEYS.CURRENT_DAY, Math.max(1, Math.min(10, day)));
}

export function awardStar(who: 'kid' | 'adult', taskLabel: string): TripDayProgress[] {
  const days = getInitialTripDays();
  const curDay = getCurrentTripDay();
  const updated = days.map((d) => {
    if (d.day !== curDay) return d;
    if (who === 'kid') {
      const tasks = d.kidTasks.includes(taskLabel) ? d.kidTasks : [...d.kidTasks, taskLabel];
      return { ...d, kidStars: d.kidStars + 1, kidTasks: tasks };
    } else {
      const tasks = d.adultTasks.includes(taskLabel) ? d.adultTasks : [...d.adultTasks, taskLabel];
      return { ...d, adultStars: d.adultStars + 1, adultTasks: tasks };
    }
  });
  saveTripDays(updated);
  return updated;
}

export function getCustomKidWords(): KidWord[] {
  return safeRead<KidWord[]>(KEYS.CUSTOM_WORDS, []);
}

export function saveCustomKidWords(words: KidWord[]) {
  safeWrite(KEYS.CUSTOM_WORDS, words);
}

export function getWrongWords(): string[] {
  return safeRead<string[]>(KEYS.WRONG_WORDS, []);
}

export function toggleWrongWord(word: string, add: boolean): string[] {
  const cur = getWrongWords();
  const lower = word.toLowerCase();
  const next = add
    ? cur.includes(lower) ? cur : [...cur, lower]
    : cur.filter((w) => w !== lower);
  safeWrite(KEYS.WRONG_WORDS, next);
  return next;
}

export function getWrongLetters(): string[] {
  return safeRead<string[]>(KEYS.WRONG_LETTERS, []);
}

export function toggleWrongLetter(letter: string, add: boolean): string[] {
  const cur = getWrongLetters();
  const lower = letter.toLowerCase();
  const next = add
    ? cur.includes(lower) ? cur : [...cur, lower]
    : cur.filter((l) => l !== lower);
  safeWrite(KEYS.WRONG_LETTERS, next);
  return next;
}

export function getMasteredRootWords(): string[] {
  return safeRead<string[]>(KEYS.MASTERED_ROOT_WORDS, []);
}

export function toggleMasteredRootWord(word: string): string[] {
  const cur = getMasteredRootWords();
  const lower = word.toLowerCase();
  const next = cur.includes(lower) ? cur.filter((w) => w !== lower) : [...cur, lower];
  safeWrite(KEYS.MASTERED_ROOT_WORDS, next);
  return next;
}

export function getCustomRoots(): WordRootEntry[] {
  return safeRead<WordRootEntry[]>(KEYS.CUSTOM_ROOTS, []);
}

export function saveCustomRoots(roots: WordRootEntry[]) {
  safeWrite(KEYS.CUSTOM_ROOTS, roots);
}

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'gemini',
  apiKey: '',
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'gemini-2.0-flash',
  useProxy: true,
};

export function getAISettings(): AISettings {
  return { ...DEFAULT_AI_SETTINGS, ...safeRead<Partial<AISettings>>(KEYS.AI_SETTINGS, {}) };
}

export function saveAISettings(settings: AISettings) {
  safeWrite(KEYS.AI_SETTINGS, settings);
}

export function getKidName(): string {
  return safeRead<string>(KEYS.KID_NAME, '小宝贝');
}

export function saveKidName(name: string) {
  safeWrite(KEYS.KID_NAME, name.trim() || '小宝贝');
}
