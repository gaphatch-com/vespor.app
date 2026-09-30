import SwiftUI

/// A labelled Mint text field. The label stays visible (never placeholder-only)
/// so it is still readable once text is entered and for VoiceOver.
struct VesporTextField: View {
  let label: String
  @Binding var text: String
  var placeholder = ""
  var capitalization: TextInputAutocapitalization = .words

  var body: some View {
    VStack(alignment: .leading, spacing: VesporSpace.xs) {
      Text(label).vesporFont(.callout, weight: .bold).foregroundStyle(VesporColor.ink)
      TextField(placeholder, text: $text)
        .vesporFont(.body)
        .textInputAutocapitalization(capitalization)
        .autocorrectionDisabled()
        .padding(.horizontal, VesporSpace.lg)
        .frame(minHeight: 50)
        .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous))
        .overlay(
          RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous)
            .strokeBorder(VesporColor.line, lineWidth: 1)
        )
        .foregroundStyle(VesporColor.ink)
        .accessibilityLabel(label)
    }
  }
}

/// A large tappable option card for single-choice questions.
struct ChoiceCard: View {
  let title: String
  var subtitle: String?
  var systemImage: String?
  let isSelected: Bool
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      HStack(spacing: VesporSpace.md) {
        if let systemImage {
          Image(systemName: systemImage)
            .font(.title3)
            .foregroundStyle(VesporColor.mintDeep)
            .frame(width: 32)
            .accessibilityHidden(true)
        }
        VStack(alignment: .leading, spacing: 2) {
          Text(title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
          if let subtitle {
            Text(subtitle).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
        }
        Spacer(minLength: 0)
        Image(systemName: isSelected ? "checkmark.circle.fill" : "circle")
          .font(.title3)
          .foregroundStyle(isSelected ? VesporColor.mintDeep : VesporColor.line)
          .accessibilityHidden(true)
      }
      .padding(VesporSpace.lg)
      .frame(minHeight: 60)
      .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
      .overlay(
        RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous)
          .strokeBorder(isSelected ? VesporColor.mintDeep : VesporColor.line, lineWidth: isSelected ? 2 : 1)
      )
    }
    .buttonStyle(PressScale())
    .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
  }
}
