import SwiftUI

/// How an attendance state looks. Every state has its own icon shape so the
/// meaning survives without color (color-blind readers, grayscale screens).
extension Attendance.State {
  var color: Color {
    switch self {
    case .safe: return VesporColor.safe
    case .caution: return VesporColor.caution
    case .critical: return VesporColor.critical
    case .neutral: return VesporColor.inkMuted
    }
  }

  /// The quiet fill behind a state's icon.
  var tint: Color {
    switch self {
    case .safe: return VesporColor.safeTint
    case .caution: return VesporColor.cautionTint
    case .critical: return VesporColor.criticalTint
    case .neutral: return VesporColor.raised
    }
  }

  var systemImage: String {
    switch self {
    case .safe: return "checkmark.circle.fill"
    case .caution: return "exclamationmark.triangle.fill"
    case .critical: return "exclamationmark.octagon.fill"
    case .neutral: return "minus.circle.fill"
    }
  }

  var label: String {
    switch self {
    case .safe: return "On track"
    case .caution: return "Close to the limit"
    case .critical: return "Below requirement"
    case .neutral: return "No status yet"
    }
  }
}

/// One subject's attendance margin in words, with its state icon.
struct MarginRow: View {
  let subject: String
  let sentence: String
  let state: Attendance.State

  var body: some View {
    HStack(spacing: VesporSpace.md) {
      Image(systemName: state.systemImage)
        .font(.title3)
        .foregroundStyle(state.color)
        .frame(width: 36, height: 36)
        .background(state.tint, in: Circle())
        .accessibilityHidden(true)
      VStack(alignment: .leading, spacing: 2) {
        Text(subject).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
        Text(sentence).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
      }
      Spacer(minLength: 0)
    }
    .frame(minHeight: 44)
    .accessibilityElement(children: .combine)
    .accessibilityLabel("\(subject). \(state.label). \(sentence)")
  }
}
