import SwiftUI

/// A labelled text field. The label stays visible (never placeholder-only)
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
            .strokeBorder(VesporColor.controlBorder, lineWidth: 1)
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
            .foregroundStyle(VesporColor.inkMuted)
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
          .foregroundStyle(isSelected ? VesporColor.ink : VesporColor.controlBorder)
          .accessibilityHidden(true)
      }
      .padding(VesporSpace.lg)
      .frame(minHeight: 60)
      .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
      .overlay(
        RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous)
          .strokeBorder(isSelected ? VesporColor.ink : .clear, lineWidth: 2)
      )
    }
    .buttonStyle(PressScale())
    .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
  }
}

/// The text colour with a background-coloured knob when on, so gold stays free
/// for what matters and the knob never disappears into a white track.
struct VesporToggleStyle: ToggleStyle {
  func makeBody(configuration: Configuration) -> some View {
    Track(configuration: configuration)
      .accessibilityRepresentation {
        Toggle(isOn: configuration.$isOn) { configuration.label }.toggleStyle(.switch)
      }
  }

  private struct Track: View {
    let configuration: Configuration
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
      Button { configuration.isOn.toggle() } label: {
        HStack(spacing: VesporSpace.md) {
          configuration.label.frame(maxWidth: .infinity, alignment: .leading)
          Capsule()
            .fill(configuration.isOn ? VesporColor.ink : VesporColor.raised)
            .overlay(
              Capsule().strokeBorder(configuration.isOn ? VesporColor.ink : VesporColor.controlBorder, lineWidth: 1)
            )
            .frame(width: 51, height: 31)
            .overlay(alignment: configuration.isOn ? .trailing : .leading) {
              Circle()
                .fill(configuration.isOn ? VesporColor.bg : VesporColor.inkMuted)
                .frame(width: 25, height: 25)
                .padding(3)
            }
        }
        .contentShape(Rectangle())
      }
      .buttonStyle(.plain)
      .animation(
        VesporMotion.decorative(VesporMotion.tap, reduceMotion: reduceMotion),
        value: configuration.isOn
      )
    }
  }
}
