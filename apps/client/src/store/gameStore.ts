import { create } from 'zustand';
import { STICKER_WORDS } from '../data/catalog';
import type { GameSettings, JigsawGridSize, PlayMode, ScreenRoute, WorldId } from '../data/types';
import { soundEngine } from '../engine/audio';

const STORAGE_KEY = 'xiaonuo_puzzle_state_v1';

interface PersistedState {
  completedJigsaws: string[];
  completedObjects: string[];
  completedTrains: string[];
  unlockedStickers: string[];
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

function loadPersisted(): PersistedState {
  const fallback: PersistedState = {
    completedJigsaws: [],
    completedObjects: [],
    completedTrains: [],
    unlockedStickers: starterStickers(),
    starsEarned: 0,
    settings: { ...DEFAULT_SETTINGS },
  };
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const mergedStickers = Array.from(
      new Set([...starterStickers(), ...(Array.isArray(parsed.unlockedStickers) ? parsed.unlockedStickers : [])]),
    );
    return {
      completedJigsaws: Array.isArray(parsed.completedJigsaws) ? parsed.completedJigsaws : [],
      completedObjects: Array.isArray(parsed.completedObjects) ? parsed.completedObjects : [],
      completedTrains: Array.isArray(parsed.completedTrains) ? parsed.completedTrains : [],
      unlockedStickers: mergedStickers,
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

function savePersisted(state: PersistedState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota failures
  }
}

export interface GameStore extends PersistedState {
  route: ScreenRoute;
  sessionSecondsElapsed: number;
  bedtimeActive: boolean;
  parentGateOpen: boolean;

  navigate: (route: ScreenRoute) => void;
  goHome: () => void;
  openWorld: (worldId: WorldId, mode?: PlayMode) => void;
  markJigsawComplete: (levelId: string, rewardStickerId?: string) => void;
  markObjectComplete: (levelId: string, stickerIds: string[]) => void;
  markTrainComplete: (trainId: string, wordId: string) => void;
  unlockSticker: (wordId: string) => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  setDefaultPieces: (pieces: JigsawGridSize) => void;
  tickTimer: () => void;
  extendBedtime: (extraMinutes: number) => void;
  setParentGateOpen: (open: boolean) => void;
  resetProgress: () => void;
}

const initial = loadPersisted();
soundEngine.setFlags(initial.settings.sfxEnabled, initial.settings.voiceEnabled);

function persistFrom(s: GameStore): void {
  savePersisted({
    completedJigsaws: s.completedJigsaws,
    completedObjects: s.completedObjects,
    completedTrains: s.completedTrains,
    unlockedStickers: s.unlockedStickers,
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
        rewardStickerId && !s.unlockedStickers.includes(rewardStickerId)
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
      const unlockedStickers = Array.from(new Set([...s.unlockedStickers, ...stickerIds]));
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
      const unlockedStickers = s.unlockedStickers.includes(wordId)
        ? s.unlockedStickers
        : [...s.unlockedStickers, wordId];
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
      if (s.unlockedStickers.includes(wordId)) return s;
      const next = { ...s, unlockedStickers: [...s.unlockedStickers, wordId] };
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
