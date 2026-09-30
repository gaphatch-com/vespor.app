#if DEBUG
import SwiftUI

/// DEBUG-only stand-in for `RootView` when `Config.devSkipAuth` is on: no Clerk
/// gate, straight to onboarding (first run) or the main app. Pairs with the
/// backend's `npm run dev:local`, which treats every request as the dev user.
struct DevRootView: View {
  @State private var onboardingIncomplete: Bool?

  var body: some View {
    Group {
      if onboardingIncomplete == true {
        OnboardingFlow {
          onboardingIncomplete = false
        }
      } else if onboardingIncomplete == false {
        MainTabView()
      } else {
        VStack(spacing: 16) {
          LogoMark(size: 64)
          ProgressView()
            .tint(.vesporPrimary)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .vesporBackground()
      }
    }
    .animation(.default, value: onboardingIncomplete)
    .task {
      APIClient.shared.resetCaches()
      do {
        // No "onboarding completed" field on the API: a dev account with no
        // subjects has not onboarded yet.
        let subjects: [Subject] = try await APIClient.shared.get("api/subjects")
        onboardingIncomplete = subjects.isEmpty
      } catch {
        // Local backend not running or unreachable: show the app; the Today
        // screen's own error state explains it.
        onboardingIncomplete = false
      }
    }
  }
}
#endif
