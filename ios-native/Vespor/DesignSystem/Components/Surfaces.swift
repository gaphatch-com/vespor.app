import SwiftUI

/// A shared surface for grouped content, with an optional outline.
struct Card<Content: View>: View {
  var tint: Color = VesporColor.surface
  var bordered = true
  @ViewBuilder let content: Content

  var body: some View {
    content
      .padding(VesporSpace.lg)
      .frame(maxWidth: .infinity, alignment: .leading)
      .background(tint, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
      .overlay(
        RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous)
          .strokeBorder(bordered ? VesporColor.line : .clear, lineWidth: 1)
      )
  }
}

struct WorkspaceHeading: View {
  let title: String
  let subtitle: String

  var body: some View {
    VStack(alignment: .leading, spacing: VesporSpace.xs) {
      Text(title)
        .vesporFont(.display)
        .foregroundStyle(VesporColor.ink)
        .accessibilityAddTraits(.isHeader)
      Text(subtitle)
        .vesporFont(.callout)
        .foregroundStyle(VesporColor.inkMuted)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .padding(.bottom, VesporSpace.xs)
  }
}

struct SectionHeader: View {
  let title: String
  var trailing: String?

  var body: some View {
    HStack(alignment: .firstTextBaseline) {
      Text(title)
        .vesporFont(.heading)
        .foregroundStyle(VesporColor.ink)
        .accessibilityAddTraits(.isHeader)
      Spacer()
      if let trailing {
        Text(trailing).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
      }
    }
  }
}

/// A small label. Tones pair a tinted fill with readable ink.
struct Chip: View {
  enum Tone { case neutral, mint, butter, coral }
  let text: String
  var systemImage: String?
  var tone: Tone = .neutral

  var body: some View {
    HStack(spacing: VesporSpace.xs) {
      if let systemImage { Image(systemName: systemImage).imageScale(.small) }
      Text(text).vesporFont(.caption)
    }
    .padding(.horizontal, VesporSpace.md)
    .padding(.vertical, VesporSpace.xs + 2)
    .foregroundStyle(foreground)
    .background(background, in: Capsule())
    .overlay(Capsule().strokeBorder(tone == .neutral ? VesporColor.line : .clear, lineWidth: 1))
  }

  private var foreground: Color {
    switch tone {
    case .neutral: return VesporColor.inkMuted
    case .mint: return VesporColor.onMint
    case .butter: return VesporColor.onButter
    case .coral: return VesporColor.coral
    }
  }

  private var background: Color {
    switch tone {
    case .neutral: return VesporColor.surface
    case .mint: return VesporColor.mint
    case .butter: return VesporColor.butter
    case .coral: return VesporColor.coralTint
    }
  }
}

/// An inline message. The icon shape and the words carry the meaning; color
/// only reinforces it.
struct Banner: View {
  enum Tone { case info, warning, danger }
  let tone: Tone
  let message: String
  var actionTitle: String?
  var action: (() -> Void)?

  var body: some View {
    HStack(alignment: .top, spacing: VesporSpace.md) {
      Image(systemName: icon)
        .foregroundStyle(iconColor)
        .accessibilityHidden(true)
      VStack(alignment: .leading, spacing: VesporSpace.sm) {
        Text(message).vesporFont(.callout).foregroundStyle(textColor)
        if let actionTitle, let action {
          Button(actionTitle, action: action)
            .vesporFont(.callout, weight: .bold)
            .foregroundStyle(textColor)
            .frame(minHeight: 44, alignment: .leading)
        }
      }
      Spacer(minLength: 0)
    }
    .padding(VesporSpace.lg)
    .background(fill, in: RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous))
    .accessibilityElement(children: .combine)
  }

  private var icon: String {
    switch tone {
    case .info: return "info.circle.fill"
    case .warning: return "exclamationmark.triangle.fill"
    case .danger: return "exclamationmark.octagon.fill"
    }
  }

  private var fill: Color {
    switch tone {
    case .info: return VesporColor.surface
    case .warning: return VesporColor.butter
    case .danger: return VesporColor.coralTint
    }
  }

  private var textColor: Color {
    switch tone {
    case .info: return VesporColor.ink
    case .warning: return VesporColor.onButter
    case .danger: return VesporColor.coral
    }
  }

  private var iconColor: Color {
    tone == .info ? VesporColor.mintDeep : textColor
  }
}

struct LoadingView: View {
  var label = "Loading"

  var body: some View {
    VStack(spacing: VesporSpace.md) {
      ProgressView().tint(VesporColor.mintDeep)
      Text(label).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
    }
    .frame(maxWidth: .infinity, minHeight: 200)
    .accessibilityElement(children: .combine)
  }
}
