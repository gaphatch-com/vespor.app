import SwiftUI
import WidgetKit

// Widgets use the app's tokens and follow the system's light and dark modes:
// quiet surfaces, with gold on the one thing that matters. Each status also
// has an icon and label.

enum WTheme {
  static func font(_ size: CGFloat, _ weight: Font.Weight = .bold) -> Font {
    .system(size: size, weight: weight)
  }
}

/// The plain card behind every home-screen widget.
struct CardBackground: View {
  var body: some View { VesporColor.surface }
}

/// A small capsule label: "IN CLASS", "NEXT UP · 12:00".
struct Pill: View {
  let text: String
  var systemImage: String?
  var tint: Color = VesporColor.ink

  var body: some View {
    HStack(spacing: 4) {
      if let systemImage { Image(systemName: systemImage).font(.system(size: 9, weight: .black)) }
      Text(text).font(WTheme.font(10, .heavy)).textCase(.uppercase).lineLimit(1)
    }
    .foregroundStyle(tint)
    .padding(.horizontal, 7)
    .padding(.vertical, 3)
    .background(VesporColor.raised, in: Capsule())
  }
}

extension Attendance.State {
  var widgetIcon: String {
    switch self {
    case .safe: return "checkmark.circle.fill"
    case .caution: return "exclamationmark.triangle.fill"
    case .critical: return "exclamationmark.octagon.fill"
    case .neutral: return "minus.circle.fill"
    }
  }

  var widgetColor: Color {
    switch self {
    case .safe: return VesporColor.safe
    case .caution: return VesporColor.caution
    case .critical: return VesporColor.critical
    case .neutral: return VesporColor.inkMuted
    }
  }

  var widgetLabel: String {
    switch self {
    case .safe: return "On track"
    case .caution: return "Close to the limit"
    case .critical: return "Below requirement"
    case .neutral: return "Nothing counted yet"
    }
  }
}

/// An attendance ring with the percentage inside.
struct Ring: View {
  let percentage: Double?
  let state: Attendance.State
  var lineWidth: CGFloat = 7
  var fontSize: CGFloat = 15

  var body: some View {
    ZStack {
      Circle().stroke(VesporColor.line, lineWidth: lineWidth)
      Circle()
        .trim(from: 0, to: CGFloat(min(max((percentage ?? 0) / 100, 0), 1)))
        .stroke(state.widgetColor, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
        .rotationEffect(.degrees(-90))
      Text(percentage.map { "\(Int($0.rounded()))%" } ?? "—")
        .font(WTheme.font(fontSize, .heavy))
        .monospacedDigit()
        .contentTransition(.numericText(value: percentage ?? 0))
        .foregroundStyle(VesporColor.ink)
    }
  }
}

/// "Open Vespor to load today": shown before the first sync of the day.
struct StaleView: View {
  var compact = false

  var body: some View {
    VStack(alignment: .leading, spacing: 6) {
      Image(systemName: "arrow.clockwise.circle.fill")
        .font(.system(size: compact ? 20 : 26, weight: .bold))
        .foregroundStyle(VesporColor.inkMuted)
      Spacer(minLength: 0)
      Text("Open Vespor")
        .font(WTheme.font(compact ? 14 : 17, .heavy)).foregroundStyle(VesporColor.ink)
      Text("to load today")
        .font(WTheme.font(12, .semibold)).foregroundStyle(VesporColor.inkMuted)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
  }
}

/// A ring that fills as a class runs. In a widget it is a live, self-updating
/// progress view; rendered in the app (the Debug gallery) it is drawn at the
/// current progress, because outside WidgetKit the live view shows a spinner.
struct ClassRing: View {
  let start: Date
  let end: Date
  var staticRender = false
  var lineWidth: CGFloat = 3

  var body: some View {
    if staticRender {
      let total = max(end.timeIntervalSince(start), 1)
      let done = min(max(Date().timeIntervalSince(start) / total, 0), 1)
      ZStack {
        Circle().stroke(.primary.opacity(0.22), lineWidth: lineWidth)
        Circle().trim(from: 0, to: done)
          .stroke(.primary, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
          .rotationEffect(.degrees(-90))
      }
      .padding(lineWidth / 2)
    } else {
      ProgressView(timerInterval: start...end, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
        .progressViewStyle(.circular)
    }
  }
}

/// A bar that fills as a class runs: live in a widget, drawn at the current
/// progress when rendered in the app.
struct ClassBar: View {
  let start: Date
  let end: Date
  var staticRender = false
  var tint: Color = VesporColor.ink

  var body: some View {
    if staticRender {
      let total = max(end.timeIntervalSince(start), 1)
      let done = min(max(Date().timeIntervalSince(start) / total, 0), 1)
      GeometryReader { geo in
        ZStack(alignment: .leading) {
          Capsule().fill(tint.opacity(0.18))
          Capsule().fill(tint).frame(width: geo.size.width * done)
        }
      }
      .frame(height: 4)
    } else {
      ProgressView(timerInterval: start...end, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
        .tint(tint)
    }
  }
}
