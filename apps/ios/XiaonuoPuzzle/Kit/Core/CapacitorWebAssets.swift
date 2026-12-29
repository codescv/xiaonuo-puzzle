import Foundation

public enum CapacitorServer {
  public static let scheme = "capacitor"
  public static let host = "localhost"
  public static let serverURL = "capacitor://localhost"
}

public enum CapacitorMIME {
  private static let table: [String: String] = [
    "html": "text/html; charset=utf-8",
    "htm": "text/html; charset=utf-8",
    "js": "application/javascript; charset=utf-8",
    "mjs": "application/javascript; charset=utf-8",
    "css": "text/css; charset=utf-8",
    "json": "application/json",
    "txt": "text/plain; charset=utf-8",
    "svg": "image/svg+xml",
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "webp": "image/webp",
    "ico": "image/x-icon",
    "woff": "font/woff",
    "woff2": "font/woff2",
    "ttf": "font/ttf",
    "otf": "font/otf",
    "mp3": "audio/mpeg",
    "wav": "audio/wav",
    "m4a": "audio/mp4",
    "ogg": "audio/ogg",
  ]

  public static func type(forPath path: String) -> String {
    let ext = (path as NSString).pathExtension.lowercased()
    return table[ext] ?? "application/octet-stream"
  }
}

public enum CapacitorRoute: Equatable, Sendable {
  case asset(String)
  case invalid(String)

  public static func resolve(_ url: URL) -> CapacitorRoute {
    let rawPath = url.path
    guard !rawPath.contains("\0"), !rawPath.contains("\\") else {
      return .invalid("invalid path character")
    }
    var relative = rawPath
    while relative.hasPrefix("/") { relative.removeFirst() }
    if relative.isEmpty { relative = "index.html" }
    if relative.split(separator: "/").contains(where: { $0 == ".." }) {
      return .invalid("path traversal")
    }
    return .asset(relative)
  }
}

public struct CapacitorWebAssetResolver: Sendable {
  public let roots: [URL]
  private let flatFallbackBundles: [URL]

  public init(roots: [URL], flatFallbackBundles: [URL] = []) {
    self.roots = roots
    self.flatFallbackBundles = flatFallbackBundles
  }

  public init(bundles: [Bundle]) {
    var roots: [URL] = []
    var flat: [URL] = []
    let fm = FileManager.default
    for bundle in bundles {
      guard let base = bundle.resourceURL else { continue }
      for sub in ["www", "Resources/www", "public"] {
        let dir = base.appendingPathComponent(sub, isDirectory: true)
        if fm.fileExists(atPath: dir.appendingPathComponent("index.html").path),
          !roots.contains(dir)
        {
          roots.append(dir)
        }
      }
      if !flat.contains(base) { flat.append(base) }
    }
    self.init(roots: roots, flatFallbackBundles: flat)
  }

  public func url(for relativePath: String) -> URL? {
    let fm = FileManager.default
    var isDir: ObjCBool = false
    for root in roots {
      let canonicalRoot = root.resolvingSymlinksInPath().standardizedFileURL.path
      let prefix = canonicalRoot.hasSuffix("/") ? canonicalRoot : canonicalRoot + "/"
      let candidate = root.appendingPathComponent(relativePath)
      let canonicalCandidate = candidate.resolvingSymlinksInPath().standardizedFileURL.path
      guard canonicalCandidate.hasPrefix(prefix) else { continue }
      if fm.fileExists(atPath: canonicalCandidate, isDirectory: &isDir), !isDir.boolValue {
        return URL(fileURLWithPath: canonicalCandidate)
      }
    }
    return nil
  }

  public func resolve(_ relativePath: String) -> URL? {
    if let url = url(for: relativePath) { return url }
    if (relativePath as NSString).pathExtension.isEmpty { return url(for: "index.html") }
    return nil
  }

  public func nativeBridgeURL() -> URL? {
    let fm = FileManager.default
    var candidates: [URL] = []
    for root in roots {
      candidates.append(root.deletingLastPathComponent().appendingPathComponent("native-bridge.js"))
      candidates.append(root.appendingPathComponent("native-bridge.js"))
    }
    for base in flatFallbackBundles {
      candidates.append(base.appendingPathComponent("native-bridge.js"))
      candidates.append(base.appendingPathComponent("Resources/native-bridge.js"))
    }
    return candidates.first { fm.fileExists(atPath: $0.path) }
  }
}
