import ClerkKit
import ClerkKitUI
import SwiftUI

/// Decides what the app shows: setup (no keys), splash, signed out, the
/// launch gate, onboarding, or the app itself.
struct RootView: View {
  @Environment(AppModel.self) private var model

  /// Debug: `-VesporWidgetGallery` opens the widget gallery for screenshots.
  private static var showWidgetGallery: Bool {
    #if DEBUG
    CommandLine.arguments.contains("-VesporWidgetGallery")
    #else
    false
    #endif
  }

  var body: some View {
    Group {
      if Self.showWidgetGallery {
        #if DEBUG
        WidgetGalleryView()
        #endif
      } else if DebugStart.value("Screen") == "signedOut" {
        SignedOutView {}
      } else if DebugStart.value("Screen") == "onboarding" {
        OnboardingFlow(account: "debug-preview") {}
      } else if model.launchGateClosed {
        LaunchGateView()
      } else if Config.devSkipAuth {
        AccountGate(account: "dev")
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
      } else if let user = clerk.user {
        AccountGate(account: user.id).id(user.id)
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

/// Signed in as `account`: wipe another account's local data, then route to
/// onboarding (no subjects yet) or the app.
private struct AccountGate: View {
  let account: String
  @Environment(AppModel.self) private var model
  @State private var needsOnboarding: Bool?
  @State private var failure: APIError?

  private var doneKey: String { "vespor.onboarded.\(account)" }

  var body: some View {
    Group {
      switch needsOnboarding {
      case .none:
        if let failure {
          VStack {
            EmptyState(title: "Can't load your account", message: failure.userMessage, actionTitle: "Try again") {
              Task { await decide() }
            }
          }
          .frame(maxHeight: .infinity)
        } else {
          SplashView()
        }
      case .some(true):
        OnboardingFlow(account: account) {
          UserDefaults.standard.set(true, forKey: doneKey)
          withAnimation { needsOnboarding = false }
        }
      case .some(false):
        MainTabView()
      }
    }
    .task(id: account) {
      await model.accountChanged(to: account)
      await decide()
      // After the screen is up: none of these should hold the app back.
      await model.registerPush()
      await model.sendTimeZone()
      await model.drain(now: true)
    }
  }

  private func decide() async {
    if UserDefaults.standard.bool(forKey: doneKey) {
      needsOnboarding = false
      return
    }
    // The API has no "onboarded" flag; an account with subjects is set up.
    struct IdOnly: Decodable { let id: String }
    failure = nil
    do {
      let subjects: [IdOnly] = try await model.api.get("api/subjects")
      if !subjects.isEmpty { UserDefaults.standard.set(true, forKey: doneKey) }
      needsOnboarding = subjects.isEmpty
    } catch {
      model.handle(error)
      // Opening an empty app here would skip a new student's setup.
      failure = error as? APIError ?? .server(status: 0, message: nil)
    }
  }
}

private struct SplashView: View {
  var body: some View {
    ProgressView().tint(VesporColor.inkMuted)
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .accessibilityLabel("Loading Vespor")
  }
}
