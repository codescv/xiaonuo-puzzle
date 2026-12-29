import AVFoundation
import Foundation
import UIKit
import WebKit

@MainActor
public final class XiaonuoPuzzleWebViewController: UIViewController, UIScrollViewDelegate {
  public static let skyBackgroundColor = UIColor(
    red: 0xE8 / 255.0, green: 0xF4 / 255.0, blue: 0xFD / 255.0, alpha: 1.0)

  public let bridge: CapacitorBridge
  public let schemeHandler: CapacitorSchemeHandler
  public let bundledAssets: CapacitorWebAssetResolver
  public let otaManager: VibeOtaManager
  public let otaLaunch: VibeOtaLaunchDecision
  public let otaWatchdog: VibeOtaWatchdog
  public let ota: XiaonuoPuzzleOtaPlugin
  public let haptics: HapticsPlugin
  public let app: AppPlugin
  public let preferences: PreferencesPlugin
  public private(set) var webView: WKWebView!

  private var observers: [NSObjectProtocol] = []
  private var lastInsets: UIEdgeInsets?

  public init(
    bundles: [Bundle]? = nil,
    dataRoot: URL? = nil,
    defaults: UserDefaults = .standard,
    triggersHaptics: Bool = true,
    otaManager: VibeOtaManager? = nil
  ) {
    var searchBundles = bundles ?? [Bundle.main, Bundle(for: CapacitorBridge.self)]
    if searchBundles.isEmpty { searchBundles = [Bundle.main] }
    let bundled = CapacitorWebAssetResolver(bundles: searchBundles)

    let resolvedOtaManager =
      otaManager
      ?? XiaonuoPuzzleOtaConfig.makeManager(
        otaRoot: XiaonuoPuzzleOtaConfig.defaultOtaRoot(dataRoot: dataRoot))
    let launchDecision = resolvedOtaManager.prepareLaunch()
    let schemeAssets: CapacitorWebAssetResolver =
      launchDecision.otaDirectory.map {
        CapacitorWebAssetResolver(roots: [$0], flatFallbackBundles: [])
      } ?? bundled

    self.bundledAssets = bundled
    self.otaManager = resolvedOtaManager
    self.otaLaunch = launchDecision
    self.otaWatchdog = VibeOtaWatchdog(
      needsConfirmation: launchDecision.needsConfirmation,
      timeoutSeconds: resolvedOtaManager.config.watchdogTimeoutSeconds)
    self.bridge = CapacitorBridge(assets: bundled)
    self.schemeHandler = CapacitorSchemeHandler(assets: schemeAssets)
    self.ota = XiaonuoPuzzleOtaPlugin(manager: resolvedOtaManager)
    self.haptics = HapticsPlugin(triggersSystemFeedback: triggersHaptics)
    self.app = AppPlugin()
    self.preferences = PreferencesPlugin(defaults: defaults)

    super.init(nibName: nil, bundle: nil)
    overrideUserInterfaceStyle = .light

    self.ota.onDisarmWatchdog = { [weak self] in
      self?.otaWatchdog.disarm()
    }
    self.ota.onApplyUpdate = { [weak self] in
      self?.applyPendingOtaUpdate() ?? ["applied": false]
    }
    self.otaWatchdog.bindRollback(manager: resolvedOtaManager) { [weak self] rb in
      self?.applyOtaRollback(rb)
    }

    bridge.register(ota)
    bridge.register(haptics)
    bridge.register(app)
    bridge.register(preferences)
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) {
    fatalError("init(coder:) is not supported")
  }

  isolated deinit {
    otaWatchdog.disarm()
    observers.forEach { NotificationCenter.default.removeObserver($0) }
    app.invalidate()
  }

  private func configureAudioSession() {
    let session = AVAudioSession.sharedInstance()
    try? session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
    try? session.setActive(true)
  }

  private func applyOtaRollback(_ rb: VibeOtaRollbackResult) {
    bridge.clearAllPluginListeners()
    schemeHandler.assets =
      rb.targetDirectory.map {
        CapacitorWebAssetResolver(roots: [$0], flatFallbackBundles: [])
      } ?? bundledAssets
    if let url = URL(string: CapacitorServer.serverURL + "/") {
      webView?.load(VibeOtaHostHelpers.makeNoCacheReloadRequest(url: url))
    }
  }

  /// Promotes a downloaded pending OTA bundle and reloads the WKWebView live inside the app.
  public func applyPendingOtaUpdate() -> [String: Any] {
    let before = otaManager.getStatus()
    guard let pending = before.pendingVersion, !before.isSyncing else {
      return ["applied": false, "activeVersion": before.activeVersion]
    }
    // Current UI is mounted and interactive, so confirm any prior unconfirmed state first.
    _ = otaManager.notifyAppReady()
    let decision = otaManager.prepareLaunch()
    guard let dir = decision.otaDirectory, decision.activeVersion == pending else {
      // Keep schemeHandler synchronized if prepareLaunch fell back to bundled assets.
      if decision.otaDirectory == nil {
        schemeHandler.assets = bundledAssets
      }
      return ["applied": false, "activeVersion": decision.activeVersion]
    }
    bridge.clearAllPluginListeners()
    schemeHandler.assets = CapacitorWebAssetResolver(roots: [dir], flatFallbackBundles: [])
    if decision.needsConfirmation {
      otaWatchdog.rearm(timeoutSeconds: otaManager.config.watchdogTimeoutSeconds)
    } else {
      otaWatchdog.disarm()
    }
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) { [weak self] in
      MainActor.assumeIsolated {
        guard let self, let url = URL(string: CapacitorServer.serverURL + "/") else { return }
        self.webView?.load(VibeOtaHostHelpers.makeNoCacheReloadRequest(url: url))
      }
    }
    return ["applied": true, "activeVersion": decision.activeVersion]
  }

  public override func loadView() {
    let config = bridge.makeConfiguration(schemeHandler: schemeHandler)
    let initialBounds = CGRect(x: 0, y: 0, width: 1024, height: 768)
    let webView = XiaonuoPuzzleWebView(frame: initialBounds, configuration: config)
    webView.overrideUserInterfaceStyle = .light
    webView.isOpaque = false
    webView.backgroundColor = Self.skyBackgroundColor
    webView.scrollView.backgroundColor = Self.skyBackgroundColor
    webView.scrollView.contentInsetAdjustmentBehavior = .never
    webView.scrollView.bounces = false
    webView.scrollView.alwaysBounceVertical = false
    webView.scrollView.alwaysBounceHorizontal = false
    webView.scrollView.bouncesZoom = false
    webView.scrollView.minimumZoomScale = 1.0
    webView.scrollView.maximumZoomScale = 1.0
    webView.scrollView.showsVerticalScrollIndicator = false
    webView.scrollView.showsHorizontalScrollIndicator = false
    webView.scrollView.pinchGestureRecognizer?.isEnabled = false
    webView.scrollView.delegate = self
    webView.allowsBackForwardNavigationGestures = false
    webView.allowsLinkPreview = false
    #if DEBUG
      if #available(iOS 16.4, *) {
        webView.isInspectable = true
      }
    #endif
    webView.uiDelegate = bridge
    webView.navigationDelegate = bridge
    bridge.webView = webView
    bridge.viewController = self
    self.webView = webView

    let container = UIView(frame: initialBounds)
    container.overrideUserInterfaceStyle = .light
    container.backgroundColor = Self.skyBackgroundColor
    webView.frame = container.bounds
    webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    container.addSubview(webView)
    view = container
  }

  public override func viewDidLoad() {
    super.viewDidLoad()
    configureAudioSession()

    let center = NotificationCenter.default
    observers.append(
      center.addObserver(
        forName: UIApplication.willResignActiveNotification, object: nil, queue: .main
      ) { [weak self] _ in
        MainActor.assumeIsolated { self?.otaWatchdog.pause() }
      })
    observers.append(
      center.addObserver(
        forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main
      ) { [weak self] _ in
        MainActor.assumeIsolated { self?.otaWatchdog.pause() }
      })
    observers.append(
      center.addObserver(
        forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main
      ) { [weak self] _ in
        MainActor.assumeIsolated {
          self?.configureAudioSession()
          self?.syncSafeArea(force: true)
          self?.otaWatchdog.armIfNeeded()
        }
      })

    otaWatchdog.armIfNeeded()
    webView.load(URLRequest(url: URL(string: CapacitorServer.serverURL + "/")!))
  }

  public func viewForZooming(in scrollView: UIScrollView) -> UIView? { nil }

  public func scrollViewDidZoom(_ scrollView: UIScrollView) {
    if scrollView.zoomScale != 1.0 {
      scrollView.setZoomScale(1.0, animated: false)
    }
  }

  public override func viewSafeAreaInsetsDidChange() {
    super.viewSafeAreaInsetsDidChange()
    syncSafeArea()
  }

  public override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    syncSafeArea()
  }

  public override func viewWillTransition(
    to size: CGSize, with coordinator: any UIViewControllerTransitionCoordinator
  ) {
    super.viewWillTransition(to: size, with: coordinator)
    coordinator.animate(alongsideTransition: nil) { [weak self] _ in
      self?.syncSafeArea(force: true)
    }
  }

  public var hardwareSafeAreaInsets: UIEdgeInsets {
    guard let webView else { return .zero }
    let raw = webView.window?.safeAreaInsets ?? view.safeAreaInsets
    let c = CapacitorBridgeScript.clampedSafeArea(
      top: Double(raw.top), right: Double(raw.right),
      bottom: Double(raw.bottom), left: Double(raw.left))
    return UIEdgeInsets(
      top: CGFloat(c.top), left: CGFloat(c.left),
      bottom: CGFloat(c.bottom), right: CGFloat(c.right))
  }

  public func syncSafeArea(force: Bool = false) {
    guard isViewLoaded, let webView else { return }
    let insets = hardwareSafeAreaInsets
    if !force, insets == lastInsets, !webView.isLoading { return }
    lastInsets = insets
    webView.evaluateJavaScript(
      CapacitorBridgeScript.safeAreaJS(
        top: Double(insets.top), right: Double(insets.right),
        bottom: Double(insets.bottom), left: Double(insets.left)),
      completionHandler: nil)
  }

  public override var preferredStatusBarStyle: UIStatusBarStyle { .darkContent }
}
