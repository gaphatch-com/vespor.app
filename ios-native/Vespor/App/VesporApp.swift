import ClerkKit
import SwiftUI
import UserNotifications

enum AppAppearance: String, CaseIterable {
  static let storageKey = "vespor.appearance"

  case system, light, dark

  var label: String {
    switch self {
    case .system: "System"
    case .light: "Light"
    case .dark: "Dark"
    }
  }

  var colorScheme: ColorScheme? {
    switch self {
    case .system: nil
    case .light: .light
    case .dark: .dark
    }
  }
}

@main
struct VesporApp: App {
  @UIApplicationDelegateAdaptor(PushAppDelegate.self) private var pushDelegate
  @AppStorage(AppAppearance.storageKey) private var appearance = AppAppearance.system
  @State private var model = AppModel.live()
  @Environment(\.scenePhase) private var scenePhase

  /// Kept for the app's lifetime: the notification center holds it weakly.
  private static let notifications = NotificationRouter()

  private static var usesClerk: Bool { Config.clerkConfigured && !Config.devSkipAuth }

  init() {
    #if DEBUG
    AppClock.configureFromLaunchArguments()
    #endif
    UNUserNotificationCenter.current().delegate = Self.notifications
    if Self.usesClerk {
      Clerk.configure(publishableKey: Config.clerkPublishableKey)
    }
    Self.styleNavigationBars()
  }

  /// Navigation titles are UIKit-drawn, so they need the type scale set explicitly.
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
        .environment(Self.usesClerk ? Clerk.shared : nil)
        .tint(VesporColor.ink)
        .toggleStyle(VesporToggleStyle())
        .preferredColorScheme(appearance.colorScheme)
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
