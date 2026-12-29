import React, { useState } from 'react';
import { soundEngine } from '../engine/audio';
import { useGameStore } from '../store/gameStore';
import { IconMoon, IconSpeaker } from './Icons';

export const BedtimeOverlay: React.FC = () => {
  const active = useGameStore((s) => s.bedtimeActive);
  const extendBedtime = useGameStore((s) => s.extendBedtime);
  const [showParentUnlock, setShowParentUnlock] = useState(false);

  if (!active) return null;

  return (
    <div className="bedtime-overlay" role="dialog" aria-modal="true" data-testid="bedtime-overlay">
      <div style={{ color: '#fde047' }}>
        <IconMoon size={84} />
      </div>
      <div style={{ fontSize: 34, fontWeight: 700, fontFamily: 'ZCOOL KuaiLe, Quicksand, sans-serif' }}>
        休息一下眼睛吧
      </div>
      <div style={{ fontSize: 20, opacity: 0.9, maxWidth: 460 }}>
        Time to rest your eyes! Goodnight, sweetie!
      </div>

      <button
        type="button"
        className="toy-btn primary-bluey"
        onClick={() => soundEngine.playVoice('bedtime')}
      >
        <IconSpeaker size={24} />
        <span>Goodnight!</span>
      </button>

      {!showParentUnlock ? (
        <button
          type="button"
          style={{
            marginTop: 22,
            padding: '8px 18px',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.14)',
            color: 'rgba(255,255,255,0.85)',
            fontSize: 14,
          }}
          onClick={() => setShowParentUnlock(true)}
        >
          家长延长游玩时间
        </button>
      ) : (
        <div style={{ display: 'flex', gap: 12, marginTop: 18 }}>
          <button
            type="button"
            className="toy-btn"
            onClick={() => {
              setShowParentUnlock(false);
              extendBedtime(10);
            }}
          >
            +10 分钟
          </button>
          <button
            type="button"
            className="toy-btn"
            onClick={() => {
              setShowParentUnlock(false);
              extendBedtime(0);
            }}
          >
            关闭定时
          </button>
        </div>
      )}
    </div>
  );
};
