import { Capacitor, registerPlugin } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

interface XiaonuoOtaPlugin {
  getStatus(): Promise<{
    state?: string;
    activeVersion?: string;
    stagedVersion?: string;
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
    if (res.state === 'staged' && res.stagedVersion) {
      return {
        platform,
        activeVersion,
        statusLine: `v${res.stagedVersion} 已就绪，下次启动生效`,
      };
    }
    if (res.state === 'downloading' && res.stagedVersion) {
      const pct = Math.round((res.progress ?? 0) * 100);
      return {
        platform,
        activeVersion,
        statusLine: `正在更新 v${res.stagedVersion}… ${pct}%`,
      };
    }
    if (res.state === 'checking') {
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
