import { Capacitor, registerPlugin } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

interface XiaonuoOtaPlugin {
  getStatus(): Promise<{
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
  }>;
  notifyAppReady?(): Promise<unknown>;
  sync?(): Promise<unknown>;
}

const XiaonuoOta = registerPlugin<XiaonuoOtaPlugin>('XiaonuoOta');

export interface OtaStatusInfo {
  platform: 'ios' | 'android' | 'web';
  activeVersion: string;
  statusLine: string | null;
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

export async function readPassiveOtaStatus(fallbackVersion: string): Promise<OtaStatusInfo> {
  const plat = Capacitor.getPlatform();
  const platform: OtaStatusInfo['platform'] =
    plat === 'ios' ? 'ios' : plat === 'android' ? 'android' : 'web';
  if (!Capacitor.isNativePlatform()) {
    return { platform, activeVersion: fallbackVersion, statusLine: null };
  }
  try {
    const res = await XiaonuoOta.getStatus();
    const activeVersion = res.activeVersion || res.bundledVersion || fallbackVersion;
    const pending = res.pendingVersion || res.stagedVersion;
    const phase = res.syncPhase || res.state;
    if (pending && phase !== 'downloading' && phase !== 'checking') {
      return {
        platform,
        activeVersion,
        statusLine: `v${pending} 已就绪，下次启动生效`,
      };
    }
    if (phase === 'downloading' || phase === 'installing') {
      const targetVer = res.syncTargetVersion || pending || '';
      const pct =
        typeof res.syncTotalBytes === 'number' && res.syncTotalBytes > 0
          ? Math.round(((res.syncDownloadedBytes ?? 0) / res.syncTotalBytes) * 100)
          : Math.round((res.progress ?? 0) * 100);
      return {
        platform,
        activeVersion,
        statusLine: targetVer ? `正在更新 v${targetVer}… ${pct}%` : `正在更新… ${pct}%`,
      };
    }
    if (phase === 'checking') {
      return {
        platform,
        activeVersion,
        statusLine: '正在检查更新…',
      };
    }
    return { platform, activeVersion, statusLine: null };
  } catch {
    return { platform, activeVersion: fallbackVersion, statusLine: null };
  }
}
