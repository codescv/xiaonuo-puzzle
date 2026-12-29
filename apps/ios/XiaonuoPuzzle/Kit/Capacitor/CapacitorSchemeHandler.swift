import Foundation
import WebKit

@MainActor
public final class CapacitorSchemeHandler: NSObject, WKURLSchemeHandler {
  public var assets: CapacitorWebAssetResolver
  public private(set) var servedRequests: [String] = []
  private var active: Set<ObjectIdentifier> = []
  private let ioQueue = DispatchQueue(
    label: "xiaonuopuzzle.capacitor.scheme.io", qos: .userInitiated, attributes: .concurrent)

  public init(assets: CapacitorWebAssetResolver) {
    self.assets = assets
    super.init()
  }

  public func webView(_ webView: WKWebView, start urlSchemeTask: any WKURLSchemeTask) {
    active.insert(ObjectIdentifier(urlSchemeTask))
    guard let url = urlSchemeTask.request.url else {
      respondError(urlSchemeTask, status: 400, message: "Bad Request")
      return
    }
    switch CapacitorRoute.resolve(url) {
    case .asset(let path):
      serveAsset(urlSchemeTask, url: url, path: path)
    case .invalid(let reason):
      respondError(urlSchemeTask, status: 400, message: reason)
    }
  }

  public func webView(_ webView: WKWebView, stop urlSchemeTask: any WKURLSchemeTask) {
    active.remove(ObjectIdentifier(urlSchemeTask))
  }

  private func isActive(_ task: any WKURLSchemeTask) -> Bool {
    active.contains(ObjectIdentifier(task))
  }

  private func finish(_ task: any WKURLSchemeTask) {
    guard isActive(task) else { return }
    active.remove(ObjectIdentifier(task))
    task.didFinish()
  }

  private func send(
    _ task: any WKURLSchemeTask, url: URL, status: Int, headers: [String: String], body: Data?
  ) {
    guard isActive(task) else { return }
    var fields = headers
    fields["Access-Control-Allow-Origin"] = CapacitorServer.serverURL
    fields["X-Content-Type-Options"] = "nosniff"
    if let body, fields["Content-Length"] == nil {
      fields["Content-Length"] = String(body.count)
    }
    let response = HTTPURLResponse(
      url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: fields)!
    if servedRequests.count >= 256 { servedRequests.removeFirst(servedRequests.count - 255) }
    servedRequests.append("\(status) \(url.absoluteString)")
    task.didReceive(response)
    if let body, !body.isEmpty { task.didReceive(body) }
    finish(task)
  }

  private func respondError(_ task: any WKURLSchemeTask, status: Int, message: String) {
    let url = task.request.url ?? URL(string: CapacitorServer.serverURL)!
    send(
      task, url: url, status: status,
      headers: ["Content-Type": "text/plain; charset=utf-8"],
      body: Data(message.utf8))
  }

  private func serveAsset(_ task: any WKURLSchemeTask, url: URL, path: String) {
    guard let fileURL = assets.resolve(path) else {
      respondError(task, status: 404, message: "Not Found: \(path)")
      return
    }
    let box = UncheckedBox(task)
    ioQueue.async { [weak self] in
      let data = try? Data(contentsOf: fileURL, options: .mappedIfSafe)
      DispatchQueue.main.async {
        MainActor.assumeIsolated {
          guard let self else { return }
          guard let data else {
            self.respondError(box.value, status: 500, message: "Unreadable asset: \(path)")
            return
          }
          self.send(
            box.value, url: url, status: 200,
            headers: [
              "Content-Type": CapacitorMIME.type(forPath: fileURL.path),
              "Cache-Control": "no-cache",
            ], body: data)
        }
      }
    }
  }
}
