import ActivityKit
import SwiftUI
import WidgetKit

@main
struct VesporWidgetsBundle: WidgetBundle {
  var body: some Widget {
    TodayWidget()
    ClassLiveActivity()
  }
}

// MARK: - Timeline

struct TodayEntry: TimelineEntry {
  let date: Date
  let model: WidgetEntryModel
}

struct TodayProvider: TimelineProvider {
  func placeholder(in context: Context) -> TodayEntry {
    TodayEntry(date: .now, model: Sample.model)
  }

  func getSnapshot(in context: Context, completion: @escaping (TodayEntry) -> Void) {
    if context.isPreview {
      completion(placeholder(in: context))
      return
    }
    let model = WidgetTimeline.entries(snapshot: WidgetSnapshotStore.load(), now: AppClock.now).first ?? Sample.model
    completion(TodayEntry(date: .now, model: model))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<TodayEntry>) -> Void) {
    let now = AppClock.now
    let entries = WidgetTimeline.entries(snapshot: WidgetSnapshotStore.load(), now: now)
      .map { TodayEntry(date: $0.date, model: $0) }
    completion(Timeline(entries: entries, policy: .after(WidgetTimeline.refreshDate(after: now))))
  }
}

// MARK: - Today widget

struct TodayWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "VesporToday", provider: TodayProvider()) { entry in
      TodayWidgetView(entry: entry)
        .widgetURL(URL(string: "vespor://today"))
    }
    .configurationDisplayName("Today")
    .description("Your next class, what's left today and where your attendance stands.")
    .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryCircular, .accessoryInline])
  }
}

struct TodayWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: TodayEntry

  var body: some View {
    switch family {
    case .systemSmall: SmallView(model: entry.model).containerBackground(for: .widget) { Background() }
    case .systemMedium: MediumView(model: entry.model).containerBackground(for: .widget) { Background() }
    case .accessoryRectangular: RectangularView(model: entry.model).containerBackground(for: .widget) { Color.clear }
    case .accessoryCircular: CircularView(model: entry.model).containerBackground(for: .widget) { Color.clear }
    default: InlineView(model: entry.model).containerBackground(for: .widget) { Color.clear }
    }
  }
}

private struct Background: View {
  var body: some View {
    LinearGradient(
      colors: [VesporColor.surface, VesporColor.bg],
      startPoint: .top, endPoint: .bottom
    )
  }
}

private let rounded = Font.Design.rounded

private struct Label2: View {
  let text: String
  var color: Color = VesporColor.mintDeep
  var body: some View {
    Text(text).font(.system(size: 11, weight: .heavy, design: rounded)).foregroundStyle(color).textCase(.uppercase)
  }
}

private struct SmallView: View {
  let model: WidgetEntryModel

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      if model.isStale {
        Label2(text: "Vespor")
        Spacer()
        Text("Open Vespor to load today")
          .font(.system(size: 15, weight: .bold, design: rounded))
          .foregroundStyle(VesporColor.ink)
      } else if let now = model.current {
        Label2(text: "Now · until \(now.endTime)")
        Text(now.subject).font(.system(size: 19, weight: .heavy, design: rounded)).foregroundStyle(VesporColor.ink).lineLimit(2)
        if let room = now.room { Text(room).font(.system(size: 13, weight: .semibold, design: rounded)).foregroundStyle(VesporColor.inkMuted) }
        Spacer(minLength: 0)
        footer
      } else if let next = model.next {
        Label2(text: "Next · \(next.startTime)")
        Text(next.subject).font(.system(size: 19, weight: .heavy, design: rounded)).foregroundStyle(VesporColor.ink).lineLimit(2)
        if let room = next.room { Text(room).font(.system(size: 13, weight: .semibold, design: rounded)).foregroundStyle(VesporColor.inkMuted) }
        Spacer(minLength: 0)
        footer
      } else {
        Label2(text: "Today")
        Spacer()
        Image(systemName: "checkmark.seal.fill").font(.title2).foregroundStyle(VesporColor.mint)
        Text(model.total == 0 ? "No classes today" : "All done for today")
          .font(.system(size: 15, weight: .bold, design: rounded)).foregroundStyle(VesporColor.ink)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }

  private var footer: some View {
    Text("\(model.total - model.done) of \(model.total) left today")
      .font(.system(size: 11, weight: .bold, design: rounded))
      .padding(.horizontal, 8).padding(.vertical, 4)
      .background(VesporColor.mint.opacity(0.18), in: Capsule())
      .foregroundStyle(VesporColor.mintDeep)
  }
}

private struct MediumView: View {
  let model: WidgetEntryModel

  var body: some View {
    if model.isStale {
      SmallView(model: model)
    } else {
      HStack(alignment: .top, spacing: 14) {
        SmallView(model: model)
        VStack(alignment: .leading, spacing: 6) {
          Label2(text: "Coming up", color: VesporColor.inkMuted)
          ForEach(model.remaining.filter { $0.id != model.current?.id && $0.id != model.next?.id }.prefix(2)) { c in
            HStack(spacing: 6) {
              Text(c.startTime).font(.system(size: 12, weight: .heavy, design: rounded)).monospacedDigit()
              Text(c.subject).font(.system(size: 12, weight: .semibold, design: rounded)).lineLimit(1)
            }
            .foregroundStyle(VesporColor.ink)
          }
          Spacer(minLength: 0)
          if let margin = model.margins.first {
            HStack(alignment: .top, spacing: 6) {
              Image(systemName: margin.state.widgetIcon).foregroundStyle(margin.state.widgetColor)
              VStack(alignment: .leading, spacing: 1) {
                Text(margin.subject).font(.system(size: 12, weight: .heavy, design: rounded)).foregroundStyle(VesporColor.ink).lineLimit(1)
                Text(margin.sentence).font(.system(size: 11, weight: .medium, design: rounded)).foregroundStyle(VesporColor.inkMuted).lineLimit(2)
              }
            }
          }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
      }
    }
  }
}

private struct RectangularView: View {
  let model: WidgetEntryModel

  var body: some View {
    VStack(alignment: .leading, spacing: 1) {
      if model.isStale {
        Text("Vespor").font(.headline)
        Text("Open the app to load today").font(.caption)
      } else if let now = model.current {
        Text("Now · \(now.subject)").font(.headline).lineLimit(1)
        Text("Ends \(now.endTime)\(now.room.map { " · \($0)" } ?? "")").font(.caption)
      } else if let next = model.next {
        Text("\(next.startTime) · \(next.subject)").font(.headline).lineLimit(1)
        Text("\(next.room ?? "Next class") · \(model.total - model.done) left today").font(.caption)
      } else {
        Text("Classes done").font(.headline)
        Text(model.total == 0 ? "No classes today" : "\(model.total) of \(model.total) finished").font(.caption)
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .widgetAccentable()
  }
}

private struct CircularView: View {
  let model: WidgetEntryModel

  var body: some View {
    Gauge(value: model.progress) {
      Image(systemName: "book.closed")
    } currentValueLabel: {
      Text(model.isStale ? "–" : "\(model.total - model.done)")
        .font(.system(size: 18, weight: .heavy, design: rounded))
    }
    .gaugeStyle(.accessoryCircularCapacity)
    .accessibilityLabel(model.isStale ? "Open Vespor" : "\(model.total - model.done) classes left today")
  }
}

private struct InlineView: View {
  let model: WidgetEntryModel

  var body: some View {
    if let next = model.current ?? model.next {
      Text("\(model.current == nil ? next.startTime : "Now") · \(next.subject)")
    } else {
      Text(model.isStale ? "Open Vespor" : "No more classes today")
    }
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
    case .caution: return VesporColor.butter
    case .critical: return VesporColor.coral
    case .neutral: return VesporColor.inkMuted
    }
  }
}

private enum Sample {
  static let model = WidgetEntryModel(
    date: .now,
    current: nil,
    next: WidgetToday.ClassItem(id: "s", startTime: "12:00", endTime: "13:00", subject: "Mathematics III", subjectId: "m", room: "LH-1"),
    remaining: [],
    done: 2, total: 4,
    margins: [WidgetToday.Margin(subject: "Data Structures", sentence: "1 class to spare", state: .safe)],
    tasks: [],
    isStale: false
  )
}

// MARK: - Live Activity

struct ClassLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: ClassActivityAttributes.self) { context in
      LockScreenClassView(context: context)
        .activityBackgroundTint(VesporColor.surface)
        .activitySystemActionForegroundColor(VesporColor.ink)
        .widgetURL(URL(string: "vespor://subject/\(context.attributes.subjectId)"))
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          VStack(alignment: .leading, spacing: 2) {
            Text(context.state.phase == .live ? "IN CLASS" : "NEXT CLASS")
              .font(.system(size: 11, weight: .heavy, design: rounded)).foregroundStyle(VesporColor.mint)
            Text(context.attributes.subject).font(.system(size: 16, weight: .heavy, design: rounded)).lineLimit(1)
          }
        }
        DynamicIslandExpandedRegion(.trailing) {
          VStack(alignment: .trailing, spacing: 2) {
            Text(context.state.phase == .live ? "Ends in" : "Starts in")
              .font(.system(size: 11, weight: .bold, design: rounded)).foregroundStyle(.secondary)
            ClassTimer(state: context.state).font(.system(size: 16, weight: .heavy, design: rounded))
          }
        }
        DynamicIslandExpandedRegion(.bottom) {
          VStack(alignment: .leading, spacing: 6) {
            if let room = context.attributes.room {
              Label(room, systemImage: "mappin.and.ellipse").font(.system(size: 13, weight: .semibold, design: rounded))
            }
            ClassProgress(state: context.state)
          }
        }
      } compactLeading: {
        Image(systemName: context.state.phase == .live ? "book.fill" : "clock.fill").foregroundStyle(VesporColor.mint)
      } compactTrailing: {
        ClassTimer(state: context.state).font(.system(size: 14, weight: .heavy, design: rounded)).frame(maxWidth: 52)
      } minimal: {
        Image(systemName: "book.fill").foregroundStyle(VesporColor.mint)
      }
      .widgetURL(URL(string: "vespor://subject/\(context.attributes.subjectId)"))
      .keylineTint(VesporColor.mint)
    }
  }
}

private struct ClassTimer: View {
  let state: ClassActivityAttributes.ContentState

  var body: some View {
    let target = state.phase == .live ? state.end : state.start
    Text(timerInterval: Date.now...max(target, Date.now), countsDown: true)
      .monospacedDigit()
      .multilineTextAlignment(.trailing)
  }
}

private struct ClassProgress: View {
  let state: ClassActivityAttributes.ContentState

  var body: some View {
    if state.phase == .live {
      ProgressView(timerInterval: state.start...state.end, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
        .tint(VesporColor.mint)
    } else {
      ProgressView(value: 0).tint(VesporColor.mint)
    }
  }
}

private struct LockScreenClassView: View {
  let context: ActivityViewContext<ClassActivityAttributes>

  var body: some View {
    HStack(alignment: .center, spacing: 14) {
      ZStack {
        Circle().fill(VesporColor.mint.opacity(0.18))
        Image(systemName: context.state.phase == .live ? "book.fill" : "clock.fill")
          .font(.system(size: 20, weight: .bold)).foregroundStyle(VesporColor.mintDeep)
      }
      .frame(width: 46, height: 46)

      VStack(alignment: .leading, spacing: 3) {
        Text(context.state.phase == .live ? "IN CLASS NOW" : "NEXT CLASS")
          .font(.system(size: 11, weight: .heavy, design: rounded)).foregroundStyle(VesporColor.mintDeep)
        Text(context.attributes.subject)
          .font(.system(size: 18, weight: .heavy, design: rounded)).foregroundStyle(VesporColor.ink).lineLimit(1)
        Text(times + (context.attributes.room.map { " · \($0)" } ?? ""))
          .font(.system(size: 13, weight: .semibold, design: rounded)).foregroundStyle(VesporColor.inkMuted)
        ClassProgress(state: context.state).padding(.top, 2)
      }

      VStack(alignment: .trailing, spacing: 2) {
        Text(context.state.phase == .live ? "Ends in" : "Starts in")
          .font(.system(size: 11, weight: .bold, design: rounded)).foregroundStyle(VesporColor.inkMuted)
        ClassTimer(state: context.state)
          .font(.system(size: 22, weight: .heavy, design: rounded)).foregroundStyle(VesporColor.ink)
          .frame(width: 84, alignment: .trailing)
      }
    }
    .padding(16)
  }

  private var times: String {
    let f = Date.FormatStyle.dateTime.hour(.twoDigits(amPM: .omitted)).minute(.twoDigits)
    return "\(context.state.start.formatted(f))–\(context.state.end.formatted(f))"
  }
}
