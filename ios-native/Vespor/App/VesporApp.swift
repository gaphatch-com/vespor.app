import ClerkKit
import SwiftUI
import UserNotifications

@main
struct VesporApp: App {
  @UIApplicationDelegateAdaptor(PushAppDelegate.self) private var pushDelegate
  @State private var model = AppModel.live()
  @Environment(\.scenePhase) private var scenePhase

  /// Kept for the app's lifetime: the notification center holds it weakly.
  private static let notifications = NotificationRouter()

  init() {
    #if DEBUG
    AppClock.configureFromLaunchArguments()
    #endif
    UNUserNotificationCenter.current().delegate = Self.notifications
    // Guard until keys exist: only touch Clerk when a real key is present.
    if Config.clerkConfigured {
      Clerk.configure(publishableKey: Config.clerkPublishableKey)
    }
    Self.styleNavigationBars()
  }

  /// Navigation titles are UIKit-drawn, so they need Nunito set explicitly.
  private static func styleNavigationBars() {
    let appearance = UINavigationBar.appearance()
    appearance.largeTitleTextAttributes = [
      .font: VesporTypography.uiFont(.display, sizeCategory: .large),
      .foregroundColor: UIColor(VesporColor.ink),
    ]
    appearance.titleTextAttributes = [
      .font: VesporTypography.uiFont(.heading, sizeCategory: .large),
      .foregroundColor: UIColor(VesporColor.ink),
    ]
  }

  var body: some Scene {
    WindowGroup {
      RootView()
        .environment(model)
        .environment(Clerk.shared)
        .tint(VesporColor.mintDeep)
        .onChange(of: scenePhase) { _, phase in
          // Coming back to the app is a good moment to send queued writes.
          if phase == .active { Task { await model.drain() } }
        }
        .onOpenURL { url in
          if let link = DeepLink(url: url) { model.open(link) }
        }
        .task {
          Self.notifications.open = { model.open($0) }
          PushAppDelegate.onToken = { token in Task { await model.registerPush(token: token) } }
          await PushToken.registerIfAuthorized()
        }
    }
  }
}
