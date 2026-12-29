import React, { useEffect, useMemo, useRef, useState } from 'react';
import { spriteUrl, TRAIN_WORDS, WORDS } from '../data/catalog';
import type { WorldId } from '../data/types';
import { soundEngine } from '../engine/audio';
import { shuffleArray } from '../engine/jigsaw';
import { triggerLightHaptic, triggerSnapHaptic, triggerSuccessHaptic } from '../engine/native';
import { useGameStore } from '../store/gameStore';
import { CelebrationBurst } from './CelebrationBurst';
import { IconBack, IconEye, IconNext, IconSpeaker, IconStar } from './Icons';

interface WordTrainGameProps {
  worldId: WorldId;
  wordIndex: number;
}

interface TrayBlock {
  uid: string;
  letter: string;
  colorIdx: number;
}

interface DragLetter {
  uid: string;
  letter: string;
  colorIdx: number;
  pointerId: number;
  x: number;
  y: number;
  hoverSlotIdx: number | null;
}

export const WordTrainGame: React.FC<WordTrainGameProps> = ({ worldId, wordIndex }) => {
  const settings = useGameStore((s) => s.settings);
  const bedtimeActive = useGameStore((s) => s.bedtimeActive);
  const navigate = useGameStore((s) => s.navigate);
  const markTrainComplete = useGameStore((s) => s.markTrainComplete);

  const worldWords = useMemo(() => TRAIN_WORDS.filter((t) => t.worldId === worldId), [worldId]);
  const safeIndex = ((wordIndex % worldWords.length) + worldWords.length) % worldWords.length;
  const current = worldWords[safeIndex];
  const wordEntry = WORDS[current.wordId];

  const [showHints, setShowHints] = useState(settings.showTrainHints);
  const [filledSlots, setFilledSlots] = useState<(string | null)[]>([]);
  const [usedUids, setUsedUids] = useState<string[]>([]);
  const [drag, setDrag] = useState<DragLetter | null>(null);
  const [departing, setDeparting] = useState(false);
  const [celebrating, setCelebrating] = useState(false);

  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const completedRef = useRef(false);

  useEffect(() => {
    if (bedtimeActive) setDrag(null);
  }, [bedtimeActive]);

  const blocks = useMemo<TrayBlock[]>(() => {
    const raw = current.letters.map((letter, idx) => ({
      uid: `${current.id}-${idx}-${letter}`,
      letter,
      colorIdx: idx % 4,
    }));
    const shuffled = shuffleArray(raw, `blocks:${current.id}`);
    // Ensure not already in exact spelling order for 3+ letter words
    if (
      shuffled.length >= 3 &&
      shuffled.every((b, idx) => b.letter === current.letters[idx])
    ) {
      const copy = [...shuffled];
      [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1], copy[0]];
      return copy;
    }
    return shuffled;
  }, [current]);

  useEffect(() => {
    setFilledSlots(current.letters.map(() => null));
    setUsedUids([]);
    setDrag(null);
    setDeparting(false);
    setCelebrating(false);
    completedRef.current = false;

    const clips = [
      `word_${current.wordId}`,
      `phrase_${current.wordId}`,
      'train_go',
      ...current.letters.map((l) => `letter_${l.toLowerCase()}`),
    ];
    soundEngine.preloadClips(clips);

    const t = window.setTimeout(() => {
      soundEngine.playWord(current.wordId);
    }, 260);
    return () => window.clearTimeout(t);
  }, [current]);

  const isComplete =
    filledSlots.length === current.letters.length &&
    filledSlots.every((l, idx) => l === current.letters[idx]);

  useEffect(() => {
    if (!isComplete || completedRef.current) return;
    completedRef.current = true;
    setCelebrating(true);
    soundEngine.playTrainWhistle();
    void triggerSuccessHaptic();
    markTrainComplete(current.id, current.spriteId ?? current.wordId);

    const t1 = window.setTimeout(() => {
      void soundEngine.playVoiceSequence([`word_${current.wordId}`, `phrase_${current.wordId}`]);
    }, 550);
    const t2 = window.setTimeout(() => {
      setDeparting(true);
    }, 1650);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isComplete, current.id, current.wordId, markTrainComplete]);

  const findNextEmptySlotForLetter = (letter: string): number => {
    for (let i = 0; i < current.letters.length; i += 1) {
      if (filledSlots[i] === null && current.letters[i] === letter) {
        return i;
      }
    }
    return -1;
  };

  const findHoveredSlot = (clientX: number, clientY: number, letter: string): number | null => {
    for (let i = 0; i < current.letters.length; i += 1) {
      if (filledSlots[i] !== null) continue;
      if (current.letters[i] !== letter) continue;
      const el = slotRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = Math.hypot(clientX - cx, clientY - cy);
      if (dist <= Math.max(rect.width * 0.85, 72)) {
        return i;
      }
    }
    return null;
  };

  const placeLetterInSlot = (uid: string, letter: string, slotIdx: number) => {
    setFilledSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = letter;
      return next;
    });
    setUsedUids((prev) => (prev.includes(uid) ? prev : [...prev, uid]));
    soundEngine.playSnap();
    soundEngine.playLetter(letter);
    void triggerSnapHaptic();
  };

  const startXRef = useRef(0);
  const startYRef = useRef(0);

  const handleBlockPointerDown = (e: React.PointerEvent, block: TrayBlock) => {
    if (drag || usedUids.includes(block.uid) || isComplete) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    soundEngine.unlock();
    soundEngine.playPickup();
    soundEngine.playLetter(block.letter);
    void triggerLightHaptic();
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic or cancelled pointer ids
    }
    setDrag({
      uid: block.uid,
      letter: block.letter,
      colorIdx: block.colorIdx,
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY - 24,
      hoverSlotIdx: null,
    });
  };

  const handleBlockPointerMove = (e: React.PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const cx = e.clientX;
    const cy = e.clientY - 24;
    const hoverSlotIdx = findHoveredSlot(cx, cy, drag.letter);
    setDrag((prev) => (prev ? { ...prev, x: cx, y: cy, hoverSlotIdx } : null));
  };

  const handleBlockPointerUp = (e: React.PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const moved = Math.hypot(e.clientX - startXRef.current, e.clientY - startYRef.current);
    const hovered = findHoveredSlot(e.clientX, e.clientY - 24, drag.letter);

    if (hovered !== null) {
      placeLetterInSlot(drag.uid, drag.letter, hovered);
    } else if (moved < 14) {
      // Friendly toddler tap-to-place shortcut if she taps the right next letter!
      const nextEmptyIdx = filledSlots.findIndex((s) => s === null);
      if (nextEmptyIdx !== -1 && current.letters[nextEmptyIdx] === drag.letter) {
        placeLetterInSlot(drag.uid, drag.letter, nextEmptyIdx);
      } else {
        const matchSlot = findNextEmptySlotForLetter(drag.letter);
        if (matchSlot !== -1 && showHints) {
          placeLetterInSlot(drag.uid, drag.letter, matchSlot);
        } else {
          soundEngine.playGentleReturn();
        }
      }
    } else {
      soundEngine.playGentleReturn();
    }
    setDrag(null);
  };

  const nextWordIndex = (safeIndex + 1) % worldWords.length;

  return (
    <>
      <div className="top-bar">
        <div className="top-bar-group">
          <button
            type="button"
            className="toy-btn icon-only"
            aria-label="Back"
            onClick={() => navigate({ view: 'world', worldId, mode: 'train' })}
          >
            <IconBack size={26} />
          </button>
          <div className="star-counter">
            <IconStar size={20} filled />
            <span>
              {safeIndex + 1} / {worldWords.length}
            </span>
          </div>
        </div>

        <div className="top-bar-group">
          <button
            type="button"
            className={`toy-btn icon-only ${showHints ? 'active-toggle' : ''}`}
            aria-label="Toggle Letter Hints"
            title="Show/Hide Letter Hints"
            onClick={() => setShowHints((v) => !v)}
          >
            <IconEye size={24} off={!showHints} />
          </button>

          <button
            type="button"
            data-testid="next-train-word"
            className={`toy-btn ${isComplete ? 'primary-mint' : ''}`}
            onClick={() => navigate({ view: 'train', worldId, wordIndex: nextWordIndex })}
          >
            <span>Next</span>
            <IconNext size={22} />
          </button>
        </div>
      </div>

      <div className="train-workspace" data-testid="word-train-stage">
        {/* Top illustrated vocabulary card */}
        <div className="train-prompt-card">
          <img
            src={spriteUrl(current.spriteId ?? current.wordId)}
            alt={wordEntry?.display ?? current.wordId}
            className="train-prompt-sprite"
            draggable={false}
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playWordAndPhrase(current.wordId);
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
            <button
              type="button"
              data-testid="train-speak-btn"
              className={`toy-btn ${worldId === 'ice' ? 'primary-ice' : 'primary-bluey'}`}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playWord(current.wordId);
              }}
            >
              <IconSpeaker size={24} />
              <span>Listen</span>
            </button>
            {isComplete && wordEntry && (
              <div style={{ fontSize: 18, fontWeight: 700, color: '#059669' }}>{wordEntry.phrase}</div>
            )}
          </div>
        </div>

        {/* Storybook Train + Letter Carriages */}
        <div className="train-track-stage">
          <div className={`train-consist ${departing ? 'departing' : ''}`}>
            {/* Cute Pastel SVG Locomotive */}
            <svg className="train-engine" viewBox="0 0 120 120" fill="none" aria-hidden="true">
              <circle cx="32" cy="18" r="10" fill="#FFFFFF" opacity="0.85" />
              <circle cx="48" cy="10" r="7" fill="#FFFFFF" opacity="0.7" />
              <rect
                x="24"
                y="26"
                width="16"
                height="24"
                rx="5"
                fill={worldId === 'ice' ? '#3898E2' : '#F59E0B'}
              />
              <rect
                x="14"
                y="44"
                width="92"
                height="50"
                rx="16"
                fill={worldId === 'ice' ? '#49A8FF' : '#FFB732'}
                stroke="#FFFFFF"
                strokeWidth="4"
              />
              <rect
                x="56"
                y="24"
                width="48"
                height="42"
                rx="12"
                fill={worldId === 'ice' ? '#7A6FF0' : '#F25C66'}
                stroke="#FFFFFF"
                strokeWidth="4"
              />
              <rect x="66" y="34" width="28" height="20" rx="6" fill="#E8F6FF" />
              {/* Friendly face on boiler */}
              <circle cx="30" cy="66" r="3.5" fill="#1E293B" />
              <circle cx="44" cy="66" r="3.5" fill="#1E293B" />
              <path d="M31 76C34 80 40 80 43 76" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
              <circle cx="34" cy="100" r="14" fill="#334155" stroke="#CBD5E1" strokeWidth="4" />
              <circle cx="84" cy="100" r="14" fill="#334155" stroke="#CBD5E1" strokeWidth="4" />
            </svg>

            {current.letters.map((expectedLetter, idx) => {
              const placed = filledSlots[idx];
              const isHover = drag?.hoverSlotIdx === idx;
              return (
                <div
                  key={`${current.id}-slot-${idx}`}
                  ref={(el) => {
                    slotRefs.current[idx] = el;
                  }}
                  data-testid={`train-slot-${idx}`}
                  className="train-carriage"
                >
                  <div className={`carriage-body ${placed ? 'filled' : ''} ${isHover ? 'hint-glow' : ''}`}>
                    {placed ? (
                      <span className="carriage-filled-letter">{placed}</span>
                    ) : showHints ? (
                      <span className="carriage-ghost-letter">{expectedLetter}</span>
                    ) : (
                      <span className="carriage-ghost-letter">?</span>
                    )}
                  </div>
                  <div className="carriage-wheels">
                    <span className="carriage-wheel" />
                    <span className="carriage-wheel" />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="railway-track" />
        </div>

        {/* Chunky Pastel Letter Blocks */}
        <div className="letter-tray" data-testid="letter-tray">
          {blocks.map((block) => {
            const isUsed = usedUids.includes(block.uid);
            const isDragging = drag?.uid === block.uid;
            return (
              <div
                key={block.uid}
                data-testid={`letter-block-${block.letter}`}
                className={`letter-block color-${block.colorIdx} ${isUsed ? 'used' : ''}`}
                style={{ opacity: isDragging ? 0.25 : undefined }}
                onPointerDown={(e) => handleBlockPointerDown(e, block)}
                onPointerMove={handleBlockPointerMove}
                onPointerUp={handleBlockPointerUp}
                onPointerCancel={(e) => {
                  if (drag && e.pointerId === drag.pointerId) setDrag(null);
                }}
                onLostPointerCapture={(e) => {
                  if (drag && e.pointerId === drag.pointerId) setDrag(null);
                }}
              >
                {block.letter}
              </div>
            );
          })}
        </div>
      </div>

      {drag && (
        <div
          className={`drag-ghost letter-block color-${drag.colorIdx}`}
          style={{
            transform: `translate3d(${drag.x - 42}px, ${drag.y - 42}px, 0) scale(1.12)`,
          }}
        >
          {drag.letter}
        </div>
      )}

      <CelebrationBurst active={celebrating} worldId={worldId} />
    </>
  );
};
