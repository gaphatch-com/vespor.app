import SwiftUI
import ClerkKit
import ClerkKitUI

/// Top-level auth gate. Shows a splash while Clerk boots, then routes to the
/// signed-in app or the signed-out screen. Mirrors the web middleware's
/// protected-route behavior.
struct RootView: View {
  @Environment(Clerk.self) private var clerk
  @State private var authPresented = false
  @State private var splashTimeout = false

  var body: some View {
    Group {
      if !clerk.isLoaded && !splashTimeout {
        SplashView()
      } else if clerk.user != nil {
        MainTabView()
      } else {
        SignedOutView(present: $authPresented)
      }
    }
    .animation(.default, value: clerk.isLoaded)
    .animation(.default, value: clerk.user?.id)
    .sheet(isPresented: $authPresented) {
      // AuthView handles its own OAuth callback (its internal `.onOpenURL` calls
      // `clerk.handle(url)`). Do NOT add a second `.onOpenURL` here — SwiftUI
      // delivers the URL to every registered handler, so a duplicate would
      // double-consume the callback and make AuthView's handle throw
      // "You are signed out".
      AuthView()
    }
    .task {
      // If Clerk hasn't loaded after 3 s (slow network, unreachable instance),
      // show the sign-in screen anyway — the user can retry auth.  Without this
      // the splash spinner sits forever and the app feels broken.
      try? await Task.sleep(for: .seconds(3))
      guard Task.isCancelled == false else { return }
      splashTimeout = true
    }
  }
}

private struct SplashView: View {
  var body: some View {
    VStack(spacing: 16) {
      LogoMark(size: 64)
      ProgressView()
        .tint(.vesporPrimary)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .vesporBackground()
  }
}

struct SignedOutView: View {
  @Binding var present: Bool

  var body: some View {
    VStack(spacing: 24) {
      Spacer()
      LogoMark(size: 76)
      VStack(spacing: 8) {
        Text("Vespor")
          .font(.vesporLargeTitle)
          .foregroundStyle(Color.vesporForeground)
        Text("Your academic second brain.")
          .font(.vesporBody)
          .foregroundStyle(Color.vesporMutedForeground)
      }
      VStack(spacing: 6) {
        featureRow("checklist", "Subjects, notes, files & tasks")
        featureRow("chart.pie", "Attendance + bunk calculator")
        featureRow("sparkles", "AI study tools")
      }
      .padding(.top, 8)
      Spacer()
      Button {
        present = true
      } label: {
        Text("Sign in / Create account")
          .font(.vesporHeadline)
          .frame(maxWidth: .infinity)
          .padding(.vertical, 6)
          // Explicit near-black ink. `.borderedProminent` otherwise auto-picks
          // a white label, and white on #E87A45 is 2.88:1 — fails WCAG AA.
          // This ink is ~6.6:1, and matches the web's dark-mode
          // `--primary-foreground` so the two clients agree. See DEC-027.
          .foregroundStyle(Color.vesporPrimaryForeground)
      }
      .buttonStyle(.borderedProminent)
      .tint(.vesporPrimary)
      Text("India-first · Built for college students")
        .font(.vesporCaption)
        .foregroundStyle(Color.vesporMutedForeground)
    }
    .padding(28)
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .vesporBackground()
  }

  private func featureRow(_ icon: String, _ text: String) -> some View {
    HStack(spacing: 10) {
      Image(systemName: icon)
        .foregroundStyle(Color.vesporPrimary)
        .frame(width: 22)
      Text(text)
        .font(.vesporBody)
        .foregroundStyle(Color.vesporForeground)
      Spacer()
    }
    .padding(.horizontal, 24)
  }
}

/// Simple brand mark (rounded "V" tile) — stands in for the app icon.
struct LogoMark: View {
  var size: CGFloat = 64

  var body: some View {
    RoundedRectangle(cornerRadius: size * 0.28, style: .continuous)
      .fill(
        LinearGradient(
          colors: [.vesporPrimary, .vesporSecondary],
          startPoint: .topLeading,
          endPoint: .bottomTrailing
        )
      )
      .frame(width: size, height: size)
      .overlay(
        Text("V")
          .font(.display(size * 0.55, .heavy))
          .foregroundStyle(.white)
      )
  }
}
