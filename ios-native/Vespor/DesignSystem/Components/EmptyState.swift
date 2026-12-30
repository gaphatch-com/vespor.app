import SwiftUI

/// An empty state is an invitation, not an apology (docs/design/DESIGN.md).
struct EmptyState: View {
  let title: String
  let message: String
  var actionTitle: String?
  var action: (() -> Void)?

  var body: some View {
    VStack(spacing: VesporSpace.lg) {
      VStack(spacing: VesporSpace.sm) {
        Text(title)
          .vesporFont(.title)
          .foregroundStyle(VesporColor.ink)
          .multilineTextAlignment(.center)
        Text(message)
          .vesporFont(.body)
          .foregroundStyle(VesporColor.inkMuted)
          .multilineTextAlignment(.center)
      }
      if let actionTitle, let action {
        PillButton(title: actionTitle, action: action)
      }
    }
    .padding(VesporSpace.xxl)
    .frame(maxWidth: .infinity)
    .accessibilityElement(children: .contain)
  }
}
