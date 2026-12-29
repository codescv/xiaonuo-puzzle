import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { JIGSAW_LEVELS, WORDS } from '../data/catalog';
import type { JigsawGridSize, JigsawLevel } from '../data/types';
import { soundEngine } from '../engine/audio';
import {
  buildJigsawSvgPath,
  generateJigsawLayout,
  getGridDims,
  isWithinSnapRange,
  shuffleArray,
  traceJigsawPiecePath,
  type JigsawPieceSpec,
} from '../engine/jigsaw';
import { triggerLightHaptic, triggerSnapHaptic, triggerSuccessHaptic } from '../engine/native';
import { useGameStore } from '../store/gameStore';
import { CelebrationBurst } from './CelebrationBurst';
import { IconBack, IconCheck, IconEye, IconNext, IconRefresh, IconSpeaker, IconSparkle, IconStar } from './Icons';

interface JigsawGameProps {
  level: JigsawLevel;
}

interface PieceBitmap {
  id: number;
  dataUrl: string;
  width: number;
  height: number;
  padX: number;
  padY: number;
}

interface DragState {
  pieceId: number;
  pointerId: number;
  x: number;
  y: number;
  nearSlot: boolean;
}

const DIFFICULTIES: { size: JigsawGridSize; stars: number }[] = [
  { size: 4, stars: 1 },
  { size: 6, stars: 2 },
  { size: 9, stars: 3 },
  { size: 12, stars: 4 },
];

export const JigsawGame: React.FC<JigsawGameProps> = ({ level }) => {
  const settings = useGameStore((s) => s.settings);
  const bedtimeActive = useGameStore((s) => s.bedtimeActive);
  const navigate = useGameStore((s) => s.navigate);
  const markJigsawComplete = useGameStore((s) => s.markJigsawComplete);
  const unlockSticker = useGameStore((s) => s.unlockSticker);
  const setDefaultPieces = useGameStore((s) => s.setDefaultPieces);

  const [pieceCount, setPieceCount] = useState<JigsawGridSize>(settings.defaultPieces);
  const [showGhost, setShowGhost] = useState<boolean>(settings.showGhostUnderlay);
  const [placedIds, setPlacedIds] = useState<number[]>([]);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [hintPieceId, setHintPieceId] = useState<number | null>(null);
  const [justSnappedId, setJustSnappedId] = useState<number | null>(null);
  const [discoveredWords, setDiscoveredWords] = useState<string[]>([]);
  const [activeBannerWord, setActiveBannerWord] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [imgLoaded, setImgLoaded] = useState<HTMLImageElement | null>(null);
  const [boardSize, setBoardSize] = useState({ width: 640, height: 480 });
  const [bitmaps, setBitmaps] = useState<Record<number, PieceBitmap>>({});

  const boardRef = useRef<HTMLDivElement | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (bedtimeActive) setDrag(null);
  }, [bedtimeActive]);

  const specs = useMemo(() => generateJigsawLayout(pieceCount, level.id), [level.id, pieceCount]);
  const trayOrder = useMemo(() => shuffleArray(specs, `tray:${level.id}:${pieceCount}`), [specs, level.id, pieceCount]);
  const { cols, rows } = useMemo(() => getGridDims(pieceCount), [pieceCount]);
  const isComplete = placedIds.length === specs.length && specs.length > 0;

  // Preload level audio clips
  useEffect(() => {
    const clips = level.hotspots.flatMap((h) => [`word_${h.wordId}`, `phrase_${h.wordId}`]);
    soundEngine.preloadClips([...clips, 'praise_1', 'praise_2', 'praise_3']);
  }, [level]);

  // Reset puzzle when level or pieceCount changes
  useEffect(() => {
    setPlacedIds([]);
    setDrag(null);
    setHintPieceId(null);
    setJustSnappedId(null);
    setDiscoveredWords([]);
    setActiveBannerWord(null);
    setCelebrating(false);
    completedRef.current = false;
    lastActivityRef.current = Date.now();
  }, [level.id, pieceCount]);

  // Load image
  useEffect(() => {
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (active) setImgLoaded(img);
    };
    img.src = level.image;
    return () => {
      active = false;
    };
  }, [level.image]);

  // Track board dimensions responsively
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setBoardSize({ width: rect.width, height: rect.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pre-slice crisp Retina bitmaps for every interlocking jigsaw piece
  useEffect(() => {
    if (!imgLoaded) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderW = Math.round(boardSize.width * dpr);
    const renderH = Math.round(boardSize.height * dpr);
    if (renderW < 60 || renderH < 60) return;

    const cellW = renderW / cols;
    const cellH = renderH / rows;
    const padX = Math.ceil(cellW * 0.28);
    const padY = Math.ceil(cellH * 0.28);
    const nextMap: Record<number, PieceBitmap> = {};

    for (const spec of specs) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(cellW + padX * 2);
      canvas.height = Math.ceil(cellH + padY * 2);
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.save();
      traceJigsawPiecePath(ctx, spec, cellW, cellH, padX, padY);
      ctx.clip();
      ctx.drawImage(
        imgLoaded,
        padX - spec.col * cellW,
        padY - spec.row * cellH,
        renderW,
        renderH,
      );
      ctx.restore();

      // Tactile storybook piece edge bevel
      ctx.save();
      traceJigsawPiecePath(ctx, spec, cellW, cellH, padX, padY);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = Math.max(2, 2.5 * dpr);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(36, 52, 77, 0.22)';
      ctx.lineWidth = Math.max(1, 1.2 * dpr);
      ctx.stroke();
      ctx.restore();

      nextMap[spec.id] = {
        id: spec.id,
        dataUrl: canvas.toDataURL('image/png'),
        width: (cellW + padX * 2) / dpr,
        height: (cellH + padY * 2) / dpr,
        padX: padX / dpr,
        padY: padY / dpr,
      };
    }
    setBitmaps(nextMap);
  }, [imgLoaded, boardSize.width, boardSize.height, cols, rows, specs]);

  // Gentle 10-second idle hint (glows one unplaced piece's target slot)
  useEffect(() => {
    if (isComplete) {
      setHintPieceId(null);
      return;
    }
    const timer = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current > 9500) {
        const remaining = specs.filter((s) => !placedIds.includes(s.id));
        if (remaining.length > 0) {
          setHintPieceId(remaining[0].id);
        }
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isComplete, placedIds, specs]);

  // Trigger completion fanfare once all pieces placed
  useEffect(() => {
    if (!isComplete || completedRef.current) return;
    completedRef.current = true;
    setCelebrating(true);
    soundEngine.playFanfare();
    void triggerSuccessHaptic();
    markJigsawComplete(level.id, level.rewardStickerId);
    const t = window.setTimeout(() => {
      soundEngine.playRandomPraise();
    }, 450);
    return () => window.clearTimeout(t);
  }, [isComplete, level.id, level.rewardStickerId, markJigsawComplete]);

  const getSlotCenterViewport = useCallback(
    (spec: JigsawPieceSpec): { x: number; y: number; cellW: number; cellH: number } | null => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const cellW = rect.width / cols;
      const cellH = rect.height / rows;
      return {
        x: rect.left + (spec.col + 0.5) * cellW,
        y: rect.top + (spec.row + 0.5) * cellH,
        cellW,
        cellH,
      };
    },
    [cols, rows],
  );

  const handlePiecePointerDown = (e: React.PointerEvent, pieceId: number) => {
    if (drag || placedIds.includes(pieceId) || isComplete) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    soundEngine.unlock();
    soundEngine.playPickup();
    void triggerLightHaptic();
    lastActivityRef.current = Date.now();
    setHintPieceId(null);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic or cancelled pointer ids
    }
    setDrag({
      pieceId,
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY - 22,
      nearSlot: false,
    });
  };

  const handlePiecePointerMove = (e: React.PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const spec = specs.find((s) => s.id === drag.pieceId);
    const cx = e.clientX;
    const cy = e.clientY - 22;
    let nearSlot = false;
    if (spec) {
      const target = getSlotCenterViewport(spec);
      if (target) {
        nearSlot = isWithinSnapRange(cx, cy, target.x, target.y, target.cellW, target.cellH, 0.38);
      }
    }
    setDrag((prev) => (prev ? { ...prev, x: cx, y: cy, nearSlot } : null));
  };

  const handlePiecePointerUp = (e: React.PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const spec = specs.find((s) => s.id === drag.pieceId);
    const cx = e.clientX;
    const cy = e.clientY - 22;
    lastActivityRef.current = Date.now();

    if (spec) {
      const target = getSlotCenterViewport(spec);
      if (target && isWithinSnapRange(cx, cy, target.x, target.y, target.cellW, target.cellH, 0.4)) {
        setPlacedIds((prev) => (prev.includes(spec.id) ? prev : [...prev, spec.id]));
        setJustSnappedId(spec.id);
        soundEngine.playSnap();
        void triggerSnapHaptic();
        const t = window.setTimeout(() => setJustSnappedId((curr) => (curr === spec.id ? null : curr)), 450);
        timersRef.current.push(t);
      } else {
        soundEngine.playGentleReturn();
      }
    }
    setDrag(null);
  };

  const handleHotspotTap = (wordId: string) => {
    soundEngine.unlock();
    soundEngine.playSparkle();
    soundEngine.playWordAndPhrase(wordId);
    void triggerLightHaptic();
    setActiveBannerWord(wordId);
    const entry = WORDS[wordId];
    if (entry?.hasSprite) {
      unlockSticker(wordId);
    }
    if (!discoveredWords.includes(wordId)) {
      const next = [...discoveredWords, wordId];
      setDiscoveredWords(next);
      if (next.length === level.hotspots.length) {
        setCelebrating(false);
        const t = window.setTimeout(() => setCelebrating(true), 40);
        timersRef.current.push(t);
      }
    }
  };

  const worldLevels = useMemo(() => JIGSAW_LEVELS.filter((l) => l.worldId === level.worldId), [level.worldId]);
  const nextLevel = useMemo(() => {
    const idx = worldLevels.findIndex((l) => l.id === level.id);
    return worldLevels[(idx + 1) % worldLevels.length];
  }, [worldLevels, level.id]);

  const cellW = boardSize.width / cols;
  const cellH = boardSize.height / rows;
  const draggedBitmap = drag ? bitmaps[drag.pieceId] : null;
  const bannerWordEntry = activeBannerWord ? WORDS[activeBannerWord] : null;

  return (
    <>
      <div className="top-bar">
        <div className="top-bar-group">
          <button
            type="button"
            className="toy-btn icon-only"
            aria-label="Back"
            onClick={() => navigate({ view: 'world', worldId: level.worldId, mode: 'jigsaw' })}
          >
            <IconBack size={26} />
          </button>

          {/* Star difficulty selector */}
          <div className="top-bar-group" role="group" aria-label="Puzzle Pieces">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.size}
                type="button"
                data-testid={`difficulty-${d.size}`}
                className={`toy-btn diff-btn ${pieceCount === d.size ? (level.worldId === 'ice' ? 'primary-ice' : 'primary-bluey') : ''}`}
                onClick={() => {
                  setPieceCount(d.size);
                  setDefaultPieces(d.size);
                }}
              >
                <IconStar size={18} filled />
                <span>{d.size}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="top-bar-group">
          <button
            type="button"
            className={`toy-btn icon-only ${showGhost ? 'active-toggle' : ''}`}
            aria-label="Toggle Hint Picture"
            title="Show/Hide Guide"
            onClick={() => setShowGhost((v) => !v)}
          >
            <IconEye size={24} off={!showGhost} />
          </button>

          <button
            type="button"
            className="toy-btn icon-only"
            aria-label="Restart Puzzle"
            onClick={() => {
              setPlacedIds([]);
              setDrag(null);
              setDiscoveredWords([]);
              setActiveBannerWord(null);
              setCelebrating(false);
              completedRef.current = false;
              lastActivityRef.current = Date.now();
            }}
          >
            <IconRefresh size={22} />
          </button>

          {isComplete && nextLevel && (
            <button
              type="button"
              data-testid="next-level-btn"
              className="toy-btn primary-mint"
              onClick={() => navigate({ view: 'jigsaw', levelId: nextLevel.id })}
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
            <div className="board-surface" ref={boardRef} data-testid="jigsaw-board">
              {/* Ghost underlay or full completed picture */}
              <img
                src={level.image}
                alt={level.title}
                draggable={false}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  opacity: isComplete ? 1 : showGhost ? 0.24 : 0.04,
                  transition: 'opacity 360ms ease',
                  pointerEvents: 'none',
                }}
              />

              {/* SVG slot grid & idle glow hint */}
              {!isComplete && (
                <svg
                  viewBox={`0 0 ${boardSize.width} ${boardSize.height}`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'none',
                  }}
                >
                  {specs.map((spec) => {
                    const isPlaced = placedIds.includes(spec.id);
                    if (isPlaced) return null;
                    const d = buildJigsawSvgPath(spec, cellW, cellH, spec.col * cellW, spec.row * cellH);
                    const isHint = hintPieceId === spec.id;
                    const isDragTarget = drag?.pieceId === spec.id && drag.nearSlot;
                    return (
                      <path
                        key={spec.id}
                        d={d}
                        fill={
                          isDragTarget
                            ? 'rgba(250, 204, 21, 0.28)'
                            : isHint
                              ? 'rgba(251, 191, 36, 0.22)'
                              : 'rgba(255, 255, 255, 0.14)'
                        }
                        stroke={
                          isDragTarget || isHint ? '#f59e0b' : 'rgba(36, 52, 77, 0.24)'
                        }
                        strokeWidth={isDragTarget || isHint ? 4 : 2}
                        strokeDasharray={isDragTarget || isHint ? 'none' : '6 6'}
                      />
                    );
                  })}
                </svg>
              )}

              {/* Placed interlocking piece bitmaps */}
              {!isComplete &&
                placedIds.map((pid) => {
                  const spec = specs.find((s) => s.id === pid);
                  const bmp = bitmaps[pid];
                  if (!spec || !bmp) return null;
                  const left = spec.col * cellW - bmp.padX;
                  const top = spec.row * cellH - bmp.padY;
                  return (
                    <img
                      key={pid}
                      src={bmp.dataUrl}
                      alt=""
                      draggable={false}
                      style={{
                        position: 'absolute',
                        left,
                        top,
                        width: bmp.width,
                        height: bmp.height,
                        pointerEvents: 'none',
                        animation: justSnappedId === pid ? 'snapBounce 340ms ease' : undefined,
                      }}
                    />
                  );
                })}

              {/* Interactive Word Theater Hotspots after completion! */}
              {isComplete &&
                level.hotspots.map((spot) => {
                  const done = discoveredWords.includes(spot.wordId);
                  return (
                    <button
                      key={spot.wordId}
                      type="button"
                      data-testid={`hotspot-${spot.wordId}`}
                      className={`hotspot-btn ${done ? 'discovered' : ''}`}
                      style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }}
                      aria-label={WORDS[spot.wordId]?.display ?? spot.wordId}
                      onClick={() => handleHotspotTap(spot.wordId)}
                    >
                      {done ? <IconCheck size={28} /> : <IconSparkle size={28} />}
                    </button>
                  );
                })}

              {/* Floating spoken English word card */}
              {isComplete && bannerWordEntry && (
                <button
                  type="button"
                  className="floating-word-banner"
                  data-testid="word-banner"
                  onClick={() => soundEngine.playWordAndPhrase(bannerWordEntry.id)}
                >
                  <span
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      background: '#fef08a',
                      color: '#b45309',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <IconSpeaker size={24} />
                  </span>
                  <div style={{ textAlign: 'left' }}>
                    <div className="floating-word-text">{bannerWordEntry.word}</div>
                    <div className="floating-word-phrase">{bannerWordEntry.phrase}</div>
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Piece Tray (or Word Progress Card once complete) */}
        <div className="tray-panel">
          {!isComplete ? (
            <div className="tray-grid" data-testid="jigsaw-tray">
              {trayOrder.map((spec) => {
                const isPlaced = placedIds.includes(spec.id);
                const isDragging = drag?.pieceId === spec.id;
                const bmp = bitmaps[spec.id];
                return (
                  <div
                    key={spec.id}
                    data-testid={`tray-piece-${spec.id}`}
                    className={`tray-item ${isPlaced ? 'placed' : ''}`}
                    style={{
                      opacity: isDragging ? 0.25 : undefined,
                      borderColor: hintPieceId === spec.id ? '#f59e0b' : undefined,
                    }}
                    onPointerDown={(e) => handlePiecePointerDown(e, spec.id)}
                    onPointerMove={handlePiecePointerMove}
                    onPointerUp={handlePiecePointerUp}
                    onPointerCancel={(e) => {
                      if (drag && e.pointerId === drag.pointerId) setDrag(null);
                    }}
                    onLostPointerCapture={(e) => {
                      if (drag && e.pointerId === drag.pointerId) setDrag(null);
                    }}
                  >
                    {bmp ? <img src={bmp.dataUrl} alt={`piece ${spec.id + 1}`} draggable={false} /> : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 14,
                padding: 8,
                textAlign: 'center',
              }}
            >
              <div style={{ color: '#f59e0b' }}>
                <IconSparkle size={44} />
              </div>
              <div style={{ fontSize: 22, fontWeight: 700 }}>Tap the Stars!</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                {level.hotspots.map((spot) => {
                  const w = WORDS[spot.wordId];
                  const done = discoveredWords.includes(spot.wordId);
                  return (
                    <button
                      key={spot.wordId}
                      type="button"
                      className={`toy-btn ${done ? 'primary-mint' : ''}`}
                      style={{ width: '100%', minHeight: 46, fontSize: 17 }}
                      onClick={() => handleHotspotTap(spot.wordId)}
                    >
                      <IconSpeaker size={20} />
                      <span>{w?.word ?? spot.wordId.toUpperCase()}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating dragged piece */}
      {drag && draggedBitmap && (
        <img
          className="drag-ghost"
          src={draggedBitmap.dataUrl}
          alt=""
          style={{
            width: draggedBitmap.width,
            height: draggedBitmap.height,
            transform: `translate3d(${drag.x - draggedBitmap.width / 2}px, ${drag.y - draggedBitmap.height / 2}px, 0) scale(${drag.nearSlot ? 1.04 : 1.08})`,
          }}
        />
      )}

      <CelebrationBurst active={celebrating} worldId={level.worldId} />
    </>
  );
};
