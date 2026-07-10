import SwiftUI

/// Shown when no Clerk publishable key is configured. Keeps the app runnable
/// out-of-the-box (builds green, launches) and tells whoever runs it what to do.
struct SetupGateView: View {
  var body: some View {
    VStack(spacing: 20) {
      LogoMark(size: 72)
      Text("Almost there")
        .font(.vesporTitle)
        .foregroundStyle(Color.vesporForeground)
      Text("Add a Clerk publishable key to enable sign-in.")
        .font(.vesporBody)
        .foregroundStyle(Color.vesporMutedForeground)
        .multilineTextAlignment(.center)

      VesporCard {
        VStack(alignment: .leading, spacing: 10) {
          step(1, "Copy your dev publishable key (pk_test_…) from the Clerk dashboard.")
          step(2, "Set CLERK_PUBLISHABLE_KEY in mobile-native/project.yml (or the Xcode build setting).")
          step(3, "Re-run `xcodegen generate` and build again.")
        }
      }

      Text("API: \(Config.apiBaseURL.absoluteString)")
        .font(.vesporCaption)
        .foregroundStyle(Color.vesporMutedForeground)
      Spacer()
    }
    .padding(28)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    .padding(.top, 60)
    .vesporBackground()
  }

  private func step(_ n: Int, _ text: String) -> some View {
    HStack(alignment: .top, spacing: 10) {
      Text("\(n)")
        .font(.system(size: 13, weight: .bold))
        .foregroundStyle(.white)
        .frame(width: 22, height: 22)
        .background(Color.vesporPrimary)
        .clipShape(Circle())
      Text(text)
        .font(.vesporCaption)
        .foregroundStyle(Color.vesporForeground)
      Spacer(minLength: 0)
    }
  }
}
