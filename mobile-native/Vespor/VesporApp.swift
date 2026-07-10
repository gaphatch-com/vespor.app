import SwiftUI
import ClerkKit

@main
struct VesporApp: App {
  init() {
    // Guard until keys exist (same convention as the web app). Only configure
    // Clerk when a real publishable key is present; otherwise the setup screen
    // is shown and Clerk.shared is never touched.
    if Config.clerkConfigured {
      Clerk.configure(publishableKey: Config.clerkPublishableKey)
    }
  }

  var body: some Scene {
    WindowGroup {
      if Config.clerkConfigured {
        RootView()
          .environment(Clerk.shared)
          .tint(.vesporPrimary)
      } else {
        SetupGateView()
          .tint(.vesporPrimary)
      }
    }
  }
}
