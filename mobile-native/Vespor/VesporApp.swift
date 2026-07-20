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
      Group {
        if Config.clerkConfigured {
          RootView()
            .environment(Clerk.shared)
        } else {
          SetupGateView()
        }
      }
      .tint(.vesporPrimary)
      // The v2 palette is dark-locked, so the app must report itself as dark —
      // otherwise system-provided colors (nav titles, list text) still resolve
      // for light mode and render near-black on the warm-black background.
      .preferredColorScheme(.dark)
    }
  }
}
