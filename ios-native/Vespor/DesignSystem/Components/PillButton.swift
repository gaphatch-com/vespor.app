import SwiftUI

/// The Mint button. One `.primary` per screen; siblings are `.outline` or
/// `.ghost` (Phase 1 spec §2). Primary text is `onMint`, never white.
struct PillButton: View {
  enum Style { case primary, outline, ghost }

  let title: String
  var systemImage: String?
  var style: Style = .primary
  var isLoading = false
  var fullWidth = false
  let action: () -> Void

  @Environment(\.isEnabled) private var isEnabled

  var body: some View {
    Button(action: action) {
      HStack(spacing: VesporSpace.sm) {
        if isLoading {
          ProgressView().tint(foreground)
        } else if let systemImage {
          Image(systemName: systemImage).imageScale(.medium)
        }
        Text(title).vesporFont(.heading)
      }
      .foregroundStyle(foreground)
      .padding(.horizontal, VesporSpace.xl)
      .frame(minHeight: 50)
      .frame(maxWidth: fullWidth ? .infinity : nil)
      .background(background)
      .overlay(
        Capsule().strokeBorder(style == .outline ? VesporColor.line : .clear, lineWidth: 1.5)
      )
      .clipShape(Capsule())
      .opacity(isEnabled ? 1 : 0.5)
      .contentShape(Capsule())
    }
    .buttonStyle(PressScale())
    .disabled(isLoading)
    .accessibilityLabel(isLoading ? "\(title), loading" : title)
  }

  private var foreground: Color {
    switch style {
    case .primary: return VesporColor.onMint
    case .outline: return VesporColor.ink
    case .ghost: return VesporColor.mintDeep
    }
  }

  @ViewBuilder private var background: some View {
    switch style {
    case .primary: VesporColor.mint
    case .outline, .ghost: Color.clear
    }
  }
}

/// Tap feedback: a quick press-in, skipped under Reduce Motion.
struct PressScale: ButtonStyle {
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  func makeBody(configuration: Configuration) -> some View {
    configuration.label
      .scaleEffect(configuration.isPressed && !reduceMotion ? 0.97 : 1)
      .animation(VesporMotion.decorative(VesporMotion.tap, reduceMotion: reduceMotion), value: configuration.isPressed)
  }
}

#Preview {
  VStack(spacing: 16) {
    PillButton(title: "Add a subject", systemImage: "plus") {}
    PillButton(title: "Not now", style: .outline) {}
    PillButton(title: "Learn more", style: .ghost) {}
    PillButton(title: "Saving", isLoading: true, fullWidth: true) {}
  }
  .padding()
  .background(VesporColor.bg)
}
