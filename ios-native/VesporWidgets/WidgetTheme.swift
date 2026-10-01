import SwiftUI
import WidgetKit

// Shared look for every Vespor widget: Mint colours, rounded type, soft
// gradient cards with drifting circles, and state colours that never stand
// alone (each comes with an icon or words).

enum WTheme {
  static let mintTop = Color(hex: 0x5FE0AC)
  static let mintBottom = Color(hex: 0x2FBF87)
  static let butterTop = Color(hex: 0xFFE89A)
  static let butterBottom = Color(hex: 0xFFD25C)
  static let skyTop = Color(hex: 0xE4F5FD)
  static let paper = Color(hex: 0xF6FCF9)
  static let ink = Color(hex: 0x12261E)
  static let inkSoft = Color(hex: 0x12261E).opacity(0.68)

  static func font(_ size: CGFloat, _ weight: Font.Weight = .bold) -> Font {
    .system(size: size, weight: weight, design: .rounded)
  }
}

private extension Color {
  init(hex: UInt32) {
    self.init(
      red: Double((hex >> 16) & 0xFF) / 255,
      green: Double((hex >> 8) & 0xFF) / 255,
      blue: Double(hex & 0xFF) / 255
    )
  }
}

/// A gradient card background with two soft circles for depth.
struct CardBackground: View {
  enum Style { case mint, butter, paper, sky }
  let style: Style

  var body: some View {
    ZStack {
      LinearGradient(colors: colors, startPoint: .topLeading, endPoint: .bottomTrailing)
      GeometryReader { geo in
        Circle()
          .fill(.white.opacity(style == .paper ? 0.9 : 0.28))
          .frame(width: geo.size.width * 0.9)
          .offset(x: geo.size.width * 0.45, y: -geo.size.height * 0.45)
        Circle()
          .fill(accent.opacity(0.18))
          .frame(width: geo.size.width * 0.6)
          .offset(x: -geo.size.width * 0.25, y: geo.size.height * 0.62)
      }
    }
  }

  private var colors: [Color] {
    switch style {
    case .mint: return [WTheme.mintTop, WTheme.mintBottom]
    case .butter: return [WTheme.butterTop, WTheme.butterBottom]
    case .paper: return [.white, WTheme.paper]
    case .sky: return [.white, WTheme.skyTop]
    }
  }

  private var accent: Color {
    switch style {
    case .mint: return .white
    case .butter: return .white
    case .paper: return VesporColor.mint
    case .sky: return VesporColor.sky
    }
  }
}

/// A small capsule label: "IN CLASS", "NEXT UP · 12:00".
struct Pill: View {
  let text: String
  var systemImage: String?
  var tint: Color = WTheme.ink

  var body: some View {
    HStack(spacing: 4) {
      if let systemImage { Image(systemName: systemImage).font(.system(size: 9, weight: .black)) }
      Text(text).font(WTheme.font(10, .heavy)).textCase(.uppercase).lineLimit(1)
    }
    .foregroundStyle(tint)
    .padding(.horizontal, 7)
    .padding(.vertical, 3)
    .background(.white.opacity(0.62), in: Capsule())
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
    case .safe: return VesporColor.mint
    case .caution: return Color(red: 0.95, green: 0.68, blue: 0.1)
    case .critical: return VesporColor.coral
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
      Circle().stroke(state.widgetColor.opacity(0.18), lineWidth: lineWidth)
      Circle()
        .trim(from: 0, to: CGFloat(min(max((percentage ?? 0) / 100, 0), 1)))
        .stroke(state.widgetColor, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
        .rotationEffect(.degrees(-90))
      Text(percentage.map { "\(Int($0.rounded()))%" } ?? "—")
        .font(WTheme.font(fontSize, .heavy))
        .monospacedDigit()
        .contentTransition(.numericText(value: percentage ?? 0))
        .foregroundStyle(WTheme.ink)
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
        .foregroundStyle(VesporColor.mintDeep)
      Spacer(minLength: 0)
      Text("Open Vespor")
        .font(WTheme.font(compact ? 14 : 17, .heavy)).foregroundStyle(WTheme.ink)
      Text("to load today")
        .font(WTheme.font(12, .semibold)).foregroundStyle(WTheme.inkSoft)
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
  var tint: Color = WTheme.ink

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
