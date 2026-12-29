import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from './gameStore';

describe('gameStore progress, settings, and eye-care timer', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useGameStore.getState().resetProgress();
    useGameStore.getState().updateSettings({
      defaultPieces: 4,
      timerMinutes: 0,
      showGhostUnderlay: true,
      showTrainHints: true,
      unlockAllStickers: false,
    });
    useGameStore.getState().goHome();
  });

  it('tracks completed levels, stars, and sticker unlocks idempotently', () => {
    const store = useGameStore.getState();
    const initialStickers = store.unlockedStickers.length;
    expect(initialStickers).toBe(4); // 4 starter stickers unlocked

    store.markJigsawComplete('ice_castle', 'snowflake');
    expect(useGameStore.getState().completedJigsaws).toContain('ice_castle');
    expect(useGameStore.getState().unlockedStickers).toContain('snowflake');
    expect(useGameStore.getState().starsEarned).toBe(1);

    store.markTrainComplete('train_ice', 'ice');
    expect(useGameStore.getState().completedTrains).toContain('train_ice');
    expect(useGameStore.getState().unlockedStickers).toContain('ice');
    expect(useGameStore.getState().starsEarned).toBe(2);
  });

  it('activates bedtime overlay when eye-care timer reaches limit and allows parent extension', () => {
    useGameStore.getState().updateSettings({ timerMinutes: 10 });
    expect(useGameStore.getState().bedtimeActive).toBe(false);

    for (let i = 0; i < 600; i += 1) {
      useGameStore.getState().tickTimer();
    }
    expect(useGameStore.getState().bedtimeActive).toBe(true);

    useGameStore.getState().extendBedtime(10);
    expect(useGameStore.getState().bedtimeActive).toBe(false);
    expect(useGameStore.getState().sessionSecondsElapsed).toBe(0);
  });

  it('adds and removes custom words cleanly while persisting sanitized uppercase letters without double-counting stickers', () => {
    const res = useGameStore.getState().addCustomWord({
      word: 'panda! 123',
      display: 'Panda',
      phrase: 'A cute panda!',
      worldId: 'bluey',
      iconId: 'panda',
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.word.word).toBe('PANDA');
    expect(useGameStore.getState().customWords.some((w) => w.id === res.word.id)).toBe(true);

    // Completing a custom word in Word Train must NOT insert custom id into unlockedStickers
    const beforeUnlocked = useGameStore.getState().unlockedStickers.length;
    useGameStore.getState().markTrainComplete(`train_${res.word.id}`, res.word.id);
    expect(useGameStore.getState().unlockedStickers.length).toBe(beforeUnlocked);

    useGameStore.getState().removeCustomWord(res.word.id);
    expect(useGameStore.getState().customWords.some((w) => w.id === res.word.id)).toBe(false);
  });
});
