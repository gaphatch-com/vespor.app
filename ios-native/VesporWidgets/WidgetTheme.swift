import SwiftUI
import WidgetKit

// The app's design at widget size (docs/design/DESIGN.md): the same tokens in
// light and dark, attendance as a bar with a notch at the requirement, and
// gold only on what is happening now.

enum WTheme {
  static func font(_ size: CGFloat, _ weight: Font.Weight = .bold) -> Font {
    .system(size: size, weight: weight)
  }
}

/// The plain card behind every home-screen widget.
struct CardBackground: View {
  var body: some View { VesporColor.surface }
}

/// The quiet line above a widget's content.
struct Heading: View {
  let text: String
  var tint: Color = VesporColor.inkMuted

  var body: some View {
    Text(text).font(WTheme.font(12, .semibold)).foregroundStyle(tint).lineLimit(1)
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
}

/// The app's attendance bar: filled to the percentage, notched at the
/// requirement.
struct Bar: View {
  let subject: WidgetSubject
  var height: CGFloat = 8

  var body: some View {
    GeometryReader { geo in
      ZStack(alignment: .leading) {
        Capsule().fill(VesporColor.raised)
        if let p = subject.percentage, p > 0 {
          Capsule().fill(subject.state.widgetColor).frame(width: max(height, geo.size.width * min(p, 100) / 100))
        }
        if let required = subject.required, required > 0 {
          RoundedRectangle(cornerRadius: 1).fill(VesporColor.ink)
            .frame(width: 2.5, height: height + 5)
            .overlay(RoundedRectangle(cornerRadius: 1).stroke(VesporColor.surface, lineWidth: 1))
            .offset(x: min(max(geo.size.width * required / 100 - 1.25, 0), geo.size.width - 2.5))
        }
      }
      .frame(maxHeight: .infinity)
    }
    .frame(height: height + 5)
    .accessibilityHidden(true)
  }
}

/// Name, percentage and bar on two lines.
struct SubjectLine: View {
  let subject: WidgetSubject

  var body: some View {
    VStack(spacing: 3) {
      HStack(spacing: 4) {
        if subject.state == .critical || subject.state == .caution {
          Image(systemName: subject.state.widgetIcon).font(.system(size: 10, weight: .bold)).foregroundStyle(subject.state.widgetColor)
        }
        Text(subject.name).lineLimit(1)
        Spacer(minLength: 4)
        Text(subject.percentText).monospacedDigit()
      }
      .font(WTheme.font(13, .semibold))
      .foregroundStyle(VesporColor.ink)
      Bar(subject: subject, height: 6)
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(subject.name), \(subject.percentText), \(subject.margin)")
  }
}

extension WidgetSubject {
  /// Rounded down, as in the app: 74.9% is not 75%.
  var percentText: String { percentage.map { "\(Int($0.rounded(.down)))%" } ?? "—" }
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
        .font(WTheme.font(compact ? 14 : 17, .bold)).foregroundStyle(VesporColor.ink)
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
