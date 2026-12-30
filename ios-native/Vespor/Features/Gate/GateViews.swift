import ClerkKit
import SwiftUI

/// The first screen shows the product, not a list of features: a subject,
/// its bar, and what one more skipped class would do to it.
struct SignedOutView: View {
  let onSignIn: () -> Void
  @State private var skips = 0

  private var demo: Attendance.Summary { BunkWhatIf.project(attended: 26, total: 31, required: 75, skips: skips) }

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: VesporSpace.xxl) {
        Text("Vespor").vesporFont(.heading).foregroundStyle(VesporColor.accent).padding(.top, VesporSpace.xxl)
        Text("Know if you can skip tomorrow's class.")
          .font(.system(.largeTitle, weight: .bold))
          .foregroundStyle(VesporColor.ink)
          .accessibilityAddTraits(.isHeader)
        VStack(alignment: .leading, spacing: VesporSpace.lg) {
          AttendanceLine(
            name: "Operating Systems", percentage: demo.percentage, required: demo.requiredPct,
            state: demo.state, sentence: Attendance.marginSentence(demo)
          )
          Stepper(value: $skips, in: 0...8) {
            Text(skips == 0 ? "Try skipping one" : "Skipped \(skips)").vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
          }
          .sensoryFeedback(.selection, trigger: skips)
        }
        .padding(VesporSpace.xl)
        .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
        Text("Your timetable, attendance, marks and tasks in one place, with a reminder before every class.")
          .vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
      }
      .padding(VesporSpace.gutter)
      .frame(maxWidth: .infinity, alignment: .leading)
    }
    .safeAreaInset(edge: .bottom) {
      PillButton(title: "Get started", fullWidth: true, action: onSignIn)
        .padding(VesporSpace.gutter)
        .background(VesporColor.bg)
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
        title: "Vespor isn't open yet",
        message: "We're letting people in a few at a time. You're on the list, and we'll let you know when it's your turn."
      )
      PillButton(title: "Check again", style: .secondary) {
        model.launchGateClosed = false
      }
      if Config.clerkConfigured && !Config.devSkipAuth {
        PillButton(title: "Sign out", style: .ghost) {
          Task {
            guard (try? await Clerk.shared.auth.signOut()) != nil else { return }
            await model.accountChanged(to: nil)
            model.launchGateClosed = false
          }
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
      title: "Almost ready",
      message: "This build has no sign-in key. Set CLERK_PUBLISHABLE_KEY in project.yml, or run a Debug build against `npm run dev:local`."
    )
    .frame(maxHeight: .infinity)
  }
}
