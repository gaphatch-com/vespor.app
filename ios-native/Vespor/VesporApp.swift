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
      // The Ember palette has real light + dark variants (unlike the old
      // app's dark-locked v2) — let the system theme pick. Both variants
      // resolve from the light/dark token pairs in Theme.swift.
    }
  }
}
