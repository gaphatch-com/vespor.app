import SwiftUI

/// Attendance as a bar with a notch at the college's requirement: the filled
/// part past the notch is what the student can spend. Used wherever
/// attendance appears, so it only has to be learned once.
struct AttendanceBar: View {
  let percentage: Double?
  let required: Double?
  let state: Attendance.State
  /// Where the bar would land, for "what if I skip".
  var projected: Double?
  var height: CGFloat = 10

  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  var body: some View {
    GeometryReader { geo in
      let width = geo.size.width
      ZStack(alignment: .leading) {
        Capsule().fill(VesporColor.raised)
        if let percentage {
          Capsule()
            .fill(state.color.opacity(projected == nil ? 1 : 0.35))
            .frame(width: length(percentage, in: width))
        }
        if let projected {
          Capsule().fill(state.color).frame(width: length(projected, in: width))
        }
        if let required, required > 0 {
          RoundedRectangle(cornerRadius: 1.5)
            .fill(VesporColor.ink)
            .frame(width: 3, height: height + 8)
            .overlay(RoundedRectangle(cornerRadius: 1.5).stroke(VesporColor.bg, lineWidth: 1.5))
            .offset(x: min(max(width * required / 100 - 1.5, 0), width - 3))
        }
      }
      .frame(maxHeight: .infinity)
      .animation(VesporMotion.decorative(VesporMotion.fill, reduceMotion: reduceMotion), value: percentage)
      .animation(VesporMotion.decorative(VesporMotion.fill, reduceMotion: reduceMotion), value: projected)
    }
    .frame(height: height + 8)
    .accessibilityHidden(true) // the words beside it say the same
  }

  private func length(_ value: Double, in width: CGFloat) -> CGFloat {
    value <= 0 ? 0 : max(height, width * min(value, 100) / 100)
  }
}

/// A subject's attendance in a list: the name and percentage, the bar, and
/// the margin in words.
struct AttendanceLine: View {
  let name: String
  let percentage: Double?
  let required: Double?
  let state: Attendance.State
  let sentence: String

  var body: some View {
    VStack(alignment: .leading, spacing: VesporSpace.sm) {
      HStack(alignment: .firstTextBaseline, spacing: VesporSpace.md) {
        Text(name).vesporFont(.heading).multilineTextAlignment(.leading)
        Spacer(minLength: 0)
        Text(Self.short(percentage)).vesporFont(.heading).monospacedDigit()
      }
      .foregroundStyle(VesporColor.ink)
      AttendanceBar(percentage: percentage, required: required, state: state)
      StateLabel(state: state, text: sentence)
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(name). \(Self.short(percentage)) attendance. \(state.label). \(sentence)")
  }

  /// Lists round to whole percents; the subject page has the exact figure.
  static func short(_ value: Double?) -> String {
    guard let value else { return "—" }
    return "\(Int(value.rounded(.down)))%"
  }
}

/// A state's icon and words together; colour never carries it alone.
struct StateLabel: View {
  let state: Attendance.State
  let text: String

  var body: some View {
    HStack(alignment: .firstTextBaseline, spacing: VesporSpace.xs) {
      Image(systemName: state.systemImage).imageScale(.small).accessibilityHidden(true)
      Text(text).multilineTextAlignment(.leading)
    }
    .vesporFont(.callout)
    .foregroundStyle(state == .safe || state == .neutral ? VesporColor.inkMuted : state.color)
  }
}

/// Rows on the page itself, parted by hairlines instead of a box around each.
struct Rows<Data: RandomAccessCollection, Row: View>: View where Data.Element: Identifiable {
  let data: Data
  var spacing: CGFloat = VesporSpace.lg
  @ViewBuilder let row: (Data.Element) -> Row

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      ForEach(Array(data.enumerated()), id: \.element.id) { i, item in
        if i > 0 { Rectangle().fill(VesporColor.line).frame(height: 1) }
        row(item).padding(.vertical, spacing).frame(maxWidth: .infinity, alignment: .leading)
      }
    }
  }
}

/// A row that leads somewhere: an icon, what it is, and its current value.
struct NavRow: View {
  let title: String
  let systemImage: String
  var detail: String?
  var value: String?
  var chevron = true

  @Environment(\.dynamicTypeSize) private var dynamicTypeSize

  var body: some View {
    HStack(spacing: VesporSpace.lg) {
      Image(systemName: systemImage)
        .font(.title3)
        .foregroundStyle(VesporColor.inkMuted)
        .frame(width: 28)
        .accessibilityHidden(true)
      VStack(alignment: .leading, spacing: 2) {
        Text(title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
        if let detail { Text(detail).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted) }
        if let value, dynamicTypeSize.isAccessibilitySize { valueText(value) }
      }
      .multilineTextAlignment(.leading)
      Spacer(minLength: 0)
      if let value, !dynamicTypeSize.isAccessibilitySize { valueText(value) }
      if chevron {
        Image(systemName: "chevron.right")
          .font(.footnote.weight(.semibold))
          .foregroundStyle(VesporColor.inkMuted)
          .accessibilityHidden(true)
      }
    }
    .frame(minHeight: 44)
    .contentShape(Rectangle())
    .accessibilityElement(children: .combine)
  }

  private func valueText(_ value: String) -> some View {
    Text(value).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
  }
}

enum DayMoment {
  case past, now, ahead, gap

  static func of(start: String, end: String, now: Date = AppClock.now, isToday: Bool = true) -> DayMoment {
    guard isToday else { return .ahead }
    if ClassClock.hasStarted(end, now: now) { return .past }
    return ClassClock.hasStarted(start, now: now) ? .now : .ahead
  }
}

/// One stop on the day's timeline: the time, a dot on the line, and what
/// happens. Gold only when it is happening now.
struct TimelineStop<Content: View>: View {
  let start: String
  let end: String
  let moment: DayMoment
  var isFirst = false
  var isLast = false
  @ViewBuilder let content: Content

  @ScaledMetric(relativeTo: .subheadline) private var timeWidth: CGFloat = 50
  @Environment(\.dynamicTypeSize) private var dynamicTypeSize

  var body: some View {
    HStack(alignment: .top, spacing: VesporSpace.md) {
      if !dynamicTypeSize.isAccessibilitySize {
        VStack(alignment: .trailing, spacing: 2) {
          Text(start).vesporFont(.callout, weight: .bold)
            .foregroundStyle(moment == .now ? VesporColor.accent : moment == .ahead ? VesporColor.ink : VesporColor.inkMuted)
          if moment != .gap { Text(end).vesporFont(.caption).foregroundStyle(VesporColor.inkMuted) }
        }
        .monospacedDigit()
        .frame(width: timeWidth, alignment: .trailing)
      }
      VStack(spacing: 0) {
        line.opacity(isFirst ? 0 : 1).frame(height: 5)
        dot
        line.opacity(isLast ? 0 : 1).frame(maxHeight: .infinity)
      }
      .frame(width: 12)
      .accessibilityHidden(true)
      VStack(alignment: .leading, spacing: VesporSpace.xs) {
        if dynamicTypeSize.isAccessibilitySize {
          Text("\(start) to \(end)").vesporFont(.callout, weight: .bold)
            .foregroundStyle(moment == .now ? VesporColor.accent : VesporColor.inkMuted)
        }
        content
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      .padding(.bottom, isLast ? 0 : VesporSpace.xl)
    }
    .fixedSize(horizontal: false, vertical: true)
  }

  private var line: some View { Rectangle().fill(VesporColor.line).frame(width: 2) }

  @ViewBuilder private var dot: some View {
    switch moment {
    case .now: Circle().fill(VesporColor.accent).frame(width: 12, height: 12)
    case .ahead: Circle().strokeBorder(VesporColor.controlBorder, lineWidth: 2).frame(width: 10, height: 10)
    case .past: Circle().fill(VesporColor.controlBorder).frame(width: 8, height: 8)
    case .gap: Circle().fill(VesporColor.line).frame(width: 6, height: 6)
    }
  }
}

/// The page background, gutters and rhythm every scrolling screen shares.
struct Page<Content: View>: View {
  var spacing: CGFloat = VesporSpace.xxl
  @ViewBuilder let content: Content

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: spacing) { content }
        .padding(.horizontal, VesporSpace.gutter)
        .padding(.top, VesporSpace.sm)
        .padding(.bottom, VesporSpace.xxxl)
        .frame(maxWidth: .infinity, alignment: .leading)
    }
    .scrollDismissesKeyboard(.interactively)
    // Pages without a bar would otherwise scroll their text under the clock.
    .overlay(alignment: .top) { VesporColor.bg.frame(height: 0).background(VesporColor.bg.ignoresSafeArea(edges: .top)) }
    .background(VesporColor.bg)
  }
}

/// A figure with a plain caption under it.
struct Figure: View {
  let value: String
  let caption: String

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      Text(value).vesporFont(.title, weight: .heavy).monospacedDigit().foregroundStyle(VesporColor.ink)
      Text(caption).vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
    }
    .accessibilityElement(children: .combine)
  }
}
