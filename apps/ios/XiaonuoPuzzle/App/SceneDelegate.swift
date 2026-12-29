import UIKit

/// Window scene delegate for Xiaonuo Puzzle (iOS 17+ / Xcode 27+ UIScene lifecycle).
@MainActor
@objc(XiaonuoPuzzleSceneDelegate)
final class XiaonuoPuzzleSceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  private var controller: XiaonuoPuzzleWebViewController?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else { return }
    let controller = XiaonuoPuzzleWebViewController()
    self.controller = controller
    let window = UIWindow(windowScene: windowScene)
    window.overrideUserInterfaceStyle = .light
    window.backgroundColor = XiaonuoPuzzleWebViewController.skyBackgroundColor
    window.rootViewController = controller
    window.makeKeyAndVisible()
    self.window = window
  }

  func sceneDidBecomeActive(_ scene: UIScene) {
    controller?.syncSafeArea(force: true)
  }
}
