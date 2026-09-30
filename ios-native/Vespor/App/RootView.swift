import ClerkKit
import ClerkKitUI
import SwiftUI

/// Decides what the app shows: setup (no keys), splash, signed out, the
/// launch gate, or the app itself.
struct RootView: View {
  @Environment(AppModel.self) private var model

  var body: some View {
    Group {
      if model.launchGateClosed {
        LaunchGateView()
      } else if Config.devSkipAuth {
        MainTabView()
      } else if !Config.clerkConfigured {
        SetupView()
      } else {
        ClerkGate()
      }
    }
    .background(VesporColor.bg.ignoresSafeArea())
  }
}

private struct ClerkGate: View {
  @Environment(Clerk.self) private var clerk
  @State private var authPresented = false
  @State private var splashTimedOut = false

  var body: some View {
    Group {
      if !clerk.isLoaded && !splashTimedOut {
        SplashView()
      } else if clerk.user != nil {
        MainTabView()
      } else {
        SignedOutView { authPresented = true }
      }
    }
    .sheet(isPresented: $authPresented) {
      // AuthView handles its own OAuth callback; do not add another onOpenURL
      // for it or the callback is consumed twice.
      AuthView()
    }
    .task {
      // An unreachable Clerk instance must not leave a spinner forever.
      try? await Task.sleep(for: .seconds(3))
      splashTimedOut = true
    }
  }
}

private struct SplashView: View {
  var body: some View {
    VStack(spacing: VesporSpace.lg) {
      Mascot(pose: .waving, size: 96)
      ProgressView().tint(VesporColor.mintDeep)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .accessibilityLabel("Loading Vespor")
  }
}
