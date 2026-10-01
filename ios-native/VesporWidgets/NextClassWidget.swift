import SwiftUI
import WidgetKit

/// The class in progress or the next one, with a live countdown and a bar
/// that fills as the class runs. Home screen and lock screen.
struct NextClassWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "VesporNextClass", provider: DayProvider()) { entry in
      NextClassView(entry: entry).widgetURL(URL(string: "vespor://today"))
    }
    .configurationDisplayName("Next class")
    .description("A live countdown to your next class, and how long is left in this one.")
    .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryCircular, .accessoryInline])
  }
}

private enum Phase {
  case live(WidgetToday.ClassItem), upcoming(WidgetToday.ClassItem), done, stale

  init(_ model: WidgetEntryModel) {
    if model.isStale { self = .stale }
    else if let c = model.current { self = .live(c) }
    else if let n = model.next { self = .upcoming(n) }
    else { self = .done }
  }
}

struct NextClassView: View {
  @Environment(\.widgetFamily) private var environmentFamily
  let entry: DayEntry
  /// Set when rendered outside WidgetKit (the Debug widget gallery).
  var familyOverride: WidgetFamily?

  private var family: WidgetFamily { familyOverride ?? environmentFamily }

  var body: some View {
    switch family {
    case .systemMedium: medium
    case .accessoryRectangular: rectangular.containerBackground(for: .widget) { Color.clear }
    case .accessoryCircular: circular.containerBackground(for: .widget) { Color.clear }
    case .accessoryInline: inline.containerBackground(for: .widget) { Color.clear }
    default: small
    }
  }

  private var phase: Phase { Phase(entry.model) }

  private var cardStyle: CardBackground.Style {
    switch phase {
    case .live: return .mint
    case .upcoming: return .butter
    case .done, .stale: return .paper
    }
  }

  // MARK: Home screen

  private var small: some View {
    Hero(entry: entry, phase: phase, staticRender: familyOverride != nil)
      .containerBackground(for: .widget) { CardBackground(style: cardStyle) }
  }

  private var medium: some View {
    HStack(spacing: 14) {
      Hero(entry: entry, phase: phase, staticRender: familyOverride != nil)
      DayRail(entry: entry)
        .padding(10)
        .background(.white.opacity(0.72), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
    }
    .containerBackground(for: .widget) { CardBackground(style: cardStyle) }
  }

  // MARK: Lock screen

  @ViewBuilder private var rectangular: some View {
    switch phase {
    case let .live(c):
      VStack(alignment: .leading, spacing: 2) {
        Text("NOW · \(c.subject)").font(WTheme.font(14, .heavy)).lineLimit(1)
        if let start = entry.realDate(c.startTime), let end = entry.realDate(c.endTime) {
          HStack(spacing: 4) {
            Text(timerInterval: Date.now...max(end, .now), countsDown: true).monospacedDigit()
            Text("left")
          }
          .font(WTheme.font(12, .semibold))
          ClassBar(start: start, end: end, staticRender: familyOverride != nil, tint: familyOverride != nil ? .white : .primary)
        }
      }
      .widgetAccentable()
    case let .upcoming(c):
      VStack(alignment: .leading, spacing: 2) {
        Text("\(c.startTime) · \(c.subject)").font(WTheme.font(14, .heavy)).lineLimit(1)
        if let start = entry.realDate(c.startTime) {
          HStack(spacing: 4) {
            Text("in")
            Text(timerInterval: Date.now...max(start, .now), countsDown: true).monospacedDigit()
            if let room = c.room { Text("· \(room)") }
          }
          .font(WTheme.font(12, .semibold))
        }
        Text("\(entry.model.total - entry.model.done) classes left today").font(WTheme.font(11, .medium))
      }
      .widgetAccentable()
    case .done:
      VStack(alignment: .leading, spacing: 2) {
        Label("Classes done", systemImage: "sparkles").font(WTheme.font(14, .heavy))
        Text(entry.model.total == 0 ? "No classes today" : "\(entry.model.total) of \(entry.model.total) finished").font(WTheme.font(12, .semibold))
      }
    case .stale:
      Text("Open Vespor to load today").font(WTheme.font(13, .bold))
    }
  }

  @ViewBuilder private var circular: some View {
    switch phase {
    case let .live(c):
      if let start = entry.realDate(c.startTime), let end = entry.realDate(c.endTime) {
        ZStack {
          AccessoryWidgetBackground()
          ClassRing(start: start, end: end, staticRender: familyOverride != nil, lineWidth: 5)
            .padding(4)
          Image(systemName: "book.fill").font(.system(size: 16, weight: .bold))
        }
        .widgetAccentable()
      }
    case let .upcoming(c):
      ZStack {
        AccessoryWidgetBackground()
        VStack(spacing: 0) {
          Image(systemName: "clock.fill").font(.system(size: 11, weight: .bold))
          Text(c.startTime).font(WTheme.font(13, .heavy)).minimumScaleFactor(0.7)
        }
      }
      .widgetAccentable()
    case .done, .stale:
      Gauge(value: entry.model.progress) {
        Image(systemName: "book.closed")
      } currentValueLabel: {
        Image(systemName: entry.model.isStale ? "arrow.clockwise" : "checkmark")
      }
      .gaugeStyle(.accessoryCircularCapacity)
    }
  }

  @ViewBuilder private var inline: some View {
    switch phase {
    case let .live(c): Text("Now · \(c.subject) until \(c.endTime)")
    case let .upcoming(c): Text("\(c.startTime) · \(c.subject)")
    case .done: Text("No more classes today")
    case .stale: Text("Open Vespor")
    }
  }
}

/// The big card: phase, subject, room, countdown and progress.
private struct Hero: View {
  let entry: DayEntry
  let phase: Phase
  var staticRender = false

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      switch phase {
      case let .live(c):
        Pill(text: "In class", systemImage: "circle.fill", tint: VesporColor.mintDeep)
        title(c)
        Spacer(minLength: 2)
        if let start = entry.realDate(c.startTime), let end = entry.realDate(c.endTime) {
          Text(timerInterval: Date.now...max(end, .now), countsDown: true)
            .font(WTheme.font(24, .heavy)).monospacedDigit().foregroundStyle(WTheme.ink)
          ClassBar(start: start, end: end, staticRender: staticRender)
        }
      case let .upcoming(c):
        Pill(text: "Next · \(c.startTime)", systemImage: "clock.fill")
        title(c)
        Spacer(minLength: 2)
        if let start = entry.realDate(c.startTime) {
          HStack(alignment: .firstTextBaseline, spacing: 4) {
            Text("in").font(WTheme.font(13, .bold)).foregroundStyle(WTheme.inkSoft)
            Text(timerInterval: Date.now...max(start, .now), countsDown: true)
              .font(WTheme.font(24, .heavy)).monospacedDigit().foregroundStyle(WTheme.ink)
          }
        }
        Text("\(entry.model.done) of \(entry.model.total) done today")
          .font(WTheme.font(11, .bold)).foregroundStyle(WTheme.inkSoft)
          .contentTransition(.numericText(value: Double(entry.model.done)))
      case .done:
        Pill(text: "Today", systemImage: "sparkles", tint: VesporColor.mintDeep)
        Spacer(minLength: 0)
        Image(systemName: "checkmark.seal.fill").font(.system(size: 30, weight: .bold)).foregroundStyle(VesporColor.mint)
        Text(entry.model.total == 0 ? "No classes today" : "Classes done.")
          .font(WTheme.font(17, .heavy)).foregroundStyle(WTheme.ink)
        Text(entry.model.total == 0 ? "Enjoy the free day." : "Nice work.")
          .font(WTheme.font(12, .semibold)).foregroundStyle(WTheme.inkSoft)
      case .stale:
        StaleView()
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }

  private func title(_ c: WidgetToday.ClassItem) -> some View {
    VStack(alignment: .leading, spacing: 2) {
      Text(c.subject)
        .font(WTheme.font(19, .heavy)).foregroundStyle(WTheme.ink)
        .lineLimit(2).minimumScaleFactor(0.8)
        .id(c.id)
        .transition(.push(from: .bottom))
      if let room = c.room {
        Label(room, systemImage: "mappin.and.ellipse")
          .font(WTheme.font(12, .bold)).foregroundStyle(WTheme.inkSoft)
      }
    }
  }
}

/// What's left today, as a rail of dots: done, now, later.
private struct DayRail: View {
  let entry: DayEntry

  var body: some View {
    let classes = classesForRail
    VStack(alignment: .leading, spacing: 7) {
      HStack {
        Text("TODAY").font(WTheme.font(10, .heavy)).foregroundStyle(VesporColor.mintDeep)
        Spacer()
        Text("\(entry.model.done)/\(entry.model.total)")
          .font(WTheme.font(10, .heavy)).foregroundStyle(WTheme.inkSoft)
          .contentTransition(.numericText(value: Double(entry.model.done)))
      }
      ForEach(classes, id: \.item.id) { row in
        HStack(spacing: 7) {
          Circle()
            .fill(row.isDone ? VesporColor.mint : row.isNow ? WTheme.ink : Color.clear)
            .overlay(Circle().stroke(row.isDone ? VesporColor.mint : WTheme.ink.opacity(0.35), lineWidth: 1.5))
            .frame(width: 8, height: 8)
          Text(row.item.startTime).font(WTheme.font(11, .heavy)).monospacedDigit()
            .foregroundStyle(row.isDone ? WTheme.inkSoft : WTheme.ink)
          Text(row.item.subject).font(WTheme.font(11, row.isNow ? .heavy : .semibold)).lineLimit(1)
            .foregroundStyle(row.isDone ? WTheme.inkSoft : WTheme.ink)
        }
      }
      Spacer(minLength: 0)
    }
  }

  private struct Row { let item: WidgetToday.ClassItem; let isDone: Bool; let isNow: Bool }

  private var classesForRail: [Row] {
    let remainingIds = Set(entry.model.remaining.map(\.id))
    let all = WidgetSnapshotStore.load()?.today.classes ?? (entry.model.remaining)
    return all.prefix(4).map {
      Row(item: $0, isDone: !remainingIds.contains($0.id), isNow: $0.id == entry.model.current?.id)
    }
  }
}
