import UIKit
import UserNotifications

/// Remote push: once the student has allowed notifications, the device token
/// is sent to POST /api/push-tokens; it is removed on sign-out. The server
/// sends nothing until APNs keys are set up, so this is safe to ship first.
final class PushAppDelegate: NSObject, UIApplicationDelegate {
  /// Called with the hex token when iOS hands one over.
  @MainActor static var onToken: ((String) -> Void)?

  func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
    let token = deviceToken.map { String(format: "%02x", $0) }.joined()
    PushToken.current = token
    Task { @MainActor in Self.onToken?(token) }
  }

  func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
    // The simulator and builds without the push entitlement land here; local
    // reminders keep working, so there is nothing to tell the student.
  }
}

enum PushToken {
  private static let key = "vespor.pushToken"

  static var current: String? {
    get { UserDefaults.standard.string(forKey: key) }
    set { UserDefaults.standard.set(newValue, forKey: key) }
  }

  /// Ask iOS for a token when notifications are already allowed.
  @MainActor
  static func registerIfAuthorized() async {
    let settings = await UNUserNotificationCenter.current().notificationSettings()
    guard settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional else { return }
    UIApplication.shared.registerForRemoteNotifications()
  }
}

extension AppModel {
  struct PushBody: Encodable {
    let token: String
    let platform: String
  }

  struct PushRemoval: Encodable { let token: String }

  /// Tie this phone's token to the signed-in account. Sent directly on every
  /// launch and sign-in rather than queued: a token is only worth sending for
  /// whoever is signed in now, and the next launch sends it again anyway.
  func registerPush() async {
    guard account != nil, let token = PushToken.current else { return }
    struct Ok: Decodable {}
    _ = try? await api.send("POST", "api/push-tokens", body: PushBody(token: token, platform: "ios")) as Ok
  }

  /// The server works out "today" and the morning briefing in the student's
  /// own time zone, so tell it when this phone's zone is new to it.
  func sendTimeZone() async {
    let key = "vespor.timezoneSent"
    let zone = TimeZone.current.identifier
    guard let account, UserDefaults.standard.string(forKey: key) != "\(account)|\(zone)" else { return }
    struct Body: Encodable { let timezone: String }
    struct Ok: Decodable {}
    if (try? await api.send("PUT", "api/notification-prefs", body: Body(timezone: zone)) as Ok) != nil {
      UserDefaults.standard.set("\(account)|\(zone)", forKey: key)
    }
  }

  /// Before signing out: this phone should stop getting this account's pushes.
  /// Sent directly (best effort): the outbox is wiped with the account.
  func unregisterPush() async {
    guard let token = PushToken.current else { return }
    struct Ok: Decodable {}
    _ = try? await api.send("DELETE", "api/push-tokens", body: PushRemoval(token: token)) as Ok
  }
}
