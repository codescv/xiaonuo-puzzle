import { create } from 'zustand';
import { STICKER_WORDS } from '../data/catalog';
import type { CustomWord, GameSettings, JigsawGridSize, PlayMode, ScreenRoute, WorldId } from '../data/types';
import { soundEngine } from '../engine/audio';

const STORAGE_KEY = 'xiaonuo_puzzle_state_v1';
const MAX_CUSTOM_WORDS = 40;
const MAX_IMAGE_DATA_URL_LEN = 120_000;
const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const BUILTIN_STICKER_IDS = new Set(STICKER_WORDS.map((w) => w.id));

interface PersistedState {
  completedJigsaws: string[];
  completedObjects: string[];
  completedTrains: string[];
  unlockedStickers: string[];
  customWords: CustomWord[];
  starsEarned: number;
  settings: GameSettings;
}

const DEFAULT_SETTINGS: GameSettings = {
  defaultPieces: 4,
  showGhostUnderlay: true,
  showTrainHints: true,
  sfxEnabled: true,
  voiceEnabled: true,
  timerMinutes: 0,
  unlockAllStickers: false,
};

function starterStickers(): string[] {
  return STICKER_WORDS.filter((w) => w.starterUnlocked).map((w) => w.id);
}

function sanitizeImageDataUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > MAX_IMAGE_DATA_URL_LEN) return undefined;
  return SAFE_IMAGE_DATA_URL_RE.test(raw) ? raw : undefined;
}

function sanitizeCustomWords(raw: unknown): CustomWord[] {
  if (!Array.isArray(raw)) return [];
  const out: CustomWord[] = [];
  for (const item of raw) {
    if (out.length >= MAX_CUSTOM_WORDS) break;
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<CustomWord>;
    const cleanWord = typeof obj.word === 'string' ? obj.word.toUpperCase().replace(/[^A-Z]/g, '') : '';
    if (cleanWord.length < 2 || cleanWord.length > 10 || typeof obj.id !== 'string' || !obj.id) continue;
    const display =
      typeof obj.display === 'string' && obj.display.trim()
        ? obj.display.trim()
        : cleanWord[0] + cleanWord.slice(1).toLowerCase();
    const phrase =
      typeof obj.phrase === 'string' && obj.phrase.trim()
        ? obj.phrase.trim()
        : `Look! It is a ${display.toLowerCase()}!`;
    out.push({
      id: obj.id,
      word: cleanWord,
      display,
      phrase,
      worldId: obj.worldId === 'ice' ? 'ice' : 'bluey',
      iconId: typeof obj.iconId === 'string' && obj.iconId ? obj.iconId : 'panda',
      imageDataUrl: sanitizeImageDataUrl(obj.imageDataUrl),
      createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : Date.now(),
    });
  }
  return out;
}

function loadPersisted(): PersistedState {
  const fallback: PersistedState = {
    completedJigsaws: [],
    completedObjects: [],
    completedTrains: [],
    unlockedStickers: starterStickers(),
    customWords: [],
    starsEarned: 0,
    settings: { ...DEFAULT_SETTINGS },
  };
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const parsedStickers = Array.isArray(parsed.unlockedStickers)
      ? parsed.unlockedStickers.filter((id): id is string => typeof id === 'string' && BUILTIN_STICKER_IDS.has(id))
      : [];
    const mergedStickers = Array.from(new Set([...starterStickers(), ...parsedStickers]));
    return {
      completedJigsaws: Array.isArray(parsed.completedJigsaws) ? parsed.completedJigsaws : [],
      completedObjects: Array.isArray(parsed.completedObjects) ? parsed.completedObjects : [],
      completedTrains: Array.isArray(parsed.completedTrains) ? parsed.completedTrains : [],
      unlockedStickers: mergedStickers,
      customWords: sanitizeCustomWords(parsed.customWords),
      starsEarned: typeof parsed.starsEarned === 'number' && parsed.starsEarned >= 0 ? parsed.starsEarned : 0,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

function savePersisted(state: PersistedState): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export type AddCustomWordResult =
  | { ok: true; word: CustomWord }
  | { ok: false; error: string };

export interface GameStore extends PersistedState {
  route: ScreenRoute;
  sessionSecondsElapsed: number;
  bedtimeActive: boolean;
  parentGateOpen: boolean;
  addWordModalOpen: boolean;

  navigate: (route: ScreenRoute) => void;
  goHome: () => void;
  openWorld: (worldId: WorldId, mode?: PlayMode) => void;
  markJigsawComplete: (levelId: string, rewardStickerId?: string) => void;
  markObjectComplete: (levelId: string, stickerIds: string[]) => void;
  markTrainComplete: (trainId: string, wordId: string) => void;
  unlockSticker: (wordId: string) => void;
  addCustomWord: (input: Omit<CustomWord, 'id' | 'createdAt'>) => AddCustomWordResult;
  removeCustomWord: (id: string) => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  setDefaultPieces: (pieces: JigsawGridSize) => void;
  tickTimer: () => void;
  extendBedtime: (extraMinutes: number) => void;
  setParentGateOpen: (open: boolean) => void;
  setAddWordModalOpen: (open: boolean) => void;
  resetProgress: () => void;
}

const initial = loadPersisted();
soundEngine.setFlags(initial.settings.sfxEnabled, initial.settings.voiceEnabled);

function persistFrom(s: PersistedState): boolean {
  return savePersisted({
    completedJigsaws: s.completedJigsaws,
    completedObjects: s.completedObjects,
    completedTrains: s.completedTrains,
    unlockedStickers: s.unlockedStickers,
    customWords: s.customWords,
    starsEarned: s.starsEarned,
    settings: s.settings,
  });
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...initial,
  route: { view: 'home' },
  sessionSecondsElapsed: 0,
  bedtimeActive: false,
  parentGateOpen: false,
  addWordModalOpen: false,

  navigate: (route) => set({ route }),

  goHome: () => {
    soundEngine.stopVoice();
    set({ route: { view: 'home' } });
  },

  openWorld: (worldId, mode = 'jigsaw') => {
    set({ route: { view: 'world', worldId, mode } });
  },

  markJigsawComplete: (levelId, rewardStickerId) => {
    set((s) => {
      const completedJigsaws = s.completedJigsaws.includes(levelId)
        ? s.completedJigsaws
        : [...s.completedJigsaws, levelId];
      const unlockedStickers =
        rewardStickerId && BUILTIN_STICKER_IDS.has(rewardStickerId) && !s.unlockedStickers.includes(rewardStickerId)
          ? [...s.unlockedStickers, rewardStickerId]
          : s.unlockedStickers;
      const next = {
        ...s,
        completedJigsaws,
        unlockedStickers,
        starsEarned: s.starsEarned + 1,
      };
      persistFrom(next);
      return next;
    });
  },

  markObjectComplete: (levelId, stickerIds) => {
    set((s) => {
      const completedObjects = s.completedObjects.includes(levelId)
        ? s.completedObjects
        : [...s.completedObjects, levelId];
      const validIds = stickerIds.filter((id) => BUILTIN_STICKER_IDS.has(id));
      const unlockedStickers = Array.from(new Set([...s.unlockedStickers, ...validIds]));
      const next = {
        ...s,
        completedObjects,
        unlockedStickers,
        starsEarned: s.starsEarned + 1,
      };
      persistFrom(next);
      return next;
    });
  },

  markTrainComplete: (trainId, wordId) => {
    set((s) => {
      const completedTrains = s.completedTrains.includes(trainId)
        ? s.completedTrains
        : [...s.completedTrains, trainId];
      // Only add built-in stickers here (custom words are already unlocked & counted via customWords)
      const unlockedStickers =
        BUILTIN_STICKER_IDS.has(wordId) && !s.unlockedStickers.includes(wordId)
          ? [...s.unlockedStickers, wordId]
          : s.unlockedStickers;
      const next = {
        ...s,
        completedTrains,
        unlockedStickers,
        starsEarned: s.starsEarned + 1,
      };
      persistFrom(next);
      return next;
    });
  },

  unlockSticker: (wordId) => {
    set((s) => {
      if (!BUILTIN_STICKER_IDS.has(wordId) || s.unlockedStickers.includes(wordId)) return s;
      const next = { ...s, unlockedStickers: [...s.unlockedStickers, wordId] };
      persistFrom(next);
      return next;
    });
  },

  addCustomWord: (input) => {
    const state = get();
    if (state.customWords.length >= MAX_CUSTOM_WORDS) {
      return { ok: false, error: `最多可添加 ${MAX_CUSTOM_WORDS} 个自定义单词，请先删除不需要的单词` };
    }
    const cleanWord = input.word.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10);
    if (cleanWord.length < 2) {
      return { ok: false, error: '请输入至少 2 个英文字母 (A-Z)' };
    }
    const display =
      input.display.trim() || cleanWord[0] + cleanWord.slice(1).toLowerCase();
    const phrase = input.phrase.trim() || `Look! It is a ${display.toLowerCase()}!`;
    const safeImage = sanitizeImageDataUrl(input.imageDataUrl);
    const created: CustomWord = {
      id: `custom_${cleanWord.toLowerCase()}_${Date.now().toString(36)}`,
      word: cleanWord,
      display,
      phrase,
      worldId: input.worldId === 'ice' ? 'ice' : 'bluey',
      iconId: input.iconId || 'panda',
      imageDataUrl: safeImage,
      createdAt: Date.now(),
    };
    const nextCustomWords = [created, ...state.customWords];
    const ok = persistFrom({
      completedJigsaws: state.completedJigsaws,
      completedObjects: state.completedObjects,
      completedTrains: state.completedTrains,
      unlockedStickers: state.unlockedStickers,
      customWords: nextCustomWords,
      starsEarned: state.starsEarned,
      settings: state.settings,
    });
    if (!ok) {
      return { ok: false, error: '本地存储空间不足，请使用内置卡通贴纸或删减旧图片单词' };
    }
    set({ customWords: nextCustomWords });
    return { ok: true, word: created };
  },

  removeCustomWord: (id) => {
    set((s) => {
      const customWords = s.customWords.filter((w) => w.id !== id);
      const completedTrains = s.completedTrains.filter((tid) => tid !== `train_${id}`);
      const unlockedStickers = s.unlockedStickers.filter((sid) => sid !== id);
      const next = { ...s, customWords, completedTrains, unlockedStickers };
      persistFrom(next);
      return next;
    });
  },

  updateSettings: (patch) => {
    set((s) => {
      const settings = { ...s.settings, ...patch };
      soundEngine.setFlags(settings.sfxEnabled, settings.voiceEnabled);
      const bedtimeActive = settings.timerMinutes === 0 ? false : s.bedtimeActive;
      const sessionSecondsElapsed =
        patch.timerMinutes !== undefined && patch.timerMinutes !== s.settings.timerMinutes
          ? 0
          : s.sessionSecondsElapsed;
      const next = { ...s, settings, bedtimeActive, sessionSecondsElapsed };
      persistFrom(next);
      return next;
    });
  },

  setDefaultPieces: (pieces) => {
    get().updateSettings({ defaultPieces: pieces });
  },

  tickTimer: () => {
    const s = get();
    if (s.settings.timerMinutes === 0 || s.bedtimeActive || s.parentGateOpen) return;
    const elapsed = s.sessionSecondsElapsed + 1;
    const limit = s.settings.timerMinutes * 60;
    if (elapsed >= limit) {
      soundEngine.playVoice('bedtime');
      set({ sessionSecondsElapsed: elapsed, bedtimeActive: true });
    } else {
      set({ sessionSecondsElapsed: elapsed });
    }
  },

  extendBedtime: (extraMinutes) => {
    set((s) => {
      const nextLimit = extraMinutes === 0 ? 0 : extraMinutes;
      const settings: GameSettings = {
        ...s.settings,
        timerMinutes: ([0, 10, 15, 20, 30].includes(nextLimit) ? nextLimit : 10) as GameSettings['timerMinutes'],
      };
      const next = {
        ...s,
        settings,
        sessionSecondsElapsed: 0,
        bedtimeActive: false,
      };
      persistFrom(next);
      return next;
    });
  },

  setParentGateOpen: (open) => set({ parentGateOpen: open }),
  setAddWordModalOpen: (open) => set({ addWordModalOpen: open }),

  resetProgress: () => {
    set((s) => {
      const next = {
        ...s,
        completedJigsaws: [],
        completedObjects: [],
        completedTrains: [],
        unlockedStickers: starterStickers(),
        starsEarned: 0,
      };
      persistFrom(next);
      return next;
    });
  },
}));
