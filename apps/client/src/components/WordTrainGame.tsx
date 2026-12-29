import React, { useEffect, useMemo, useRef, useState } from 'react';
import { spriteUrl, TRAIN_WORDS, WORDS } from '../data/catalog';
import { customIconDataUrl } from '../data/customIcons';
import type { TrainWordLevel, WorldId } from '../data/types';
import { soundEngine } from '../engine/audio';
import { shuffleArray } from '../engine/jigsaw';
import { triggerLightHaptic, triggerSnapHaptic, triggerSuccessHaptic } from '../engine/native';
import { useGameStore } from '../store/gameStore';
import { CelebrationBurst } from './CelebrationBurst';
import { IconBack, IconEye, IconNext, IconSpeaker } from './Icons';

interface WordTrainGameProps {
  worldId: WorldId;
  wordIndex: number;
}

interface TrayBlock {
  uid: string;
  letter: string;
}

interface DragLetter {
  uid: string;
  letter: string;
  pointerId: number;
  x: number;
  y: number;
  hoverSlotIdx: number | null;
}

/** Playful full-bleed flat vector scenic background directly inspired by modern flat kids spelling games */
const FlatWordWorldSvg: React.FC<{ worldId: WorldId }> = ({ worldId }) => {
  if (worldId === 'ice') {
    return (
      <svg
        className="train-flat-bg-svg"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
        aria-hidden="true"
      >
        <rect width="1200" height="800" fill="#BCE3FF" />
        {/* Soft flat ice-sky silhouettes */}
        <path
          d="M0 540 C80 430 140 430 190 510 C250 400 325 405 385 505 C450 420 530 430 600 520 C680 415 760 420 845 510 C920 435 1020 440 1200 530 L1200 800 L0 800 Z"
          fill="#A6D5FA"
        />
        {/* Flat lavender-blue snowy hills */}
        <path
          d="M0 618 C145 545 270 555 390 618 C520 535 675 542 815 620 C945 552 1080 560 1200 612 L1200 800 L0 800 Z"
          fill="#D4CEFF"
        />
        {/* Mini flat snowy trees (kept cleanly to the left & right edges so center mascot stays unobstructed) */}
        <g>
          <rect x="135" y="555" width="9" height="30" rx="4" fill="#8C7BBF" />
          <rect x="116" y="512" width="46" height="50" rx="16" fill="#7EAEEB" />
          <circle cx="130" cy="526" r="5" fill="#FFFFFF" opacity="0.7" />

          <rect x="1045" y="565" width="9" height="28" rx="4" fill="#8C7BBF" />
          <rect x="1028" y="526" width="42" height="44" rx="14" fill="#7EAEEB" />
        </g>
        {/* Foreground bright snow hills */}
        <path
          d="M0 688 C160 622 330 635 485 696 C645 626 840 634 1005 696 C1090 662 1155 668 1200 686 L1200 800 L0 800 Z"
          fill="#EFF7FF"
        />
        {/* Crisp flat white clouds, snowflakes & sparkles */}
        <g fill="#FFFFFF">
          <rect x="125" y="562" width="54" height="18" rx="9" />
          <circle cx="145" cy="560" r="12" />
          <rect x="650" y="544" width="44" height="14" rx="7" />
          <circle cx="668" cy="542" r="9" />
          {/* Little twinkling 4-point stars */}
          <path d="M168 680L172 690L182 694L172 698L168 708L164 698L154 694L164 690Z" fill="#FFD452" />
          <path d="M510 730L513 738L521 741L513 744L510 752L507 744L499 741L507 738Z" fill="#FFD452" />
          <circle cx="340" cy="705" r="7" fill="#A9D6FF" />
          <circle cx="760" cy="726" r="7" fill="#A9D6FF" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      className="train-flat-bg-svg"
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMax slice"
      fill="none"
      aria-hidden="true"
    >
      <rect width="1200" height="800" fill="#B5E3FD" />
      {/* Distant tall rounded flat sky-blue hills (Figure 1 signature silhouette!) */}
      <path
        d="M0 530 C70 430 135 435 185 510 C235 415 305 415 360 500 C430 435 495 445 555 515 C630 405 715 410 795 505 C875 435 955 440 1030 512 C1095 450 1150 455 1200 505 L1200 800 L0 800 Z"
        fill="#9AD3F6"
      />
      {/* Mid bright flat green hills */}
      <path
        d="M0 618 C130 540 250 545 365 612 C480 530 620 534 745 612 C880 544 1035 548 1200 610 L1200 800 L0 800 Z"
        fill="#66CB64"
      />
      {/* Cute flat lollipop trees on outer hills (never behind center portrait mascot!) */}
      <g>
        <rect x="155" y="556" width="9" height="34" rx="4" fill="#7D4927" />
        <rect x="136" y="512" width="46" height="50" rx="14" fill="#46A64C" />
        <circle cx="149" cy="526" r="4" fill="#5BC15F" />

        <rect x="1030" y="564" width="9" height="30" rx="4" fill="#7D4927" />
        <rect x="1012" y="524" width="44" height="44" rx="13" fill="#46A64C" />
      </g>
      {/* Foreground lush green hills */}
      <path
        d="M0 690 C165 628 315 636 475 704 C630 634 805 638 975 700 C1070 666 1140 668 1200 688 L1200 800 L0 800 Z"
        fill="#4CB453"
      />
      {/* Tiny white clouds & cute flat daisies (Figure 1 details!) */}
      <g>
        <rect x="135" y="556" width="52" height="17" rx="8.5" fill="#FFFFFF" />
        <circle cx="155" cy="554" r="11" fill="#FFFFFF" />

        <rect x="700" y="564" width="44" height="14" rx="7" fill="#FFFFFF" />
        <circle cx="716" cy="562" r="9" fill="#FFFFFF" />

        <rect x="112" y="676" width="24" height="8" rx="4" fill="#FFFFFF" opacity="0.85" />
        <rect x="466" y="616" width="20" height="7" rx="3.5" fill="#FFFFFF" opacity="0.85" />

        {/* Little white flower with orange center */}
        <g transform="translate(274, 728)">
          <circle cx="0" cy="-7" r="6" fill="#FFFFFF" />
          <circle cx="7" cy="0" r="6" fill="#FFFFFF" />
          <circle cx="0" cy="7" r="6" fill="#FFFFFF" />
          <circle cx="-7" cy="0" r="6" fill="#FFFFFF" />
          <circle cx="0" cy="0" r="5" fill="#F59E0B" />
        </g>
        <g transform="translate(860, 724)">
          <circle cx="0" cy="-6" r="5.5" fill="#FFFFFF" />
          <circle cx="6" cy="0" r="5.5" fill="#FFFFFF" />
          <circle cx="0" cy="6" r="5.5" fill="#FFFFFF" />
          <circle cx="-6" cy="0" r="5.5" fill="#FFFFFF" />
          <circle cx="0" cy="0" r="4.5" fill="#F59E0B" />
        </g>
      </g>
    </svg>
  );
};

export const WordTrainGame: React.FC<WordTrainGameProps> = ({ worldId, wordIndex }) => {
  const settings = useGameStore((s) => s.settings);
  const bedtimeActive = useGameStore((s) => s.bedtimeActive);
  const customWords = useGameStore((s) => s.customWords);
  const navigate = useGameStore((s) => s.navigate);
  const markTrainComplete = useGameStore((s) => s.markTrainComplete);

  const worldWords = useMemo<TrainWordLevel[]>(() => {
    const base = TRAIN_WORDS.filter((t) => t.worldId === worldId);
    const custom: TrainWordLevel[] = customWords
      .filter((cw) => cw.worldId === worldId && cw.word.length >= 2 && cw.word.length <= 10)
      .map((cw) => ({
        id: `train_${cw.id}`,
        wordId: cw.id,
        worldId: cw.worldId,
        letters: cw.word.split(''),
        customWord: cw,
      }));
    return [...base, ...custom];
  }, [worldId, customWords]);
  const safeIndex = ((wordIndex % worldWords.length) + worldWords.length) % worldWords.length;
  const current = worldWords[safeIndex];
  const wordEntry = current.customWord ?? WORDS[current.wordId];
  const currentImageSrc = current.customWord
    ? current.customWord.imageDataUrl || customIconDataUrl(current.customWord.iconId)
    : spriteUrl(current.spriteId ?? current.wordId);
  const isLongWord = current.letters.length >= 5;

  const [showHints, setShowHints] = useState(settings.showTrainHints);
  const [filledSlots, setFilledSlots] = useState<(string | null)[]>([]);
  const [usedUids, setUsedUids] = useState<string[]>([]);
  const [drag, setDrag] = useState<DragLetter | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const completedRef = useRef(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);

  useEffect(() => {
    if (bedtimeActive) setDrag(null);
  }, [bedtimeActive]);

  const blocks = useMemo<TrayBlock[]>(() => {
    const raw = current.letters.map((letter, idx) => ({
      uid: `${current.id}-${idx}-${letter}`,
      letter,
    }));
    const shuffled = shuffleArray(raw, `blocks:${current.id}`);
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
    setCelebrating(false);
    completedRef.current = false;

    const clips = [
      ...(current.customWord ? [] : [`word_${current.wordId}`, `phrase_${current.wordId}`]),
      'train_go',
      ...current.letters.map((l) => `letter_${l.toLowerCase()}`),
    ];
    soundEngine.preloadClips(clips);

    const t = window.setTimeout(() => {
      if (wordEntry) {
        soundEngine.playAnyWord(
          {
            id: current.wordId,
            word: wordEntry.word,
            display: wordEntry.display,
            phrase: wordEntry.phrase,
          },
          false,
        );
      }
    }, 260);
    return () => window.clearTimeout(t);
  }, [current, wordEntry]);

  const isComplete =
    filledSlots.length === current.letters.length &&
    filledSlots.every((l, idx) => l === current.letters[idx]);

  const activeEmptyIdx = filledSlots.findIndex((s) => s === null);

  useEffect(() => {
    if (!isComplete || completedRef.current) return;
    completedRef.current = true;
    setCelebrating(true);
    soundEngine.playTrainWhistle();
    void triggerSuccessHaptic();
    markTrainComplete(current.id, current.spriteId ?? current.wordId);

    const t1 = window.setTimeout(() => {
      if (wordEntry) {
        soundEngine.playAnyWord(
          {
            id: current.wordId,
            word: wordEntry.word,
            display: wordEntry.display,
            phrase: wordEntry.phrase,
          },
          true,
        );
      }
    }, 520);
    return () => window.clearTimeout(t1);
  }, [isComplete, current.id, current.wordId, current.spriteId, current.customWord, wordEntry, markTrainComplete]);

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
      if (dist <= Math.max(rect.width * 0.9, 68)) {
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
    <div className={`train-flat-shell ${worldId}`}>
      <FlatWordWorldSvg worldId={worldId} />

      {/* Minimal Playful Flat HUD echoing Figure 1 (Back circle + Cloud Level Badge) */}
      <div className="top-bar train-top-bar">
        <div className="top-bar-group">
          <button
            type="button"
            className="toy-btn icon-only flat-circle-back"
            aria-label="Back"
            onClick={() => navigate({ view: 'world', worldId, mode: 'train' })}
          >
            <IconBack size={24} />
          </button>

          {/* Cloud-shaped level badge like Figure 1 */}
          <div className="cloud-level-badge" aria-label={`Word ${safeIndex + 1} of ${worldWords.length}`}>
            <span className="cloud-badge-num">{safeIndex + 1}</span>
            <span className="cloud-badge-total">/{worldWords.length}</span>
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
            <IconEye size={22} off={!showHints} />
          </button>

          <button
            type="button"
            data-testid="next-train-word"
            className={`toy-btn ${isComplete ? 'primary-mint' : ''}`}
            onClick={() => navigate({ view: 'train', worldId, wordIndex: nextWordIndex })}
          >
            <span>Next</span>
            <IconNext size={20} />
          </button>
        </div>
      </div>

      {/* Main Flat Illustrated Spelling Stage */}
      <div className="train-flat-stage" data-testid="word-train-stage">
        {/* Left/Top Column: White Thought Bubble + Chunky Flat Letter Slots */}
        <div className="train-puzzle-column">
          {/* White fluffy thought bubble holding target picture */}
          <button
            type="button"
            data-testid="train-speak-btn"
            className={`thought-bubble-card ${isComplete ? 'celebrate-pop' : ''}`}
            aria-label={`Listen to ${wordEntry?.display ?? current.wordId}`}
            onClick={() => {
              soundEngine.unlock();
              void triggerLightHaptic();
              if (wordEntry) {
                soundEngine.playAnyWord(
                  {
                    id: current.wordId,
                    word: wordEntry.word,
                    display: wordEntry.display,
                    phrase: wordEntry.phrase,
                  },
                  true,
                );
              }
            }}
          >
            <img
              src={currentImageSrc}
              alt={wordEntry?.display ?? current.wordId}
              className="thought-bubble-sprite"
              draggable={false}
            />
            <span className="thought-speaker-dot">
              <IconSpeaker size={18} />
            </span>
          </button>

          {/* Chunky Flat Tactile Letter Tiles Row (Figure 1 signature!) */}
          <div className={`flat-word-slots ${isComplete ? 'completed' : ''} ${isLongWord ? 'long-word' : ''}`}>
            {current.letters.map((expectedLetter, idx) => {
              const placed = filledSlots[idx];
              const isHover = drag?.hoverSlotIdx === idx;
              const isActiveSlot = !isComplete && activeEmptyIdx === idx;
              return (
                <div
                  key={`${current.id}-slot-${idx}`}
                  ref={(el) => {
                    slotRefs.current[idx] = el;
                  }}
                  data-testid={`train-slot-${idx}`}
                  className={`flat-slot-tile ${placed ? `filled ${worldId}` : 'empty'} ${isActiveSlot ? 'active-next' : ''} ${isHover ? 'hover-target' : ''}`}
                >
                  {placed ? (
                    <span className="flat-slot-letter">{placed}</span>
                  ) : showHints ? (
                    <span className="flat-slot-ghost">{expectedLetter}</span>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* English phrase celebration badge upon completion */}
          {isComplete && wordEntry && (
            <div className="flat-word-complete-pill">
              <IconSpeaker size={18} />
              <span>{wordEntry.phrase}</span>
            </div>
          )}
        </div>

        {/* Right / Bottom Cute Smiling Flat Character Holding the Blue Letter Tiles (Figure 1!) */}
        <div className={`mascot-letter-holder ${worldId}`}>
          {/* Cute Flat Hat on top */}
          <div className="mascot-hat" aria-hidden="true">
            {worldId === 'bluey' ? (
              <svg width="70" height="38" viewBox="0 0 70 38" fill="none">
                <rect x="8" y="28" width="54" height="8" rx="4" fill="#222A35" />
                <rect x="18" y="4" width="34" height="26" rx="10" fill="#222A35" />
                <rect x="18" y="18" width="34" height="7" fill="#FF9832" />
              </svg>
            ) : (
              <svg width="74" height="42" viewBox="0 0 74 42" fill="none">
                <circle cx="37" cy="8" r="8" fill="#FFFFFF" />
                <path d="M16 32C16 18 25 10 37 10C49 10 58 18 58 32H16Z" fill="#F472B6" />
                <rect x="11" y="28" width="52" height="10" rx="5" fill="#FBCFE8" />
              </svg>
            )}
          </div>

          {/* Mascot friendly body housing the interactive letter tiles */}
          <div className="mascot-body">
            {/* Waving flat side arms */}
            <span className="mascot-arm left" aria-hidden="true" />
            <span className="mascot-arm right" aria-hidden="true" />

            {/* Adorable minimalist smiling face (exact Figure 1 charm!) */}
            <div className="mascot-face" aria-hidden="true">
              <span className="mascot-cheek" />
              <span className="mascot-eye" />
              <span className="mascot-smile" />
              <span className="mascot-eye" />
              <span className="mascot-cheek" />
            </div>

            {/* Chunky Tactile Sky-Blue Letter Choice Tiles */}
            <div className={`mascot-letter-tray ${isLongWord ? 'long-word-grid' : ''}`} data-testid="letter-tray">
              {blocks.map((block) => {
                const isUsed = usedUids.includes(block.uid);
                const isDragging = drag?.uid === block.uid;
                return (
                  <div
                    key={block.uid}
                    data-testid={`letter-block-${block.letter}`}
                    className={`flat-choice-tile ${isUsed ? 'used' : ''}`}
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

          {/* Cute tree trunk / snow base underneath on desktop/iPad */}
          <div className="mascot-trunk" aria-hidden="true" />
        </div>
      </div>

      {/* Floating dragged flat letter tile */}
      {drag && (
        <div
          className="drag-ghost flat-choice-tile dragging"
          style={{
            transform: `translate3d(${drag.x - 36}px, ${drag.y - 36}px, 0) scale(1.12)`,
          }}
        >
          {drag.letter}
        </div>
      )}

      <CelebrationBurst active={celebrating} worldId={worldId} />
    </div>
  );
};
