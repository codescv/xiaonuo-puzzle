import React, { useEffect, useMemo, useState } from 'react';
import type { JigsawGridSize } from '../data/types';
import {
  applyPendingOtaUpdate,
  readPassiveOtaStatus,
  subscribeOtaStatus,
  triggerManualOtaSync,
  type OtaStatusInfo,
} from '../engine/native';
import { useGameStore } from '../store/gameStore';
import { IconDownload, IconPlus } from './Icons';

const APP_VERSION = '0.3.1';

export const ParentGateModal: React.FC = () => {
  const open = useGameStore((s) => s.parentGateOpen);
  const setOpen = useGameStore((s) => s.setParentGateOpen);
  const setAddWordModalOpen = useGameStore((s) => s.setAddWordModalOpen);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const resetProgress = useGameStore((s) => s.resetProgress);
  const starsEarned = useGameStore((s) => s.starsEarned);
  const unlockedStickers = useGameStore((s) => s.unlockedStickers);
  const customWords = useGameStore((s) => s.customWords);

  const [unlocked, setUnlocked] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [applyingUpdate, setApplyingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [otaInfo, setOtaInfo] = useState<OtaStatusInfo>({
    platform: 'web',
    activeVersion: APP_VERSION,
    bundledVersion: APP_VERSION,
    pendingVersion: null,
    isSyncing: false,
    syncPhase: 'idle',
    progressPct: null,
    statusLine: null,
  });

  const challenge = useMemo(() => {
    const now = Math.abs(Date.now());
    const a = 3 + (now % 4);
    const b = 2 + (Math.floor(now / 7) % 4);
    const sum = a + b;
    const options = [sum, sum + 2, sum - 1].sort((x, y) => x - y);
    return { a, b, sum, options };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setUnlocked(false);
      setConfirmReset(false);
      setUpdateMsg(null);
      setCheckingUpdate(false);
      setApplyingUpdate(false);
      return;
    }
    void readPassiveOtaStatus(APP_VERSION).then(setOtaInfo);
    let unsubscribe: (() => void) | null = null;
    let active = true;
    void subscribeOtaStatus(APP_VERSION, (next) => {
      if (active) setOtaInfo(next);
    }).then((fn) => {
      if (!active) {
        fn?.();
      } else {
        unsubscribe = fn;
      }
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [open]);

  if (!open) return null;

  const handleCheckUpdate = async () => {
    if (checkingUpdate || otaInfo.isSyncing) return;
    setCheckingUpdate(true);
    setUpdateMsg('正在连接检查最新版本…');
    try {
      const res = await triggerManualOtaSync(APP_VERSION);
      setUpdateMsg(res.message);
      const latest = await readPassiveOtaStatus(APP_VERSION);
      setOtaInfo(latest);
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleApplyNow = async () => {
    if (applyingUpdate) return;
    setApplyingUpdate(true);
    setUpdateMsg('正在应用新版本并重新加载…');
    const applied = await applyPendingOtaUpdate();
    if (!applied) {
      setApplyingUpdate(false);
      setUpdateMsg('请完全退出后重新打开 App 以生效');
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      data-testid="parent-gate-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">{unlocked ? '设置' : '家长验证'}</h2>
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
            <div style={{ fontSize: 16, color: '#5c738f', marginBottom: 14 }}>
              轻点正确答案进入设置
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
            {/* Direct In-App Version & Update Card (Duolingo-inspired tactile card!) */}
            <div className="update-card" data-testid="settings-update-card">
              <div className="update-card-top">
                <div>
                  <div className="update-card-title">版本更新 · v{otaInfo.activeVersion}</div>
                  <div className="update-card-sub">
                    {updateMsg || otaInfo.statusLine || '点击即可在 App 内直接检查并更新'}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="check-update-btn"
                  className="toy-btn primary-ice update-check-btn"
                  disabled={checkingUpdate || otaInfo.isSyncing}
                  onClick={() => void handleCheckUpdate()}
                >
                  <IconDownload size={18} />
                  <span>{checkingUpdate || otaInfo.isSyncing ? '检查中…' : '检查更新'}</span>
                </button>
              </div>

              {(otaInfo.isSyncing && otaInfo.progressPct !== null) && (
                <div className="duo-inline-progress" aria-label={`Download progress ${otaInfo.progressPct}%`}>
                  <div className="duo-inline-progress-fill" style={{ width: `${otaInfo.progressPct}%` }} />
                </div>
              )}

              {otaInfo.pendingVersion && !otaInfo.isSyncing && (
                <button
                  type="button"
                  data-testid="apply-update-btn"
                  className="duo-cta-btn green"
                  style={{ marginTop: 10, minHeight: 46, fontSize: 16 }}
                  disabled={applyingUpdate}
                  onClick={() => void handleApplyNow()}
                >
                  {applyingUpdate ? '正在更新重启…' : `立即应用 v${otaInfo.pendingVersion} 并刷新`}
                </button>
              )}
            </div>

            {/* Quick Custom Word Management Entry */}
            <div className="setting-row">
              <div>
                <div style={{ fontWeight: 700 }}>自定义单词本</div>
                <div style={{ fontSize: 13, color: '#5c738f' }}>
                  已添加 {customWords.length} 个单词 · 同步至贴纸本与小火车
                </div>
              </div>
              <button
                type="button"
                data-testid="settings-manage-words-btn"
                className="chip-btn selected"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                onClick={() => {
                  setOpen(false);
                  setAddWordModalOpen(true);
                }}
              >
                <IconPlus size={14} />
                <span>添加/管理</span>
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div style={{ fontWeight: 700 }}>默认拼图难度</div>
                <div style={{ fontSize: 13, color: '#5c738f' }}>适合 4 岁建议从 4 或 6 片起步</div>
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
                <div style={{ fontSize: 13, color: '#5c738f' }}>到时间显示温柔晚安休息页</div>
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
              <div style={{ fontWeight: 700 }}>拼词淡字轮廓</div>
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
                <div style={{ fontSize: 13, color: '#5c738f' }}>开启后可自由点读全部内置贴纸单词</div>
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
              <div style={{ fontSize: 13, color: '#5c738f' }}>
                已收集 {starsEarned} 颗星星 · {unlockedStickers.length + customWords.length} 张贴纸
              </div>
              {!confirmReset ? (
                <button
                  type="button"
                  className="chip-btn danger-chip"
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
          </div>
        )}
      </div>
    </div>
  );
};
