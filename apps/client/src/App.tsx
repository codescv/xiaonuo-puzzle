import React, { useEffect, useRef, useState } from 'react';
import {
  JIGSAW_LEVELS,
  OBJECT_LEVELS,
  spriteUrl,
  STICKER_WORDS,
  TRAIN_WORDS,
  WORDS,
  WORLDS,
} from './data/catalog';
import type { PlayMode, WorldId } from './data/types';
import { soundEngine } from './engine/audio';
import { confirmOtaBootIfNative, triggerLightHaptic } from './engine/native';
import { useGameStore } from './store/gameStore';
import { BedtimeOverlay } from './components/BedtimeOverlay';
import { FlatSceneBackdrop, type FlatSceneVariant } from './components/FlatSceneBackdrop';
import {
  IconBack,
  IconBook,
  IconCheck,
  IconLock,
  IconPuzzle,
  IconShapes,
  IconSnowflake,
  IconStar,
  IconSun,
  IconTrain,
} from './components/Icons';
import { JigsawGame } from './components/JigsawGame';
import { ObjectGame } from './components/ObjectGame';
import { ParentGateModal } from './components/ParentGateModal';
import { StickerAlbum } from './components/StickerAlbum';
import { WordTrainGame } from './components/WordTrainGame';

const ParentLockHoldButton: React.FC<{ onTrigger: () => void }> = ({ onTrigger }) => {
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const stop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setProgress(0);
  };

  useEffect(() => stop, []);

  const start = (e: React.PointerEvent) => {
    e.preventDefault();
    stop();
    startRef.current = performance.now();
    const duration = 1200;
    const step = (now: number) => {
      const p = Math.min(1, (now - startRef.current) / duration);
      setProgress(p);
      if (p >= 1) {
        stop();
        onTrigger();
      } else {
        rafRef.current = requestAnimationFrame(step);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const radius = 26;
  const circumference = 2 * Math.PI * radius;

  return (
    <button
      type="button"
      className="parent-hold-btn"
      data-testid="parent-lock-btn"
      aria-label="Hold for Parent Settings"
      title="长按进入家长设置"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
    >
      <IconLock size={22} />
      {progress > 0 && (
        <svg className="parent-hold-ring" viewBox="0 0 58 58">
          <circle
            cx="29"
            cy="29"
            r={radius}
            fill="none"
            stroke="#2584e0"
            strokeWidth="4"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            strokeLinecap="round"
          />
        </svg>
      )}
    </button>
  );
};

export const App: React.FC = () => {
  const route = useGameStore((s) => s.route);
  const navigate = useGameStore((s) => s.navigate);
  const goHome = useGameStore((s) => s.goHome);
  const openWorld = useGameStore((s) => s.openWorld);
  const starsEarned = useGameStore((s) => s.starsEarned);
  const completedJigsaws = useGameStore((s) => s.completedJigsaws);
  const completedObjects = useGameStore((s) => s.completedObjects);
  const completedTrains = useGameStore((s) => s.completedTrains);
  const unlockedStickers = useGameStore((s) => s.unlockedStickers);
  const unlockAllStickers = useGameStore((s) => s.settings.unlockAllStickers);
  const tickTimer = useGameStore((s) => s.tickTimer);
  const setParentGateOpen = useGameStore((s) => s.setParentGateOpen);

  useEffect(() => {
    void confirmOtaBootIfNative();
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => tickTimer(), 1000);
    return () => window.clearInterval(id);
  }, [tickTimer]);

  const sceneVariant: FlatSceneVariant = (() => {
    if (route.view === 'home') return 'home';
    if (route.view === 'album') return 'album';
    if (route.view === 'world' || route.view === 'train') return route.worldId;
    if (route.view === 'jigsaw') {
      const lv = JIGSAW_LEVELS.find((l) => l.id === route.levelId);
      return lv ? lv.worldId : 'ice';
    }
    if (route.view === 'objects') {
      const lv = OBJECT_LEVELS.find((l) => l.id === route.levelId);
      return lv ? lv.worldId : 'ice';
    }
    return 'home';
  })();

  const themeClass = `theme-${sceneVariant}`;

  const stickerCount = unlockAllStickers ? STICKER_WORDS.length : unlockedStickers.length;

  const worldDoneCount = (worldId: WorldId): { done: number; total: number } => {
    const j = JIGSAW_LEVELS.filter((l) => l.worldId === worldId);
    const o = OBJECT_LEVELS.filter((l) => l.worldId === worldId);
    const t = TRAIN_WORDS.filter((l) => l.worldId === worldId);
    const done =
      j.filter((l) => completedJigsaws.includes(l.id)).length +
      o.filter((l) => completedObjects.includes(l.id)).length +
      t.filter((l) => completedTrains.includes(l.id)).length;
    return { done, total: j.length + o.length + t.length };
  };

  return (
    <div className={`app-shell ${themeClass}`}>
      {route.view !== 'train' && <FlatSceneBackdrop variant={sceneVariant} />}
      {route.view === 'home' && (
        <>
          <header className="top-bar">
            <div className="brand-pill">
              <span className="brand-badge">
                <IconPuzzle size={24} />
              </span>
              <h1 className="brand-title">小诺拼拼宝</h1>
            </div>

            <div className="top-bar-group">
              <div className="star-counter" data-testid="star-counter">
                <IconStar size={22} filled />
                <span>{starsEarned}</span>
              </div>
              <button
                type="button"
                data-testid="open-album-btn"
                className="toy-btn primary-coral"
                onClick={() => {
                  soundEngine.unlock();
                  void triggerLightHaptic();
                  navigate({ view: 'album' });
                }}
              >
                <IconBook size={22} />
                <span>
                  {stickerCount}/{STICKER_WORDS.length}
                </span>
              </button>
              <ParentLockHoldButton onTrigger={() => setParentGateOpen(true)} />
            </div>
          </header>

          <main className="home-stage" data-testid="home-world-stage">
            {(['ice', 'bluey'] as WorldId[]).map((wid) => {
              const world = WORLDS[wid];
              const stats = worldDoneCount(wid);
              return (
                <button
                  key={wid}
                  type="button"
                  data-testid={`world-card-${wid}`}
                  className={`world-portal ${wid}`}
                  onClick={() => {
                    soundEngine.unlock();
                    void triggerLightHaptic();
                    void soundEngine.playVoice(world.welcomeAudio);
                    openWorld(wid, 'jigsaw');
                  }}
                >
                  <div className="world-portal-media">
                    <img src={world.heroImage} alt={world.nameEn} draggable={false} />
                    <span className="world-progress-chip">
                      <IconStar size={18} filled />
                      <span>
                        {stats.done} / {stats.total}
                      </span>
                    </span>
                  </div>
                  <div className="world-portal-footer">
                    <div>
                      <div className="world-portal-name">{world.nameZh}</div>
                      <div className="world-portal-sub">{world.nameEn}</div>
                    </div>
                    <span className="world-portal-icon">
                      {wid === 'ice' ? <IconSnowflake size={32} /> : <IconSun size={32} />}
                    </span>
                  </div>
                </button>
              );
            })}
          </main>
        </>
      )}

      {route.view === 'world' && (
        <>
          <header className="top-bar">
            <div className="top-bar-group">
              <button type="button" className="toy-btn icon-only" aria-label="Home" onClick={goHome}>
                <IconBack size={26} />
              </button>
              <div className="brand-pill">
                <span style={{ color: WORLDS[route.worldId].accentColor }}>
                  {route.worldId === 'ice' ? <IconSnowflake size={24} /> : <IconSun size={24} />}
                </span>
                <span className="brand-title" style={{ fontSize: 22 }}>
                  {WORLDS[route.worldId].nameZh}
                </span>
              </div>
            </div>

            <div className="top-bar-group">
              <div className="star-counter">
                <IconStar size={20} filled />
                <span>{starsEarned}</span>
              </div>
              <button
                type="button"
                className="toy-btn primary-coral"
                onClick={() => navigate({ view: 'album' })}
              >
                <IconBook size={22} />
                <span>
                  {stickerCount}/{STICKER_WORDS.length}
                </span>
              </button>
            </div>
          </header>

          {/* 3 Visual Play Mode Tabs */}
          <nav className="mode-tabs" aria-label="Play Modes">
            {(
              [
                { id: 'jigsaw', label: '拼图', icon: <IconPuzzle size={24} /> },
                { id: 'objects', label: '找物品', icon: <IconShapes size={24} /> },
                { id: 'train', label: '小火车', icon: <IconTrain size={24} /> },
              ] as { id: PlayMode; label: string; icon: React.ReactNode }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`mode-tab-${tab.id}`}
                className={`mode-tab ${route.mode === tab.id ? `active ${route.worldId}` : ''}`}
                onClick={() => {
                  soundEngine.unlock();
                  void triggerLightHaptic();
                  openWorld(route.worldId, tab.id);
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>

          {/* Mode 1: Jigsaw Scene Shelf */}
          {route.mode === 'jigsaw' && (
            <div className="level-grid two-col" data-testid="jigsaw-level-grid">
              {JIGSAW_LEVELS.filter((l) => l.worldId === route.worldId).map((lv) => {
                const done = completedJigsaws.includes(lv.id);
                return (
                  <button
                    key={lv.id}
                    type="button"
                    data-testid={`level-card-${lv.id}`}
                    className="level-card"
                    onClick={() => {
                      soundEngine.unlock();
                      void triggerLightHaptic();
                      navigate({ view: 'jigsaw', levelId: lv.id });
                    }}
                  >
                    <div className="level-card-thumb">
                      <img src={lv.image} alt={lv.title} draggable={false} />
                      {done && (
                        <span className="completed-ribbon">
                          <IconCheck size={20} />
                        </span>
                      )}
                    </div>
                    <div className="level-card-label">{lv.title}</div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Mode 2: Object Silhouette Shelf */}
          {route.mode === 'objects' && (
            <div className="level-grid two-col" data-testid="object-level-grid">
              {OBJECT_LEVELS.filter((l) => l.worldId === route.worldId).map((lv) => {
                const done = completedObjects.includes(lv.id);
                return (
                  <button
                    key={lv.id}
                    type="button"
                    data-testid={`level-card-${lv.id}`}
                    className="level-card"
                    onClick={() => {
                      soundEngine.unlock();
                      void triggerLightHaptic();
                      navigate({ view: 'objects', levelId: lv.id });
                    }}
                  >
                    <div className="level-card-thumb">
                      <img src={lv.backdrop} alt={lv.title} draggable={false} />
                      {done && (
                        <span className="completed-ribbon">
                          <IconCheck size={20} />
                        </span>
                      )}
                    </div>
                    <div className="level-card-label">{lv.title}</div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Mode 3: Letter Word Train Shelf */}
          {route.mode === 'train' && (
            <div className="level-grid" data-testid="train-level-grid">
              {TRAIN_WORDS.filter((t) => t.worldId === route.worldId).map((tw, idx) => {
                const done = completedTrains.includes(tw.id);
                const w = WORDS[tw.wordId];
                return (
                  <button
                    key={tw.id}
                    type="button"
                    data-testid={`level-card-${tw.id}`}
                    className="level-card"
                    onClick={() => {
                      soundEngine.unlock();
                      void triggerLightHaptic();
                      navigate({ view: 'train', worldId: route.worldId, wordIndex: idx });
                    }}
                  >
                    <div className="level-card-thumb sprite-thumb">
                      <img src={spriteUrl(tw.spriteId ?? tw.wordId)} alt={w?.display ?? tw.wordId} draggable={false} />
                      {done && (
                        <span className="completed-ribbon">
                          <IconCheck size={20} />
                        </span>
                      )}
                    </div>
                    <div className="level-card-label">{tw.letters.join(' ')}</div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {route.view === 'jigsaw' && (() => {
        const level = JIGSAW_LEVELS.find((l) => l.id === route.levelId);
        return level ? <JigsawGame key={level.id} level={level} /> : null;
      })()}

      {route.view === 'objects' && (() => {
        const level = OBJECT_LEVELS.find((l) => l.id === route.levelId);
        return level ? <ObjectGame key={level.id} level={level} /> : null;
      })()}

      {route.view === 'train' && (
        <WordTrainGame key={`${route.worldId}-${route.wordIndex}`} worldId={route.worldId} wordIndex={route.wordIndex} />
      )}

      {route.view === 'album' && <StickerAlbum />}

      <ParentGateModal />
      <BedtimeOverlay />
    </div>
  );
};
