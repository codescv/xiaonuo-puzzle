import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { OBJECT_LEVELS, spriteUrl, WORDS } from '../data/catalog';
import type { ObjectLevel, ObjectSlot } from '../data/types';
import { soundEngine } from '../engine/audio';
import { shuffleArray } from '../engine/jigsaw';
import { triggerLightHaptic, triggerSnapHaptic, triggerSuccessHaptic } from '../engine/native';
import { useGameStore } from '../store/gameStore';
import { CelebrationBurst } from './CelebrationBurst';
import { IconBack, IconNext, IconRefresh, IconSpeaker, IconSparkle } from './Icons';
import { MilestoneModal } from './MilestoneModal';

interface ObjectGameProps {
  level: ObjectLevel;
}

interface DragSticker {
  wordId: string;
  pointerId: number;
  x: number;
  y: number;
  nearTarget: boolean;
}

export const ObjectGame: React.FC<ObjectGameProps> = ({ level }) => {
  const bedtimeActive = useGameStore((s) => s.bedtimeActive);
  const navigate = useGameStore((s) => s.navigate);
  const markObjectComplete = useGameStore((s) => s.markObjectComplete);
  const unlockSticker = useGameStore((s) => s.unlockSticker);

  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [drag, setDrag] = useState<DragSticker | null>(null);
  const [hintWordId, setHintWordId] = useState<string | null>(null);
  const [activeWordId, setActiveWordId] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [showMilestone, setShowMilestone] = useState(false);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const completedRef = useRef(false);

  const traySlots = useMemo(() => shuffleArray(level.slots, `obj:${level.id}`), [level]);
  const isComplete = level.slots.length > 0 && level.slots.every((s) => placedIds.includes(s.wordId));

  useEffect(() => {
    if (bedtimeActive) setDrag(null);
  }, [bedtimeActive]);

  useEffect(() => {
    const clips = level.slots.flatMap((s) => [`word_${s.wordId}`, `phrase_${s.wordId}`]);
    soundEngine.preloadClips([...clips, 'praise_1', 'praise_2', 'praise_3']);
  }, [level]);

  useEffect(() => {
    setPlacedIds([]);
    setDrag(null);
    setHintWordId(null);
    setActiveWordId(null);
    setCelebrating(false);
    setShowMilestone(false);
    completedRef.current = false;
    lastActivityRef.current = Date.now();
  }, [level.id]);

  // 9.5s gentle idle glow hint
  useEffect(() => {
    if (isComplete) {
      setHintWordId(null);
      return;
    }
    const timer = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current > 9500) {
        const remaining = level.slots.find((s) => !placedIds.includes(s.wordId));
        if (remaining) setHintWordId(remaining.wordId);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isComplete, placedIds, level.slots]);

  useEffect(() => {
    if (!isComplete || completedRef.current) return;
    completedRef.current = true;
    setCelebrating(true);
    setShowMilestone(true);
    soundEngine.playFanfare();
    void triggerSuccessHaptic();
    markObjectComplete(
      level.id,
      level.slots.map((s) => s.wordId),
    );
    const t = window.setTimeout(() => soundEngine.playRandomPraise(), 1100);
    return () => window.clearTimeout(t);
  }, [isComplete, level, markObjectComplete]);

  const checkNearSlot = useCallback((slot: ObjectSlot, clientX: number, clientY: number): boolean => {
    const el = boardRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const targetX = rect.left + slot.x * rect.width;
    const targetY = rect.top + slot.y * rect.height;
    const radius = Math.max(rect.width * slot.scale * 0.62, 64);
    const dx = clientX - targetX;
    const dy = clientY - targetY;
    return dx * dx + dy * dy <= radius * radius;
  }, []);

  const handlePointerDown = (e: React.PointerEvent, wordId: string) => {
    if (drag || placedIds.includes(wordId)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    soundEngine.unlock();
    soundEngine.playPickup();
    soundEngine.playWord(wordId);
    void triggerLightHaptic();
    lastActivityRef.current = Date.now();
    setHintWordId(null);
    setActiveWordId(wordId);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic or cancelled pointer ids
    }
    setDrag({
      wordId,
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY - 26,
      nearTarget: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const slot = level.slots.find((s) => s.wordId === drag.wordId);
    const cx = e.clientX;
    const cy = e.clientY - 26;
    const nearTarget = slot ? checkNearSlot(slot, cx, cy) : false;
    setDrag((prev) => (prev ? { ...prev, x: cx, y: cy, nearTarget } : null));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const slot = level.slots.find((s) => s.wordId === drag.wordId);
    const cx = e.clientX;
    const cy = e.clientY - 26;
    lastActivityRef.current = Date.now();

    if (slot && checkNearSlot(slot, cx, cy)) {
      setPlacedIds((prev) => (prev.includes(slot.wordId) ? prev : [...prev, slot.wordId]));
      setActiveWordId(slot.wordId);
      unlockSticker(slot.wordId);
      soundEngine.playSnap();
      soundEngine.playWordAndPhrase(slot.wordId);
      void triggerSnapHaptic();
    } else {
      soundEngine.playGentleReturn();
    }
    setDrag(null);
  };

  const worldLevels = useMemo(() => OBJECT_LEVELS.filter((l) => l.worldId === level.worldId), [level.worldId]);
  const nextLevel = useMemo(() => {
    const idx = worldLevels.findIndex((l) => l.id === level.id);
    return worldLevels[(idx + 1) % worldLevels.length];
  }, [worldLevels, level.id]);

  const activeWord = activeWordId ? WORDS[activeWordId] : null;

  return (
    <>
      <div className="top-bar">
        <div className="top-bar-group">
          <button
            type="button"
            className="toy-btn icon-only"
            aria-label="Back"
            onClick={() => navigate({ view: 'world', worldId: level.worldId, mode: 'objects' })}
          >
            <IconBack size={26} />
          </button>
          <div className="duo-top-progress" aria-label={`${placedIds.length} of ${level.slots.length}`}>
            <div
              className="duo-top-progress-fill"
              style={{ width: `${Math.round((placedIds.length / Math.max(1, level.slots.length)) * 100)}%` }}
            />
            <span className="duo-top-progress-text">
              {placedIds.length} / {level.slots.length}
            </span>
          </div>
        </div>

        <div className="top-bar-group">
          <button
            type="button"
            className="toy-btn icon-only"
            aria-label="Restart"
            onClick={() => {
              setPlacedIds([]);
              setDrag(null);
              setActiveWordId(null);
              setCelebrating(false);
              setShowMilestone(false);
              completedRef.current = false;
              lastActivityRef.current = Date.now();
            }}
          >
            <IconRefresh size={22} />
          </button>

          {isComplete && nextLevel && (
            <button
              type="button"
              data-testid="next-object-level"
              className="toy-btn primary-mint"
              onClick={() => navigate({ view: 'objects', levelId: nextLevel.id })}
            >
              <span>Next</span>
              <IconNext size={22} />
            </button>
          )}
        </div>
      </div>

      <div className="play-workspace">
        <div className="board-column">
          <div className="board-frame">
            <div className="board-surface" ref={boardRef} data-testid="object-board">
              <img
                src={level.backdrop}
                alt={level.title}
                draggable={false}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', pointerEvents: 'none' }}
              />

              {level.slots.map((slot) => {
                const placed = placedIds.includes(slot.wordId);
                const isHint = hintWordId === slot.wordId;
                const isNear = drag?.wordId === slot.wordId && drag.nearTarget;
                return (
                  <div
                    key={slot.wordId}
                    data-testid={`object-slot-${slot.wordId}`}
                    className={`object-slot ${isHint ? 'hinting' : ''} ${isNear ? 'snapping' : ''}`}
                    style={{
                      left: `${slot.x * 100}%`,
                      top: `${slot.y * 100}%`,
                      width: `${slot.scale * 100}%`,
                      aspectRatio: '1 / 1',
                    }}
                  >
                    {placed ? (
                      <img
                        src={spriteUrl(slot.wordId)}
                        alt={WORDS[slot.wordId]?.display ?? slot.wordId}
                        className="object-placed-img"
                        draggable={false}
                        onClick={() => {
                          setActiveWordId(slot.wordId);
                          soundEngine.playSparkle();
                          soundEngine.playWordAndPhrase(slot.wordId);
                        }}
                      />
                    ) : (
                      <img
                        src={spriteUrl(slot.wordId)}
                        alt=""
                        className="object-silhouette-img"
                        draggable={false}
                        style={{
                          filter: isNear
                            ? 'brightness(0) invert(1) opacity(0.88) drop-shadow(0 0 12px #f59e0b)'
                            : undefined,
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="tray-panel object-tray-panel">
          {/* Dedicated non-occluding word bar — NEVER covers any object on the scene */}
          {activeWord ? (
            <button
              type="button"
              className="object-word-strip"
              data-testid="object-word-banner"
              onClick={() => soundEngine.playWordAndPhrase(activeWord.id)}
            >
              <span className="theater-speaker-badge">
                <IconSpeaker size={20} />
              </span>
              <div className="theater-active-copy">
                <div className="theater-active-title">{activeWord.word}</div>
                <div className="theater-active-phrase">{activeWord.phrase}</div>
              </div>
            </button>
          ) : (
            <div className="theater-prompt-hint object-prompt-hint">
              <IconSparkle size={18} />
              <span>Drag each item to its spot!</span>
            </div>
          )}

          <div className="tray-grid object-tray-grid" data-testid="object-tray">
            {traySlots.map((slot) => {
              const placed = placedIds.includes(slot.wordId);
              const dragging = drag?.wordId === slot.wordId;
              return (
                <div
                  key={slot.wordId}
                  data-testid={`object-piece-${slot.wordId}`}
                  className={`tray-item ${placed ? 'placed' : ''}`}
                  style={{
                    opacity: dragging ? 0.25 : undefined,
                    borderColor: hintWordId === slot.wordId ? '#f59e0b' : undefined,
                  }}
                  onPointerDown={(e) => handlePointerDown(e, slot.wordId)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={(e) => {
                    if (drag && e.pointerId === drag.pointerId) setDrag(null);
                  }}
                  onLostPointerCapture={(e) => {
                    if (drag && e.pointerId === drag.pointerId) setDrag(null);
                  }}
                >
                  <img src={spriteUrl(slot.wordId)} alt={WORDS[slot.wordId]?.display ?? slot.wordId} draggable={false} />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {drag && (
        <img
          className="drag-ghost"
          src={spriteUrl(drag.wordId)}
          alt=""
          style={{
            width: 136,
            height: 136,
            transform: `translate3d(${drag.x - 68}px, ${drag.y - 68}px, 0) scale(${drag.nearTarget ? 1.15 : 1.05})`,
          }}
        />
      )}

      <MilestoneModal
        open={showMilestone}
        worldId={level.worldId}
        imageSrc={level.backdrop}
        imageAlt={level.title}
        progressText={`${level.slots.length} / ${level.slots.length}`}
        headlinePrefix="太棒啦！完成了"
        highlightText={level.title}
        subtitle="所有物品都乖乖回到自己的位置啦！"
        ctaLabel={nextLevel ? '玩下一关' : '继续欣赏'}
        onCta={() => {
          setShowMilestone(false);
          if (nextLevel) navigate({ view: 'objects', levelId: nextLevel.id });
        }}
        onClose={() => setShowMilestone(false)}
      />

      <CelebrationBurst active={celebrating} worldId={level.worldId} />
    </>
  );
};
