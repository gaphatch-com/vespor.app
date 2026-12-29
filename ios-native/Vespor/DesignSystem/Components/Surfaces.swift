import SwiftUI

/// A card: the surface colour, large corners, room inside, no outline.
struct Card<Content: View>: View {
  @ViewBuilder let content: Content

  var body: some View {
    content
      .padding(VesporSpace.xl)
      .frame(maxWidth: .infinity, alignment: .leading)
      .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
  }
}

struct WorkspaceHeading: View {
  let title: String
  var subtitle: String?

  var body: some View {
    VStack(alignment: .leading, spacing: VesporSpace.xs) {
      Text(title)
        .vesporFont(.number)
        .foregroundStyle(VesporColor.ink)
        .accessibilityAddTraits(.isHeader)
      if let subtitle {
        Text(subtitle)
          .vesporFont(.body)
          .foregroundStyle(VesporColor.inkMuted)
      }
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

/// A small label. Status tones pair a quiet tint with readable text; everything
/// else is neutral. `selected` is for chips that act as a choice.
struct Chip: View {
  enum Tone { case neutral, selected, safe, caution, critical }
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
  }

  private var foreground: Color {
    switch tone {
    case .neutral: return VesporColor.inkMuted
    case .selected: return VesporColor.bg
    case .safe: return VesporColor.safe
    case .caution: return VesporColor.caution
    case .critical: return VesporColor.critical
    }
  }

  private var background: Color {
    switch tone {
    case .neutral: return VesporColor.raised
    case .selected: return VesporColor.ink
    case .safe: return VesporColor.safeTint
    case .caution: return VesporColor.cautionTint
    case .critical: return VesporColor.criticalTint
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
        .foregroundStyle(textColor)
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
    case .warning: return VesporColor.cautionTint
    case .danger: return VesporColor.criticalTint
    }
  }

  private var textColor: Color {
    switch tone {
    case .info: return VesporColor.ink
    case .warning: return VesporColor.caution
    case .danger: return VesporColor.critical
    }
  }
}

/// Older data is on screen because the last refresh failed; says which.
struct StaleBanner: View {
  let error: APIError?

  var body: some View {
    Banner(
      tone: .warning,
      message: error == .offline || error == nil
        ? "You're offline. Changes will sync when you're back."
        : "Couldn't refresh just now. This is your last update."
    )
  }
}

struct LoadingView: View {
  var label = "Loading"

  var body: some View {
    VStack(spacing: VesporSpace.md) {
      ProgressView().tint(VesporColor.inkMuted)
      Text(label).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
    }
    .frame(maxWidth: .infinity, minHeight: 200)
    .accessibilityElement(children: .combine)
  }
}
