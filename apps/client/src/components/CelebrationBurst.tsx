import React, { useMemo } from 'react';
import type { WorldId } from '../data/types';

interface CelebrationBurstProps {
  active: boolean;
  worldId: WorldId;
  count?: number;
}

interface Particle {
  id: number;
  leftPct: number;
  delayMs: number;
  durationMs: number;
  size: number;
  color: string;
  shape: 'star' | 'dot' | 'snow' | 'balloon';
  driftPx: number;
}

const ICE_COLORS = ['#60B6FF', '#A78BFA', '#FBBF24', '#FFFFFF', '#38BDF8'];
const BLUEY_COLORS = ['#F43F5E', '#F59E0B', '#38BDF8', '#4ADE80', '#FB7185'];

export const CelebrationBurst: React.FC<CelebrationBurstProps> = ({ active, worldId, count = 26 }) => {
  const particles = useMemo<Particle[]>(() => {
    const palette = worldId === 'ice' ? ICE_COLORS : BLUEY_COLORS;
    return Array.from({ length: count }, (_, i) => {
      const ratio = (i + 0.5) / count;
      const shape: Particle['shape'] =
        worldId === 'ice'
          ? i % 3 === 0
            ? 'snow'
            : i % 3 === 1
              ? 'star'
              : 'dot'
          : i % 4 === 0
            ? 'balloon'
            : i % 2 === 0
              ? 'star'
              : 'dot';
      return {
        id: i,
        leftPct: Math.round(((ratio * 92 + 4 + ((i * 19) % 7) - 3) % 94) + 3),
        delayMs: (i * 75) % 950,
        durationMs: 1800 + ((i * 211) % 1100),
        size: shape === 'balloon' ? 26 : 14 + ((i * 5) % 12),
        color: palette[i % palette.length],
        shape,
        driftPx: ((i % 2 === 0 ? 1 : -1) * (18 + ((i * 13) % 34))),
      };
    });
  }, [count, worldId]);

  if (!active) return null;

  return (
    <div className="celebration-layer" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className={`celebration-particle celebration-${p.shape}`}
          style={{
            left: `${p.leftPct}%`,
            width: `${p.size}px`,
            height: `${p.shape === 'balloon' ? Math.round(p.size * 1.25) : p.size}px`,
            backgroundColor: p.shape === 'star' || p.shape === 'snow' ? 'transparent' : p.color,
            color: p.color,
            animationDelay: `${p.delayMs}ms`,
            animationDuration: `${p.durationMs}ms`,
            ['--drift-x' as string]: `${p.driftPx}px`,
          }}
        >
          {p.shape === 'star' && (
            <svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor">
              <path d="M12 2l2.9 6.2 6.8.9-5 4.8 1.2 6.8L12 17.5 6.1 20.7l1.2-6.8-5-4.8 6.8-.9L12 2z" />
            </svg>
          )}
          {p.shape === 'snow' && (
            <svg viewBox="0 0 24 24" width="100%" height="100%" stroke="currentColor" strokeWidth="2.4" fill="none">
              <path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17" strokeLinecap="round" />
            </svg>
          )}
        </span>
      ))}
    </div>
  );
};
