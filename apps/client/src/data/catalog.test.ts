import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { JIGSAW_LEVELS, OBJECT_LEVELS, PRAISE_AUDIO_IDS, STICKER_WORDS, TRAIN_WORDS, WORDS } from './catalog';

const PUBLIC_DIR = join(process.cwd(), 'apps/client/public');

describe('offline curated level catalog & asset integrity', () => {
  it('covers both Ice Kingdom and Sunny Backyard across all 3 modes', () => {
    expect(JIGSAW_LEVELS.filter((l) => l.worldId === 'ice')).toHaveLength(4);
    expect(JIGSAW_LEVELS.filter((l) => l.worldId === 'bluey')).toHaveLength(4);
    expect(OBJECT_LEVELS.filter((l) => l.worldId === 'ice')).toHaveLength(2);
    expect(OBJECT_LEVELS.filter((l) => l.worldId === 'bluey')).toHaveLength(2);
    expect(TRAIN_WORDS.filter((t) => t.worldId === 'ice')).toHaveLength(8);
    expect(TRAIN_WORDS.filter((t) => t.worldId === 'bluey')).toHaveLength(8);
    expect(STICKER_WORDS).toHaveLength(20);
  });

  it('has valid word references and existing offline scene/sprite/audio files', () => {
    for (const lv of JIGSAW_LEVELS) {
      const sceneFile = join(PUBLIC_DIR, lv.image.replace(/^\.\//, ''));
      expect(existsSync(sceneFile), `missing scene ${sceneFile}`).toBe(true);
      expect(WORDS[lv.rewardStickerId]).toBeDefined();
      for (const h of lv.hotspots) {
        expect(WORDS[h.wordId], `unknown hotspot word ${h.wordId}`).toBeDefined();
      }
    }

    for (const lv of OBJECT_LEVELS) {
      const bgFile = join(PUBLIC_DIR, lv.backdrop.replace(/^\.\//, ''));
      expect(existsSync(bgFile), `missing backdrop ${bgFile}`).toBe(true);
      for (const s of lv.slots) {
        expect(WORDS[s.wordId]?.hasSprite, `slot ${s.wordId} missing sprite flag`).toBe(true);
        const spriteFile = join(PUBLIC_DIR, `assets/sprites/${s.wordId}.webp`);
        expect(existsSync(spriteFile), `missing sprite ${spriteFile}`).toBe(true);
      }
    }

    for (const tw of TRAIN_WORDS) {
      expect(WORDS[tw.spriteId ?? tw.wordId]?.hasSprite).toBe(true);
      expect(WORDS[tw.wordId]).toBeDefined();
      expect(tw.letters.length).toBeGreaterThanOrEqual(3);
      expect(tw.letters.length).toBeLessThanOrEqual(4);
      for (const ch of tw.letters) {
        const letterAudio = join(PUBLIC_DIR, `assets/audio/letter_${ch.toLowerCase()}.mp3`);
        expect(existsSync(letterAudio), `missing letter audio ${letterAudio}`).toBe(true);
      }
    }

    for (const w of Object.values(WORDS)) {
      expect(existsSync(join(PUBLIC_DIR, `assets/audio/word_${w.id}.mp3`))).toBe(true);
      expect(existsSync(join(PUBLIC_DIR, `assets/audio/phrase_${w.id}.mp3`))).toBe(true);
    }

    for (const clip of [...PRAISE_AUDIO_IDS, 'welcome_ice', 'welcome_bluey', 'train_go', 'find_prompt', 'bedtime']) {
      expect(existsSync(join(PUBLIC_DIR, `assets/audio/${clip}.mp3`)), `missing clip ${clip}`).toBe(true);
    }
  });
});
