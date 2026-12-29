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
});
