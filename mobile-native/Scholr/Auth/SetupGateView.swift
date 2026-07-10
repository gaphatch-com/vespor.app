import SwiftUI

/// Shown when no Clerk publishable key is configured. Keeps the app runnable
/// out-of-the-box (builds green, launches) and tells whoever runs it what to do.
struct SetupGateView: View {
  var body: some View {
    VStack(spacing: 20) {
      LogoMark(size: 72)
      Text("Almost there")
        .font(.scholrTitle)
        .foregroundStyle(Color.scholrForeground)
      Text("Add a Clerk publishable key to enable sign-in.")
        .font(.scholrBody)
        .foregroundStyle(Color.scholrMutedForeground)
        .multilineTextAlignment(.center)

      ScholrCard {
        VStack(alignment: .leading, spacing: 10) {
          step(1, "Copy your dev publishable key (pk_test_…) from the Clerk dashboard.")
          step(2, "Set CLERK_PUBLISHABLE_KEY in mobile-native/project.yml (or the Xcode build setting).")
          step(3, "Re-run `xcodegen generate` and build again.")
        }
      }

      Text("API: \(Config.apiBaseURL.absoluteString)")
        .font(.scholrCaption)
        .foregroundStyle(Color.scholrMutedForeground)
      Spacer()
    }
    .padding(28)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    .padding(.top, 60)
    .scholrBackground()
  }

  private func step(_ n: Int, _ text: String) -> some View {
    HStack(alignment: .top, spacing: 10) {
      Text("\(n)")
        .font(.system(size: 13, weight: .bold))
        .foregroundStyle(.white)
        .frame(width: 22, height: 22)
        .background(Color.scholrPrimary)
        .clipShape(Circle())
      Text(text)
        .font(.scholrCaption)
        .foregroundStyle(Color.scholrForeground)
      Spacer(minLength: 0)
    }
  }
}
