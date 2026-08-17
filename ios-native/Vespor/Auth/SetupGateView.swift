import SwiftUI

/// Shown when Clerk keys are absent (mirrors the web's "guard until keys
/// exist" convention). The app builds and runs, but auth is unreachable.
struct SetupGateView: View {
  var body: some View {
    VStack(spacing: 16) {
      LogoMark(size: 64)
      Text("Setup needed")
        .font(.vesporTitle)
        .foregroundStyle(Color.vesporForeground)
      Text("Clerk publishable key missing — set CLERK_PUBLISHABLE_KEY in project.yml or Local.xcconfig.")
        .font(.vesporCaption)
        .foregroundStyle(Color.vesporMutedForeground)
        .multilineTextAlignment(.center)
        .padding(.horizontal, 32)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .vesporBackground()
  }
}
