import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { spriteUrl, STICKER_WORDS } from '../data/catalog';
import { customIconDataUrl } from '../data/customIcons';
import { soundEngine } from '../engine/audio';
import { triggerLightHaptic, triggerSuccessHaptic } from '../engine/native';
import { useGameStore } from '../store/gameStore';
import { CelebrationBurst } from './CelebrationBurst';
import { IconBack, IconBook, IconPlus, IconSpeaker, IconSparkle } from './Icons';

interface AlbumCardItem {
  id: string;
  word: string;
  display: string;
  phrase: string;
  imageSrc: string;
  isCustom: boolean;
  isUnlocked: boolean;
}

export const StickerAlbum: React.FC = () => {
  const goHome = useGameStore((s) => s.goHome);
  const unlockedStickers = useGameStore((s) => s.unlockedStickers);
  const customWords = useGameStore((s) => s.customWords);
  const unlockAll = useGameStore((s) => s.settings.unlockAllStickers);
  const setAddWordModalOpen = useGameStore((s) => s.setAddWordModalOpen);

  const [tab, setTab] = useState<'stickers' | 'quiz'>('stickers');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const allItems = useMemo<AlbumCardItem[]>(() => {
    const customItems: AlbumCardItem[] = customWords.map((cw) => ({
      id: cw.id,
      word: cw.word,
      display: cw.display,
      phrase: cw.phrase,
      imageSrc: cw.imageDataUrl || customIconDataUrl(cw.iconId),
      isCustom: true,
      isUnlocked: true,
    }));
    const builtIn: AlbumCardItem[] = STICKER_WORDS.map((w) => ({
      id: w.id,
      word: w.word,
      display: w.display,
      phrase: w.phrase,
      imageSrc: spriteUrl(w.id),
      isCustom: false,
      isUnlocked: unlockAll || unlockedStickers.includes(w.id),
    }));
    return [...customItems, ...builtIn];
  }, [customWords, unlockedStickers, unlockAll]);

  const availableForQuiz = useMemo(() => allItems.filter((w) => w.isUnlocked), [allItems]);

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

    void soundEngine.playFindQuizPrompt(target);
  }, [availableForQuiz]);

  useEffect(() => {
    clearTimers();
    if (tab === 'quiz') {
      startQuizRound();
    } else {
      soundEngine.stopVoice();
    }
  }, [tab, startQuizRound, clearTimers]);

  const unlockedCount = availableForQuiz.length;

  return (
    <>
      <div className="top-bar">
        <div className="top-bar-group">
          <button type="button" className="toy-btn icon-only" aria-label="Home" onClick={goHome}>
            <IconBack size={24} />
          </button>
          <div className="brand-pill">
            <IconBook size={20} />
            <span style={{ fontSize: 17, fontWeight: 700 }}>
              {unlockedCount}/{allItems.length}
            </span>
          </div>
        </div>

        <div className="top-bar-group">
          <button
            type="button"
            data-testid="album-add-word-btn"
            className="toy-btn primary-mint"
            onClick={() => {
              soundEngine.unlock();
              void triggerLightHaptic();
              setAddWordModalOpen(true);
            }}
          >
            <IconPlus size={18} />
            <span>加单词</span>
          </button>
          <button
            type="button"
            data-testid="album-tab-stickers"
            className={`toy-btn ${tab === 'stickers' ? 'primary-ice' : ''}`}
            onClick={() => setTab('stickers')}
          >
            <IconBook size={18} />
            <span>贴纸</span>
          </button>
          <button
            type="button"
            data-testid="album-tab-quiz"
            className={`toy-btn ${tab === 'quiz' ? 'primary-bluey' : ''}`}
            onClick={() => setTab('quiz')}
          >
            <IconSparkle size={18} />
            <span>找词</span>
          </button>
        </div>
      </div>

      {tab === 'stickers' ? (
        <div className="album-grid" data-testid="sticker-album-grid">
          {allItems.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`sticker-card-${item.isCustom ? item.word : item.id}`}
              className={`sticker-card ${item.isUnlocked ? '' : 'locked'} ${speakingId === item.id ? 'speaking' : ''}`}
              disabled={!item.isUnlocked}
              onClick={() => {
                if (!item.isUnlocked) return;
                soundEngine.unlock();
                soundEngine.playSparkle();
                soundEngine.playAnyWord(item, true);
                void triggerLightHaptic();
                setSpeakingId(item.id);
                if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
                speakTimerRef.current = window.setTimeout(
                  () => setSpeakingId((curr) => (curr === item.id ? null : curr)),
                  1400,
                );
              }}
            >
              {item.isCustom && <span className="custom-sticker-badge">NEW</span>}
              <img src={item.imageSrc} alt={item.isUnlocked ? item.display : 'Locked sticker'} draggable={false} />
              <div className="sticker-word">{item.isUnlocked ? item.word : '? ? ?'}</div>
            </button>
          ))}
        </div>
      ) : (
        <div className="quiz-stage" data-testid="sticker-quiz-stage">
          <button
            type="button"
            className="toy-btn primary-bluey"
            style={{ minHeight: 62, padding: '0 28px', fontSize: 20 }}
            onClick={() => {
              const target = allItems.find((w) => w.id === quizTargetId);
              if (target) {
                soundEngine.unlock();
                void soundEngine.playFindQuizPrompt(target);
              }
            }}
          >
            <IconSpeaker size={26} />
            <span>Listen Again</span>
          </button>

          <div className="quiz-options">
            {quizOptions.map((wid) => {
              const entry = allItems.find((w) => w.id === wid);
              const isCorrect = quizSolved && wid === quizTargetId;
              return (
                <button
                  key={`${quizRound}-${wid}`}
                  type="button"
                  data-testid={`quiz-opt-${wid}`}
                  className={`quiz-card ${isCorrect ? 'correct' : ''} ${wobbleId === wid ? 'wobble' : ''}`}
                  onClick={() => {
                    if (quizSolved || !quizTargetId || !entry) return;
                    soundEngine.unlock();
                    if (wid === quizTargetId) {
                      setQuizSolved(true);
                      soundEngine.playFanfare();
                      void triggerSuccessHaptic();
                      soundEngine.playAnyWord(entry, false);
                      if (quizTimerRef.current !== null) window.clearTimeout(quizTimerRef.current);
                      quizTimerRef.current = window.setTimeout(() => startQuizRound(), 1900);
                    } else {
                      setWobbleId(wid);
                      soundEngine.playGentleReturn();
                      soundEngine.playAnyWord(entry, false);
                      window.setTimeout(() => setWobbleId((curr) => (curr === wid ? null : curr)), 450);
                    }
                  }}
                >
                  {entry && <img src={entry.imageSrc} alt={entry.display} draggable={false} />}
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
