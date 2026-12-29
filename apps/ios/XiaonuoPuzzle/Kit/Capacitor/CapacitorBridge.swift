import Foundation
import UIKit
import WebKit

final class UncheckedBox<T>: @unchecked Sendable {
  let value: T
  init(_ value: T) { self.value = value }
}

func onMain(_ body: @escaping @MainActor () -> Void) {
  if Thread.isMainThread {
    MainActor.assumeIsolated(body)
  } else {
    DispatchQueue.main.async {
      MainActor.assumeIsolated(body)
    }
  }
}

public final class CapacitorPluginCall: @unchecked Sendable {
  public let callbackId: String
  public let pluginId: String
  public let methodName: String
  public let options: [String: Any]
  weak var bridge: CapacitorBridge?
  private let lock = NSLock()
  private var completed = false

  init(message: CapacitorCallMessage, bridge: CapacitorBridge?) {
    self.callbackId = message.callbackId
    self.pluginId = message.pluginId
    self.methodName = message.methodName
    self.options = message.options
    self.bridge = bridge
  }

  public func string(_ key: String) -> String? { XiaonuoJSON.string(options[key]) }
  public func bool(_ key: String) -> Bool? { XiaonuoJSON.bool(options[key]) }
  public func double(_ key: String) -> Double? { XiaonuoJSON.double(options[key]) }
  public func int(_ key: String) -> Int? { XiaonuoJSON.int(options[key]) }

  private func markCompleted() -> Bool {
    lock.lock()
    defer { lock.unlock() }
    if completed { return false }
    completed = true
    return true
  }

  public func resolve(_ data: [String: Any] = [:]) {
    guard markCompleted() else { return }
    let box = UncheckedBox(data)
    onMain { [self] in
      bridge?.sendResult(
        callbackId: callbackId, pluginId: pluginId, methodName: methodName, success: true,
        payload: box.value, save: false)
    }
  }

  public func reject(_ message: String, code: String? = nil) {
    guard markCompleted() else { return }
    var error: [String: Any] = ["message": message]
    if let code { error["code"] = code }
    let box = UncheckedBox(error)
    onMain { [self] in
      bridge?.sendResult(
        callbackId: callbackId, pluginId: pluginId, methodName: methodName, success: false,
        payload: box.value, save: false)
    }
  }

  public func unimplemented() {
    reject("\"\(pluginId).\(methodName)()\" is not implemented on ios", code: "UNIMPLEMENTED")
  }
}

@MainActor
open class CapacitorPlugin: NSObject {
  public let pluginId: String
  public weak var bridge: CapacitorBridge?
  public private(set) var listeners: [String: [String]] = [:]

  public init(pluginId: String) {
    self.pluginId = pluginId
    super.init()
  }

  open var promiseMethods: [String] { [] }

  public var header: CapacitorPluginHeader {
    CapacitorPluginHeader(name: pluginId, promiseMethods: promiseMethods)
  }

  open func load() {}

  final func dispatch(_ call: CapacitorPluginCall) {
    switch call.methodName {
    case "addListener":
      guard let event = call.string("eventName"), call.callbackId != "-1" else { return }
      listeners[event, default: []].append(call.callbackId)
    case "removeListener":
      let target = call.string("callbackId")
      if let event = call.string("eventName") {
        listeners[event]?.removeAll { $0 == target }
      } else {
        for key in listeners.keys { listeners[key]?.removeAll { $0 == target } }
      }
    case "removeAllListeners":
      listeners.removeAll()
      call.resolve()
    case "checkPermissions", "requestPermissions":
      call.resolve([:])
    default:
      handle(call)
    }
  }

  public func clearListeners() { listeners.removeAll() }

  open func handle(_ call: CapacitorPluginCall) { call.unimplemented() }

  public func hasListeners(_ eventName: String) -> Bool {
    !(listeners[eventName] ?? []).isEmpty
  }

  nonisolated public func notifyListeners(_ eventName: String, data: [String: Any]) {
    let box = UncheckedBox(data)
    onMain { [weak self] in
      guard let self, let bridge = self.bridge else { return }
      for callbackId in self.listeners[eventName] ?? [] {
        bridge.sendResult(
          callbackId: callbackId, pluginId: self.pluginId, methodName: "addListener", success: true,
          payload: box.value, save: true)
      }
    }
  }
}

@MainActor
final class ConsolePlugin: CapacitorPlugin {
  init() { super.init(pluginId: "Console") }
  override var promiseMethods: [String] { ["log"] }
  override func handle(_ call: CapacitorPluginCall) {
    if call.callbackId != "-1" { call.resolve() }
  }
}

@MainActor
public final class CapacitorBridge: NSObject {
  public private(set) var plugins: [String: CapacitorPlugin] = [:]
  private var order: [String] = []
  public weak var webView: WKWebView?
  public weak var viewController: UIViewController?
  public let assets: CapacitorWebAssetResolver
  public var evaluateJavaScript: ((String) -> Void)?
  public fileprivate(set) var lastJSError: String?

  public init(assets: CapacitorWebAssetResolver) {
    self.assets = assets
    super.init()
    register(ConsolePlugin())
  }

  public func register(_ plugin: CapacitorPlugin) {
    if plugins[plugin.pluginId] == nil { order.append(plugin.pluginId) }
    plugins[plugin.pluginId] = plugin
    plugin.bridge = self
    plugin.load()
  }

  public var pluginHeaders: [CapacitorPluginHeader] {
    order.filter { $0 != "Console" }.compactMap { plugins[$0]?.header }
  }

  public func nativeBridgeSource() -> String {
    guard let url = assets.nativeBridgeURL(), let js = try? String(contentsOf: url, encoding: .utf8)
    else {
      return "console.error('[xp] native-bridge.js missing');"
    }
    return js
  }

  public func userScriptSource() -> String {
    CapacitorBridgeScript.userScript(nativeBridgeJS: nativeBridgeSource(), headers: pluginHeaders)
  }

  public func makeConfiguration(schemeHandler: CapacitorSchemeHandler) -> WKWebViewConfiguration {
    let config = WKWebViewConfiguration()
    config.allowsInlineMediaPlayback = true
    config.mediaTypesRequiringUserActionForPlayback = []
    config.allowsAirPlayForMediaPlayback = false
    config.allowsPictureInPictureMediaPlayback = false
    config.suppressesIncrementalRendering = false
    config.websiteDataStore = .default()
    config.preferences.javaScriptCanOpenWindowsAutomatically = false
    config.defaultWebpagePreferences.allowsContentJavaScript = true
    if #available(iOS 18.0, *) {
      config.writingToolsBehavior = .none
    }
    config.setURLSchemeHandler(schemeHandler, forURLScheme: CapacitorServer.scheme)
    let controller = WKUserContentController()
    controller.add(WeakScriptMessageHandler(self), name: "bridge")
    controller.addUserScript(
      WKUserScript(
        source: userScriptSource(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
    config.userContentController = controller
    return config
  }

  public func dispatch(_ message: CapacitorCallMessage) {
    let call = CapacitorPluginCall(message: message, bridge: self)
    guard let plugin = plugins[message.pluginId] else {
      if message.callbackId != "-1" {
        call.reject("\"\(message.pluginId)\" plugin is not implemented on ios", code: "UNIMPLEMENTED")
      }
      return
    }
    plugin.dispatch(call)
  }

  public func clearAllPluginListeners() {
    for plugin in plugins.values { plugin.clearListeners() }
  }

  func sendResult(
    callbackId: String, pluginId: String, methodName: String, success: Bool, payload: [String: Any],
    save: Bool
  ) {
    guard callbackId != "-1" else { return }
    var result: [String: Any] = [
      "callbackId": callbackId,
      "pluginId": pluginId,
      "methodName": methodName,
      "success": success,
      "save": save,
    ]
    result[success ? "data" : "error"] = payload
    evaluate(CapacitorBridgeScript.fromNativeJS(result))
  }

  public func evaluate(_ js: String) {
    if let evaluateJavaScript {
      evaluateJavaScript(js)
    } else {
      webView?.evaluateJavaScript(js, completionHandler: nil)
    }
  }
}

final class WeakScriptMessageHandler: NSObject, WKScriptMessageHandler {
  weak var bridge: CapacitorBridge?
  init(_ bridge: CapacitorBridge) { self.bridge = bridge }

  func userContentController(
    _ userContentController: WKUserContentController, didReceive message: WKScriptMessage
  ) {
    let isMain = message.frameInfo.isMainFrame
    let originProto = message.frameInfo.securityOrigin.protocol.lowercased()
    let originHost = message.frameInfo.securityOrigin.host.lowercased()
    guard isMain, originProto == CapacitorServer.scheme, originHost == CapacitorServer.host else {
      return
    }
    let body = UncheckedBox(message.body)
    MainActor.assumeIsolated {
      guard let bridge else { return }
      if let call = CapacitorCallMessage(body: body.value) {
        bridge.dispatch(call)
      } else if let dict = body.value as? [String: Any], (dict["type"] as? String) == "js.error" {
        bridge.lastJSError = String(describing: dict["error"] ?? "")
      }
    }
  }
}

extension CapacitorBridge: WKUIDelegate {
  public func webView(
    _ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String,
    defaultText: String?,
    initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (String?) -> Void
  ) {
    if let answer = CapacitorBridgeScript.promptResponse(for: prompt) {
      completionHandler(answer)
      return
    }
    completionHandler(defaultText)
  }
}

extension CapacitorBridge: WKNavigationDelegate {
  public func webView(
    _ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
    decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void
  ) {
    guard let url = navigationAction.request.url else {
      decisionHandler(.cancel)
      return
    }
    let scheme = url.scheme?.lowercased() ?? ""
    let host = url.host?.lowercased() ?? ""
    if scheme == CapacitorServer.scheme && host == CapacitorServer.host {
      decisionHandler(.allow)
      return
    }
    if url.absoluteString.lowercased() == "about:blank" {
      decisionHandler(.allow)
      return
    }
    decisionHandler(.cancel)
  }

  public func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    clearAllPluginListeners()
    webView.reload()
  }

  public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    (viewController as? XiaonuoPuzzleWebViewController)?.syncSafeArea(force: true)
  }
}
