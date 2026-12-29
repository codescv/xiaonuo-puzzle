import Foundation

public enum XiaonuoPuzzleOtaConfig {
  public static let appId = "dev.xiaonuopuzzle.app"
  public static let nativeBridgeVersion = 1
  public static let manifestUrl =
    "https://github.com/codescv/xiaonuo-puzzle/releases/download/ota-latest/ota-manifest.json"
  public static let publicKeySpkiBase64 =
    "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEAKaKwL33zGXFpWA/r+8B8ZhLbjrRUcYJeRe/E/oObPKOzNS1lCdieThVunEitN3hvhrO0Q+0qE0FTWz24bn0Ug=="
  public static let allowedBundleHosts: [String] = VibeOtaHostHelpers.defaultGitHubReleaseHosts

  public static func defaultOtaRoot(dataRoot: URL? = nil) -> URL {
    VibeOtaHostHelpers.defaultOtaRoot(dataRoot: dataRoot)
  }

  @MainActor
  public static func makeManager(
    bundledVersion: String? = nil,
    otaRoot: URL? = nil,
    http: VibeOtaHttpClient = URLSessionVibeOtaHttpClient()
  ) -> VibeOtaManager {
    let resolvedBundled =
      bundledVersion
      ?? VibeOtaHostHelpers.resolveBundledWebVersion(
        fallback: (AppPlugin.info()["version"] as? String) ?? AppPlugin.fallbackVersion)
    let cfg = VibeOtaConfig(
      appId: appId,
      bundledWebVersion: resolvedBundled,
      nativeBridgeVersion: nativeBridgeVersion,
      manifestUrl: manifestUrl,
      publicKeySpkiBase64: publicKeySpkiBase64,
      allowedBundleHosts: allowedBundleHosts,
      otaRootDir: otaRoot ?? defaultOtaRoot()
    )
    return VibeOtaManager(config: cfg, http: http)
  }
}

@MainActor
public final class XiaonuoPuzzleOtaPlugin: CapacitorPlugin {
  public let manager: VibeOtaManager
  public var onAppReady: (() -> Void)?
  public var onDisarmWatchdog: (() -> Void)?
  public var onApplyUpdate: (() -> [String: Any])?

  public init(manager: VibeOtaManager) {
    self.manager = manager
    super.init(pluginId: "XiaonuoOta")
    manager.setStatusListener(on: .main) { [weak self] status in
      MainActor.assumeIsolated {
        guard let self, self.hasListeners(VibeOtaHostHelpers.statusChangeEvent) else { return }
        self.notifyListeners(
          VibeOtaHostHelpers.statusChangeEvent,
          data: VibeOtaHostHelpers.statusPayload(status, includeManifestUrl: true))
      }
    }
  }

  public override var promiseMethods: [String] {
    VibeOtaHostHelpers.pluginPromiseMethods
  }

  public override func handle(_ call: CapacitorPluginCall) {
    switch call.methodName {
    case "notifyAppReady":
      let status = manager.notifyAppReady()
      onDisarmWatchdog?()
      onAppReady?()
      call.resolve(VibeOtaHostHelpers.statusPayload(status, confirmed: true))
    case "sync":
      let mgr = manager
      Task {
        let res = await mgr.sync()
        call.resolve(VibeOtaHostHelpers.syncPayload(res))
      }
    case "getStatus":
      call.resolve(
        VibeOtaHostHelpers.statusPayload(manager.getStatus(), includeManifestUrl: true))
    case "applyUpdate":
      if let payload = onApplyUpdate?() {
        call.resolve(payload)
      } else {
        call.resolve(["applied": false, "activeVersion": manager.getStatus().activeVersion])
      }
    case "resetToBundled":
      manager.resetToBundled()
      onDisarmWatchdog?()
      call.resolve(["ok": true])
    default:
      call.unimplemented()
    }
  }
}
