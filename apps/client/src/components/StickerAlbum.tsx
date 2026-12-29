import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { spriteUrl, STICKER_WORDS } from '../data/catalog';
import { soundEngine } from '../engine/audio';
import { triggerLightHaptic, triggerSuccessHaptic } from '../engine/native';
import { useGameStore } from '../store/gameStore';
import { CelebrationBurst } from './CelebrationBurst';
import { IconBack, IconBook, IconSpeaker, IconSparkle } from './Icons';

export const StickerAlbum: React.FC = () => {
  const goHome = useGameStore((s) => s.goHome);
  const unlockedStickers = useGameStore((s) => s.unlockedStickers);
  const unlockAll = useGameStore((s) => s.settings.unlockAllStickers);

  const [tab, setTab] = useState<'stickers' | 'quiz'>('stickers');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Listen & Find quiz state
  const availableForQuiz = useMemo(
    () => STICKER_WORDS.filter((w) => unlockAll || unlockedStickers.includes(w.id)),
    [unlockedStickers, unlockAll],
  );
  const [quizRound, setQuizRound] = useState(0);
  const [quizOptions, setQuizOptions] = useState<string[]>([]);
  const [quizTargetId, setQuizTargetId] = useState<string | null>(null);
  const [quizSolved, setQuizSolved] = useState(false);
  const [wobbleId, setWobbleId] = useState<string | null>(null);
  const quizTimerRef = useRef<number | null>(null);
  const speakTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (quizTimerRef.current !== null) {
      window.clearTimeout(quizTimerRef.current);
      quizTimerRef.current = null;
    }
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const startQuizRound = useCallback(() => {
    if (availableForQuiz.length < 2) return;
    const pool = [...availableForQuiz];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = pool.slice(0, Math.min(4, pool.length));
    const target = picked[Math.floor(Math.random() * picked.length)];
    setQuizOptions(picked.map((w) => w.id));
    setQuizTargetId(target.id);
    setQuizSolved(false);
    setWobbleId(null);
    setQuizRound((r) => r + 1);

    void soundEngine.playVoiceSequence(['find_prompt', `word_${target.id}`]);
  }, [availableForQuiz]);

  useEffect(() => {
    clearTimers();
    if (tab === 'quiz') {
      startQuizRound();
    } else {
      soundEngine.stopVoice();
    }
  }, [tab, startQuizRound, clearTimers]);

  const unlockedCount = unlockAll ? STICKER_WORDS.length : unlockedStickers.length;

  return (
    <>
      <div className="top-bar">
        <div className="top-bar-group">
          <button type="button" className="toy-btn icon-only" aria-label="Home" onClick={goHome}>
            <IconBack size={26} />
          </button>
          <div className="brand-pill">
            <IconBook size={24} />
            <span style={{ fontSize: 20, fontWeight: 700 }}>
              {unlockedCount} / {STICKER_WORDS.length}
            </span>
          </div>
        </div>

        <div className="top-bar-group">
          <button
            type="button"
            data-testid="album-tab-stickers"
            className={`toy-btn ${tab === 'stickers' ? 'primary-ice' : ''}`}
            onClick={() => setTab('stickers')}
          >
            <IconBook size={22} />
            <span>Stickers</span>
          </button>
          <button
            type="button"
            data-testid="album-tab-quiz"
            className={`toy-btn ${tab === 'quiz' ? 'primary-bluey' : ''}`}
            onClick={() => setTab('quiz')}
          >
            <IconSparkle size={22} />
            <span>Find It!</span>
          </button>
        </div>
      </div>

      {tab === 'stickers' ? (
        <div className="album-grid" data-testid="sticker-album-grid">
          {STICKER_WORDS.map((item) => {
            const isUnlocked = unlockAll || unlockedStickers.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`sticker-card-${item.id}`}
                className={`sticker-card ${isUnlocked ? '' : 'locked'} ${speakingId === item.id ? 'speaking' : ''}`}
                disabled={!isUnlocked}
                onClick={() => {
                  if (!isUnlocked) return;
                  soundEngine.unlock();
                  soundEngine.playSparkle();
                  soundEngine.playWordAndPhrase(item.id);
                  void triggerLightHaptic();
                  setSpeakingId(item.id);
                  if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
                  speakTimerRef.current = window.setTimeout(
                    () => setSpeakingId((curr) => (curr === item.id ? null : curr)),
                    1400,
                  );
                }}
              >
                <img src={spriteUrl(item.id)} alt={isUnlocked ? item.display : 'Locked sticker'} draggable={false} />
                <div className="sticker-word">{isUnlocked ? item.word : '? ? ?'}</div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="quiz-stage" data-testid="sticker-quiz-stage">
          <button
            type="button"
            className="toy-btn primary-bluey"
            style={{ minHeight: 68, padding: '0 30px', fontSize: 22 }}
            onClick={() => {
              if (quizTargetId) {
                soundEngine.unlock();
                void soundEngine.playVoiceSequence(['find_prompt', `word_${quizTargetId}`]);
              }
            }}
          >
            <IconSpeaker size={28} />
            <span>Listen Again</span>
          </button>

          <div className="quiz-options">
            {quizOptions.map((wid) => {
              const entry = STICKER_WORDS.find((w) => w.id === wid);
              const isCorrect = quizSolved && wid === quizTargetId;
              return (
                <button
                  key={`${quizRound}-${wid}`}
                  type="button"
                  data-testid={`quiz-opt-${wid}`}
                  className={`quiz-card ${isCorrect ? 'correct' : ''} ${wobbleId === wid ? 'wobble' : ''}`}
                  onClick={() => {
                    if (quizSolved || !quizTargetId) return;
                    soundEngine.unlock();
                    if (wid === quizTargetId) {
                      setQuizSolved(true);
                      soundEngine.playFanfare();
                      void triggerSuccessHaptic();
                      void soundEngine.playVoiceSequence([`word_${wid}`, 'praise_1']);
                      if (quizTimerRef.current !== null) window.clearTimeout(quizTimerRef.current);
                      quizTimerRef.current = window.setTimeout(() => startQuizRound(), 1900);
                    } else {
                      setWobbleId(wid);
                      soundEngine.playGentleReturn();
                      soundEngine.playWord(wid);
                      window.setTimeout(() => setWobbleId((curr) => (curr === wid ? null : curr)), 450);
                    }
                  }}
                >
                  <img src={spriteUrl(wid)} alt={entry?.display ?? wid} draggable={false} />
                  {isCorrect && <div className="sticker-word">{entry?.word}</div>}
                </button>
              );
            })}
          </div>
          <CelebrationBurst active={quizSolved} worldId="bluey" count={18} />
        </div>
      )}
    </>
  );
};
