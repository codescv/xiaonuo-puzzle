import { PRAISE_AUDIO_IDS } from '../data/catalog';

/**
 * Offline-first Web Audio engine:
 * - Synthesizes crisp, joyful toddler-friendly sound effects (pickup pop, magnetic snap chime,
 *   gentle bounce, sparkle burst, xylophone fanfare, choo-choo train whistle) with zero external assets.
 * - Loads and caches pre-generated cute little-girl English voice MP3s from `./assets/audio/`
 *   using AudioContext.decodeAudioData for instant, zero-latency iOS WKWebView & Android playback.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private loadingMap = new Map<string, Promise<AudioBuffer | null>>();
  private activeVoice: AudioBufferSourceNode | null = null;
  private voiceToken = 0;
  private praiseCounter = 0;

  private sfxEnabled = true;
  private voiceEnabled = true;

  setFlags(sfxEnabled: boolean, voiceEnabled: boolean): void {
    this.sfxEnabled = sfxEnabled;
    this.voiceEnabled = voiceEnabled;
    if (!voiceEnabled) {
      this.stopVoice();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
    }
    // On iOS WKWebView, locking/backgrounding puts AudioContext into Apple's 'interrupted' state.
    if (this.ctx.state !== 'running') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  stopVoice(): void {
    this.voiceToken += 1;
    if (this.activeVoice) {
      try {
        this.activeVoice.stop();
      } catch {
        // already stopped
      }
      this.activeVoice = null;
    }
  }

  private async loadVoiceClip(clipId: string): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(clipId);
    if (cached) return cached;

    const inflight = this.loadingMap.get(clipId);
    if (inflight) return inflight;

    const ctx = this.ensureContext();
    if (!ctx || typeof fetch !== 'function') return null;

    const p = (async () => {
      try {
        const safeId = clipId.replace(/[^a-z0-9_-]/gi, '');
        if (!safeId) return null;
        const resp = await fetch(`./assets/audio/${safeId}.mp3`);
        if (!resp.ok) return null;
        const arrayBuf = await resp.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        this.bufferCache.set(clipId, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.loadingMap.delete(clipId);
      }
    })();

    this.loadingMap.set(clipId, p);
    return p;
  }

  async playVoice(clipId: string): Promise<void> {
    if (!this.voiceEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopVoice();
    const myToken = this.voiceToken;
    const buffer = await this.loadVoiceClip(clipId);
    if (!buffer || myToken !== this.voiceToken || !this.voiceEnabled) return;

    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = 1.0;
      src.connect(gain);
      gain.connect(ctx.destination);
      this.activeVoice = src;
      src.onended = () => {
        if (this.activeVoice === src) {
          this.activeVoice = null;
        }
      };
      src.start(0);
    } catch {
      // ignore playback error in headless environments
    }
  }

  /** Plays clipA then clipB sequentially (e.g. word then phrase or praise) unless interrupted. */
  async playVoiceSequence(clipIds: string[]): Promise<void> {
    if (!this.voiceEnabled || clipIds.length === 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopVoice();
    const myToken = this.voiceToken;

    for (const clipId of clipIds) {
      if (myToken !== this.voiceToken || !this.voiceEnabled) return;
      const buffer = await this.loadVoiceClip(clipId);
      if (!buffer || myToken !== this.voiceToken || !this.voiceEnabled) return;
      await new Promise<void>((resolve) => {
        try {
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.connect(ctx.destination);
          this.activeVoice = src;
          src.onended = () => {
            if (this.activeVoice === src) this.activeVoice = null;
            resolve();
          };
          src.start(0);
        } catch {
          resolve();
        }
      });
    }
  }

  playWord(wordId: string): void {
    void this.playVoice(`word_${wordId}`);
  }

  playWordAndPhrase(wordId: string): void {
    void this.playVoiceSequence([`word_${wordId}`, `phrase_${wordId}`]);
  }

  playLetter(letter: string): void {
    const clean = letter.toLowerCase().replace(/[^a-z]/g, '');
    if (clean.length === 1) {
      void this.playVoice(`letter_${clean}`);
    }
  }

  playRandomPraise(): void {
    const id = PRAISE_AUDIO_IDS[this.praiseCounter % PRAISE_AUDIO_IDS.length];
    this.praiseCounter += 1;
    void this.playVoice(id);
  }

  preloadClips(clipIds: string[]): void {
    for (const id of clipIds) {
      void this.loadVoiceClip(id);
    }
  }

  // ── Synthesized Joyful Tactile SFX ──

  playPickup(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playSnap(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp wooden pop + bright two-note chime
    const notes = [523.25, 783.99]; // C5 -> G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  playGentleReturn(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(250, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playSparkle(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1174.66, 1396.91].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  playFanfare(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.095;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (i === 3 ? 0.55 : 0.25));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + (i === 3 ? 0.58 : 0.28));
    });
  }

  playTrainWhistle(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bursts = [
      { start: 0, dur: 0.22 },
      { start: 0.28, dur: 0.36 },
    ];
    for (const b of bursts) {
      for (const freq of [587.33, 739.99]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + b.start;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.025);
        gain.gain.setValueAtTime(0.14, t + b.dur - 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, t + b.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + b.dur + 0.02);
      }
    }
  }
}

export const soundEngine = new SoundEngine();
