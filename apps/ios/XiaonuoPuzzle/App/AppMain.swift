import Foundation
import UIKit

/// Xiaonuo Puzzle iOS entry point (`dev.xiaonuopuzzle.app`).
@main
final class XiaonuoPuzzleAppDelegate: UIResponder, UIApplicationDelegate {
  func application(
    _ application: UIApplication,
    configurationForConnecting connectingSceneSession: UISceneSession,
    options: UIScene.ConnectionOptions
  ) -> UISceneConfiguration {
    let config = UISceneConfiguration(
      name: "Default Configuration", sessionRole: connectingSceneSession.role)
    config.delegateClass = XiaonuoPuzzleSceneDelegate.self
    return config
  }
}
