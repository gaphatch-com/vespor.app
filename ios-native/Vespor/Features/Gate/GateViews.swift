import ClerkKit
import SwiftUI

struct SignedOutView: View {
  let onSignIn: () -> Void

  var body: some View {
    VStack(spacing: VesporSpace.xxl) {
      Spacer()
      Mascot(pose: .waving, size: 140)
      VStack(spacing: VesporSpace.sm) {
        Text("Vespor").vesporFont(.display).foregroundStyle(VesporColor.ink)
        Text("Your whole semester, on one calm screen.")
          .vesporFont(.body)
          .foregroundStyle(VesporColor.inkMuted)
          .multilineTextAlignment(.center)
      }
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        feature("checkmark.circle.fill", "Know how many classes you can skip")
        feature("calendar", "A timetable that reminds you")
        feature("sparkles", "Study help when exams get close")
      }
      Spacer()
      PillButton(title: "Get started", fullWidth: true, action: onSignIn)
      Text("Built for Indian college students")
        .vesporFont(.caption)
        .foregroundStyle(VesporColor.inkMuted)
    }
    .padding(VesporSpace.gutter)
    .frame(maxWidth: .infinity, maxHeight: .infinity)
  }

  private func feature(_ icon: String, _ text: String) -> some View {
    HStack(spacing: VesporSpace.md) {
      Image(systemName: icon).foregroundStyle(VesporColor.inkMuted).frame(width: 24)
        .accessibilityHidden(true)
      Text(text).vesporFont(.body).foregroundStyle(VesporColor.ink)
    }
  }
}

/// Shown when the API answers `launch_gate`: signed in, but Vespor is still
/// invite-only for this account.
struct LaunchGateView: View {
  @Environment(AppModel.self) private var model

  var body: some View {
    VStack(spacing: VesporSpace.xl) {
      Spacer()
      EmptyState(
        pose: .thinking,
        title: "Vespor isn't open yet",
        message: "We're letting people in a few at a time. You're on the list, and we'll let you know when it's your turn."
      )
      PillButton(title: "Check again", style: .secondary) {
        model.launchGateClosed = false
      }
      if Config.clerkConfigured && !Config.devSkipAuth {
        PillButton(title: "Sign out", style: .ghost) {
          Task { try? await Clerk.shared.auth.signOut() }
          model.launchGateClosed = false
        }
      }
      Spacer()
    }
    .padding(VesporSpace.gutter)
  }
}

/// No Clerk key in this build: a clear message instead of a crash.
struct SetupView: View {
  var body: some View {
    EmptyState(
      pose: .thinking,
      title: "Almost ready",
      message: "This build has no sign-in key. Set CLERK_PUBLISHABLE_KEY in project.yml, or run a Debug build against `npm run dev:local`."
    )
    .frame(maxHeight: .infinity)
  }
}
