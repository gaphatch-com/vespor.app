import SwiftUI

/// The capsule button. At most one `.primary` per screen: the text colour with a
/// background-coloured label. Siblings are `.secondary` (the raised surface) or
/// `.ghost` (words only). Buttons are never gold.
struct PillButton: View {
  enum Style { case primary, secondary, ghost }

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
        Text(title).vesporFont(.body, weight: .bold)
      }
      .foregroundStyle(foreground)
      .padding(.horizontal, VesporSpace.xl)
      .frame(minHeight: 48)
      .frame(maxWidth: fullWidth ? .infinity : nil)
      .background(background)
      .clipShape(Capsule())
      .opacity(isEnabled ? 1 : 0.4)
      .contentShape(Capsule())
    }
    .buttonStyle(PressScale())
    .disabled(isLoading)
    .accessibilityLabel(isLoading ? "\(title), loading" : title)
  }

  private var foreground: Color {
    switch style {
    case .primary: return VesporColor.bg
    case .secondary, .ghost: return VesporColor.ink
    }
  }

  @ViewBuilder private var background: some View {
    switch style {
    case .primary: VesporColor.ink
    case .secondary: VesporColor.raised
    case .ghost: Color.clear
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
    PillButton(title: "Not now", style: .secondary) {}
    PillButton(title: "Learn more", style: .ghost) {}
    PillButton(title: "Saving", isLoading: true, fullWidth: true) {}
  }
  .padding()
  .background(VesporColor.bg)
}
