import React, { useEffect, useMemo, useState } from 'react';
import type { JigsawGridSize } from '../data/types';
import { readPassiveOtaStatus, type OtaStatusInfo } from '../engine/native';
import { useGameStore } from '../store/gameStore';

const APP_VERSION = '0.1.0';

export const ParentGateModal: React.FC = () => {
  const open = useGameStore((s) => s.parentGateOpen);
  const setOpen = useGameStore((s) => s.setParentGateOpen);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const resetProgress = useGameStore((s) => s.resetProgress);
  const starsEarned = useGameStore((s) => s.starsEarned);
  const unlockedStickers = useGameStore((s) => s.unlockedStickers);

  const [unlocked, setUnlocked] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [otaInfo, setOtaInfo] = useState<OtaStatusInfo>({
    platform: 'web',
    activeVersion: APP_VERSION,
    statusLine: null,
  });

  const challenge = useMemo(() => {
    const a = 3 + (Date.now() % 4);
    const b = 2 + ((Date.now() >> 2) % 4);
    const sum = a + b;
    const options = [sum, sum + 2, sum - 1].sort((x, y) => x - y);
    return { a, b, sum, options };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setUnlocked(false);
      setConfirmReset(false);
      return;
    }
    void readPassiveOtaStatus(APP_VERSION).then(setOtaInfo);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Parent Settings"
      data-testid="parent-gate-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">{unlocked ? '家长设置' : '家长验证'}</h2>
          <button
            type="button"
            className="chip-btn"
            data-testid="close-parent-modal"
            onClick={() => setOpen(false)}
          >
            关闭
          </button>
        </div>

        {!unlocked ? (
          <div style={{ textAlign: 'center', padding: '12px 0 8px' }}>
            <div style={{ fontSize: 16, color: '#5b6d87', marginBottom: 14 }}>
              请计算下面的算式进入家长设置
            </div>
            <div style={{ fontSize: 34, fontWeight: 700, marginBottom: 20 }}>
              {challenge.a} + {challenge.b} = ?
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 14 }}>
              {challenge.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  data-testid={`gate-ans-${opt}`}
                  className="toy-btn primary-ice"
                  style={{ minWidth: 74, fontSize: 24 }}
                  onClick={() => {
                    if (opt === challenge.sum) {
                      setUnlocked(true);
                    }
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div className="setting-row">
              <div>
                <div style={{ fontWeight: 700 }}>默认拼图难度</div>
                <div style={{ fontSize: 13, color: '#5b6d87' }}>适合 4 岁建议从 4 或 6 片起步</div>
              </div>
              <div className="setting-chips">
                {([4, 6, 9, 12] as JigsawGridSize[]).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`chip-btn ${settings.defaultPieces === n ? 'selected' : ''}`}
                    onClick={() => updateSettings({ defaultPieces: n })}
                  >
                    {n}片
                  </button>
                ))}
              </div>
            </div>

            <div className="setting-row">
              <div>
                <div style={{ fontWeight: 700 }}>护眼定时提醒</div>
                <div style={{ fontSize: 13, color: '#5b6d87' }}>到时间显示温柔晚安休息页</div>
              </div>
              <div className="setting-chips">
                {([0, 10, 15, 20, 30] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`chip-btn ${settings.timerMinutes === m ? 'selected' : ''}`}
                    onClick={() => updateSettings({ timerMinutes: m })}
                  >
                    {m === 0 ? '关闭' : `${m}分钟`}
                  </button>
                ))}
              </div>
            </div>

            <div className="setting-row">
              <div style={{ fontWeight: 700 }}>拼图淡底图提示</div>
              <button
                type="button"
                className={`chip-btn ${settings.showGhostUnderlay ? 'selected' : ''}`}
                onClick={() => updateSettings({ showGhostUnderlay: !settings.showGhostUnderlay })}
              >
                {settings.showGhostUnderlay ? '已开启' : '已关闭'}
              </button>
            </div>

            <div className="setting-row">
              <div style={{ fontWeight: 700 }}>字母火车淡字轮廓</div>
              <button
                type="button"
                className={`chip-btn ${settings.showTrainHints ? 'selected' : ''}`}
                onClick={() => updateSettings({ showTrainHints: !settings.showTrainHints })}
              >
                {settings.showTrainHints ? '显示字母提示' : '纯听音盲拼'}
              </button>
            </div>

            <div className="setting-row">
              <div style={{ fontWeight: 700 }}>英文语音配音</div>
              <button
                type="button"
                className={`chip-btn ${settings.voiceEnabled ? 'selected' : ''}`}
                onClick={() => updateSettings({ voiceEnabled: !settings.voiceEnabled })}
              >
                {settings.voiceEnabled ? '开启' : '静音'}
              </button>
            </div>

            <div className="setting-row">
              <div style={{ fontWeight: 700 }}>互动音效</div>
              <button
                type="button"
                className={`chip-btn ${settings.sfxEnabled ? 'selected' : ''}`}
                onClick={() => updateSettings({ sfxEnabled: !settings.sfxEnabled })}
              >
                {settings.sfxEnabled ? '开启' : '静音'}
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div style={{ fontWeight: 700 }}>贴纸单词本全部解锁</div>
                <div style={{ fontSize: 13, color: '#5b6d87' }}>开启后可自由点读全部 20 个贴纸单词</div>
              </div>
              <button
                type="button"
                className={`chip-btn ${settings.unlockAllStickers ? 'selected' : ''}`}
                onClick={() => updateSettings({ unlockAllStickers: !settings.unlockAllStickers })}
              >
                {settings.unlockAllStickers ? '全部开放' : '通关解锁'}
              </button>
            </div>

            <div className="setting-row" style={{ borderBottom: 'none' }}>
              <div style={{ fontSize: 13, color: '#5b6d87' }}>
                已收集 {starsEarned} 颗星星 · {unlockedStickers.length} 张贴纸
              </div>
              {!confirmReset ? (
                <button
                  type="button"
                  className="chip-btn"
                  style={{ color: '#dc2626', background: '#fee2e2' }}
                  onClick={() => setConfirmReset(true)}
                >
                  重置进度
                </button>
              ) : (
                <div className="setting-chips">
                  <button
                    type="button"
                    className="chip-btn"
                    style={{ color: '#ffffff', background: '#dc2626' }}
                    onClick={() => {
                      resetProgress();
                      setConfirmReset(false);
                    }}
                  >
                    确认清空
                  </button>
                  <button type="button" className="chip-btn" onClick={() => setConfirmReset(false)}>
                    取消
                  </button>
                </div>
              )}
            </div>

            {/* Passive version & silent Web OTA status footer (no manual check button on iOS) */}
            <div
              style={{
                marginTop: 10,
                paddingTop: 10,
                borderTop: '1px solid rgba(36, 52, 77, 0.08)',
                fontSize: 13,
                color: '#5b6d87',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>小诺拼拼宝 v{otaInfo.activeVersion}</span>
              {otaInfo.statusLine && <span>{otaInfo.statusLine}</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
