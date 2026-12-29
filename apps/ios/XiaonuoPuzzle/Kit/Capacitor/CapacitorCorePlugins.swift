import Foundation
import UIKit

@MainActor
public final class AppPlugin: CapacitorPlugin {
  public static let appName = "小诺拼拼宝"
  public static let defaultBundleId = "dev.xiaonuopuzzle.app"
  public static let fallbackVersion = "0.3.0"
  public static let fallbackBuild = "3"

  private var observers: [NSObjectProtocol] = []

  public init() { super.init(pluginId: "App") }

  public func invalidate() {
    observers.forEach { NotificationCenter.default.removeObserver($0) }
    observers.removeAll()
  }

  public override var promiseMethods: [String] {
    ["exitApp", "getAppLanguage", "getInfo", "getState", "minimizeApp"]
  }

  public static func info(bundle: Bundle = .main) -> [String: Any] {
    let dict = bundle.infoDictionary ?? [:]
    func value(_ key: String, _ fallback: String) -> String {
      guard let v = dict[key] as? String, !v.isEmpty, !v.hasPrefix("$(") else { return fallback }
      return v
    }
    return [
      "name": value("CFBundleDisplayName", appName),
      "id": bundle.bundleIdentifier ?? defaultBundleId,
      "build": value("CFBundleVersion", fallbackBuild),
      "version": value("CFBundleShortVersionString", fallbackVersion),
    ]
  }

  public override func load() {
    let center = NotificationCenter.default
    observers.append(
      center.addObserver(
        forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main
      ) { [weak self] _ in
        self?.notifyListeners("appStateChange", data: ["isActive": true])
        self?.notifyListeners("resume", data: [:])
      })
    observers.append(
      center.addObserver(
        forName: UIApplication.willResignActiveNotification, object: nil, queue: .main
      ) { [weak self] _ in
        self?.notifyListeners("appStateChange", data: ["isActive": false])
        self?.notifyListeners("pause", data: [:])
      })
  }

  public override func handle(_ call: CapacitorPluginCall) {
    switch call.methodName {
    case "getInfo": call.resolve(AppPlugin.info())
    case "getState": call.resolve(["isActive": UIApplication.shared.applicationState == .active])
    case "getAppLanguage":
      let code = Locale.preferredLanguages.first?.split(separator: "-").first.map(String.init) ?? "zh"
      call.resolve(["value": code])
    case "minimizeApp", "exitApp": call.resolve()
    default: call.unimplemented()
    }
  }
}

@MainActor
public final class HapticsPlugin: CapacitorPlugin {
  private let triggersSystemFeedback: Bool

  public init(triggersSystemFeedback: Bool = true) {
    self.triggersSystemFeedback = triggersSystemFeedback
    super.init(pluginId: "Haptics")
  }

  public override var promiseMethods: [String] {
    ["impact", "notification", "vibrate", "selectionStart", "selectionChanged", "selectionEnd"]
  }

  public override func handle(_ call: CapacitorPluginCall) {
    switch call.methodName {
    case "impact":
      let rawStyle = (call.string("style") ?? "LIGHT").uppercased()
      let style: UIImpactFeedbackGenerator.FeedbackStyle =
        rawStyle == "MEDIUM" ? .medium : (rawStyle == "HEAVY" ? .heavy : .light)
      if triggersSystemFeedback {
        let gen = UIImpactFeedbackGenerator(style: style)
        gen.prepare()
        gen.impactOccurred()
      }
      call.resolve()
    case "notification":
      let rawType = (call.string("type") ?? "SUCCESS").uppercased()
      let feedbackType: UINotificationFeedbackGenerator.FeedbackType =
        rawType == "WARNING" ? .warning : (rawType == "ERROR" ? .error : .success)
      if triggersSystemFeedback {
        let gen = UINotificationFeedbackGenerator()
        gen.prepare()
        gen.notificationOccurred(feedbackType)
      }
      call.resolve()
    case "vibrate", "selectionStart", "selectionChanged", "selectionEnd":
      call.resolve()
    default:
      call.unimplemented()
    }
  }
}

@MainActor
public final class PreferencesPlugin: CapacitorPlugin {
  private var group = "CapacitorStorage"
  private let defaults: UserDefaults

  public init(defaults: UserDefaults = .standard) {
    self.defaults = defaults
    super.init(pluginId: "Preferences")
  }

  public override var promiseMethods: [String] {
    ["configure", "get", "set", "remove", "keys", "clear", "migrate", "removeOld"]
  }

  private var prefix: String { group == "NativeStorage" ? "" : group + "." }

  public override func handle(_ call: CapacitorPluginCall) {
    switch call.methodName {
    case "configure":
      if let g = call.string("group") { group = g }
      call.resolve()
    case "get":
      guard let key = call.string("key") else { return call.reject("Must provide a key") }
      call.resolve(["value": defaults.string(forKey: prefix + key) ?? NSNull()])
    case "set":
      guard let key = call.string("key") else { return call.reject("Must provide a key") }
      defaults.set(call.string("value") ?? "", forKey: prefix + key)
      call.resolve()
    case "remove":
      guard let key = call.string("key") else { return call.reject("Must provide a key") }
      defaults.removeObject(forKey: prefix + key)
      call.resolve()
    case "keys":
      let keys = defaults.dictionaryRepresentation().keys
        .filter { prefix.isEmpty || $0.hasPrefix(prefix) }
        .sorted()
        .map { String($0.dropFirst(prefix.count)) }
      call.resolve(["keys": keys])
    case "clear":
      for key in defaults.dictionaryRepresentation().keys where prefix.isEmpty || key.hasPrefix(prefix) {
        defaults.removeObject(forKey: key)
      }
      call.resolve()
    case "migrate":
      call.resolve(["migrated": [String](), "existing": [String]()])
    case "removeOld":
      call.resolve()
    default:
      call.unimplemented()
    }
  }
}
