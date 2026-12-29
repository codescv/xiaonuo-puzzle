import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

interface XiaonuoOtaStatusPayload {
  state?: string;
  syncPhase?: string;
  activeVersion?: string;
  stagedVersion?: string;
  pendingVersion?: string;
  syncTargetVersion?: string;
  syncDownloadedBytes?: number;
  syncTotalBytes?: number;
  progress?: number;
  bundledVersion?: string;
  isSyncing?: boolean;
}

interface XiaonuoOtaSyncPayload {
  status?: string;
  bundledVersion?: string;
  activeVersion?: string;
  pendingVersion?: string;
  latestVersion?: string;
  minNativeBridgeVersion?: number;
  nativeBridgeVersion?: number;
  error?: string;
}

interface XiaonuoOtaPlugin {
  getStatus(): Promise<XiaonuoOtaStatusPayload>;
  notifyAppReady?(): Promise<unknown>;
  sync?(): Promise<XiaonuoOtaSyncPayload>;
  applyUpdate?(): Promise<{ applied?: boolean; activeVersion?: string }>;
  addListener?(
    eventName: 'statusChange',
    listenerFunc: (data: XiaonuoOtaStatusPayload) => void,
  ): Promise<PluginListenerHandle>;
}

const XiaonuoOta = registerPlugin<XiaonuoOtaPlugin>('XiaonuoOta');

export interface OtaStatusInfo {
  platform: 'ios' | 'android' | 'web';
  activeVersion: string;
  bundledVersion: string;
  pendingVersion: string | null;
  isSyncing: boolean;
  syncPhase: string;
  progressPct: number | null;
  statusLine: string | null;
}

export interface ManualUpdateResult {
  outcome: 'up_to_date' | 'staged' | 'already_staged' | 'incompatible_bridge' | 'in_progress' | 'web_only' | 'error';
  latestVersion?: string;
  pendingVersion?: string;
  message: string;
}

export async function triggerLightHaptic(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // ignore on unsupported devices
  }
}

export async function triggerSnapHaptic(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Medium });
  } catch {
    // ignore
  }
}

export async function triggerSuccessHaptic(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Haptics.notification({ type: NotificationType.Success });
  } catch {
    // ignore
  }
}

export async function confirmOtaBootIfNative(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await XiaonuoOta.notifyAppReady?.();
    void XiaonuoOta.sync?.().catch(() => {});
  } catch {
    // plugin absent on pure web or initial bundle
  }
}

function parseStatusPayload(
  res: XiaonuoOtaStatusPayload,
  platform: OtaStatusInfo['platform'],
  fallbackVersion: string,
): OtaStatusInfo {
  const bundledVersion = res.bundledVersion || fallbackVersion;
  const activeVersion = res.activeVersion || bundledVersion;
  const pendingVersion = res.pendingVersion || res.stagedVersion || null;
  const syncPhase = res.syncPhase || res.state || 'idle';
  const isSyncing = Boolean(res.isSyncing) || syncPhase === 'checking' || syncPhase === 'downloading' || syncPhase === 'installing';

  if (syncPhase === 'downloading' || syncPhase === 'installing') {
    const targetVer = res.syncTargetVersion || pendingVersion || '';
    const pct =
      typeof res.syncTotalBytes === 'number' && res.syncTotalBytes > 0
        ? Math.min(100, Math.round(((res.syncDownloadedBytes ?? 0) / res.syncTotalBytes) * 100))
        : Math.min(100, Math.round((res.progress ?? 0) * 100));
    return {
      platform,
      activeVersion,
      bundledVersion,
      pendingVersion,
      isSyncing: true,
      syncPhase,
      progressPct: pct,
      statusLine: targetVer ? `正在下载新版本 v${targetVer}… ${pct}%` : `正在下载更新… ${pct}%`,
    };
  }
  if (syncPhase === 'checking') {
    return {
      platform,
      activeVersion,
      bundledVersion,
      pendingVersion,
      isSyncing: true,
      syncPhase,
      progressPct: null,
      statusLine: '正在检查最新版本…',
    };
  }
  if (pendingVersion) {
    return {
      platform,
      activeVersion,
      bundledVersion,
      pendingVersion,
      isSyncing: false,
      syncPhase,
      progressPct: 100,
      statusLine: `新版本 v${pendingVersion} 已下载就绪`,
    };
  }
  return {
    platform,
    activeVersion,
    bundledVersion,
    pendingVersion: null,
    isSyncing: false,
    syncPhase,
    progressPct: null,
    statusLine: null,
  };
}

export async function readPassiveOtaStatus(fallbackVersion: string): Promise<OtaStatusInfo> {
  const plat = Capacitor.getPlatform();
  const platform: OtaStatusInfo['platform'] =
    plat === 'ios' ? 'ios' : plat === 'android' ? 'android' : 'web';
  if (!Capacitor.isNativePlatform()) {
    return {
      platform,
      activeVersion: fallbackVersion,
      bundledVersion: fallbackVersion,
      pendingVersion: null,
      isSyncing: false,
      syncPhase: 'idle',
      progressPct: null,
      statusLine: null,
    };
  }
  try {
    const res = await XiaonuoOta.getStatus();
    return parseStatusPayload(res, platform, fallbackVersion);
  } catch {
    return {
      platform,
      activeVersion: fallbackVersion,
      bundledVersion: fallbackVersion,
      pendingVersion: null,
      isSyncing: false,
      syncPhase: 'idle',
      progressPct: null,
      statusLine: null,
    };
  }
}

export async function subscribeOtaStatus(
  fallbackVersion: string,
  onChange: (info: OtaStatusInfo) => void,
): Promise<(() => void) | null> {
  if (!Capacitor.isNativePlatform() || !XiaonuoOta.addListener) return null;
  const plat = Capacitor.getPlatform();
  const platform: OtaStatusInfo['platform'] = plat === 'ios' ? 'ios' : 'android';
  try {
    const handle = await XiaonuoOta.addListener('statusChange', (data) => {
      onChange(parseStatusPayload(data, platform, fallbackVersion));
    });
    return () => {
      void handle.remove();
    };
  } catch {
    return null;
  }
}

export async function triggerManualOtaSync(fallbackVersion: string): Promise<ManualUpdateResult> {
  if (!Capacitor.isNativePlatform()) {
    return {
      outcome: 'web_only',
      latestVersion: fallbackVersion,
      message: `当前已是网页版 v${fallbackVersion}`,
    };
  }
  try {
    if (!XiaonuoOta.sync) {
      return { outcome: 'error', message: '当前壳版本暂不支持自动热更，请重新安装最新版本' };
    }
    const res = await XiaonuoOta.sync();
    const st = res?.status ?? 'error';
    if (st === 'staged' || st === 'already_staged') {
      const ver = res.pendingVersion || res.latestVersion || '';
      return {
        outcome: st,
        latestVersion: res.latestVersion,
        pendingVersion: ver,
        message: ver ? `新版本 v${ver} 已就绪，点击下方按钮立即生效！` : '新版本已就绪，点击下方按钮立即生效！',
      };
    }
    if (st === 'up_to_date') {
      return {
        outcome: 'up_to_date',
        latestVersion: res.latestVersion || res.activeVersion || fallbackVersion,
        message: `已是最新版本 v${res.activeVersion || fallbackVersion}`,
      };
    }
    if (st === 'incompatible_bridge') {
      return {
        outcome: 'incompatible_bridge',
        latestVersion: res.latestVersion,
        message: '发现重大原生更新，请通过 Dogfoody 或新版安装包升级',
      };
    }
    if (st === 'in_progress') {
      return { outcome: 'in_progress', message: '正在后台检查/下载更新中…' };
    }
    return {
      outcome: 'error',
      message: res?.error ? `检查失败：${res.error}` : '网络暂时不可用，请联网后重试',
    };
  } catch (err) {
    return {
      outcome: 'error',
      message: err instanceof Error ? `检查失败：${err.message}` : '网络暂时不可用，请联网后重试',
    };
  }
}

export async function applyPendingOtaUpdate(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    if (XiaonuoOta.applyUpdate) {
      const res = await XiaonuoOta.applyUpdate();
      return Boolean(res?.applied);
    }
    return false;
  } catch {
    return false;
  }
}
