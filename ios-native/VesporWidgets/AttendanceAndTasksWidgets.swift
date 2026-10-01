import SwiftUI
import WidgetKit

// MARK: - Attendance

/// Rings for the subjects that need attention, tightest first.
struct AttendanceWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "VesporAttendance", provider: DayProvider()) { entry in
      AttendanceView(entry: entry).widgetURL(URL(string: "vespor://today"))
    }
    .configurationDisplayName("Attendance")
    .description("Your attendance rings and how many classes you can spare.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

struct AttendanceView: View {
  @Environment(\.widgetFamily) private var environmentFamily
  let entry: DayEntry
  /// Set when rendered outside WidgetKit (the Debug widget gallery).
  var familyOverride: WidgetFamily?

  private var family: WidgetFamily { familyOverride ?? environmentFamily }

  var body: some View {
    Group {
      if entry.subjects.isEmpty {
        VStack(alignment: .leading, spacing: 6) {
          Pill(text: "Attendance", systemImage: "chart.pie.fill", tint: VesporColor.mintDeep)
          Spacer(minLength: 0)
          Text("Mark a few classes")
            .font(WTheme.font(15, .heavy)).foregroundStyle(WTheme.ink)
          Text("Your rings show up here.")
            .font(WTheme.font(12, .semibold)).foregroundStyle(WTheme.inkSoft)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      } else if family == .systemMedium {
        medium
      } else {
        small
      }
    }
    .containerBackground(for: .widget) { CardBackground(style: .sky) }
  }

  private var small: some View {
    let s = entry.subjects[0]
    return VStack(alignment: .leading, spacing: 6) {
      HStack(alignment: .top) {
        Ring(percentage: s.percentage, state: s.state, lineWidth: 8, fontSize: 16)
          .frame(width: 64, height: 64)
        Spacer(minLength: 0)
        Image(systemName: s.state.widgetIcon).font(.system(size: 16, weight: .bold)).foregroundStyle(s.state.widgetColor)
      }
      Spacer(minLength: 0)
      Text(s.name).font(WTheme.font(15, .heavy)).foregroundStyle(WTheme.ink).lineLimit(1)
      Text(s.margin).font(WTheme.font(11, .semibold)).foregroundStyle(WTheme.inkSoft).lineLimit(2)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }

  private var medium: some View {
    VStack(alignment: .leading, spacing: 8) {
      HStack {
        Pill(text: "Attendance", systemImage: "chart.pie.fill", tint: VesporColor.mintDeep)
        Spacer()
        if let worst = entry.subjects.first, worst.state == .critical {
          Label("Needs you", systemImage: "exclamationmark.octagon.fill")
            .font(WTheme.font(11, .heavy)).foregroundStyle(VesporColor.coral)
        }
      }
      HStack(alignment: .top, spacing: 10) {
        ForEach(entry.subjects.prefix(3)) { s in
          VStack(spacing: 5) {
            Ring(percentage: s.percentage, state: s.state, lineWidth: 6, fontSize: 13)
              .frame(width: 54, height: 54)
            Text(s.name).font(WTheme.font(11, .heavy)).foregroundStyle(WTheme.ink).lineLimit(1)
            Label(s.state.widgetLabel, systemImage: s.state.widgetIcon)
              .labelStyle(.titleAndIcon)
              .font(WTheme.font(9, .bold)).foregroundStyle(s.state.widgetColor).lineLimit(1)
          }
          .frame(maxWidth: .infinity)
        }
      }
    }
  }
}

// MARK: - Due soon

/// What's due in the next day, with live "in 4 hr" countdowns.
struct DueSoonWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "VesporDueSoon", provider: DayProvider()) { entry in
      DueSoonView(entry: entry).widgetURL(URL(string: "vespor://today"))
    }
    .configurationDisplayName("Due soon")
    .description("Deadlines in the next day, overdue first.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

struct DueSoonView: View {
  @Environment(\.widgetFamily) private var environmentFamily
  let entry: DayEntry
  /// Set when rendered outside WidgetKit (the Debug widget gallery).
  var familyOverride: WidgetFamily?

  private var family: WidgetFamily { familyOverride ?? environmentFamily }

  var body: some View {
    let tasks = entry.model.tasks
    VStack(alignment: .leading, spacing: 8) {
      HStack(alignment: .firstTextBaseline) {
        Text("\(tasks.count)")
          .font(WTheme.font(34, .black)).foregroundStyle(WTheme.ink)
          .contentTransition(.numericText(value: Double(tasks.count)))
        Text(tasks.count == 1 ? "due soon" : "due soon")
          .font(WTheme.font(13, .heavy)).foregroundStyle(WTheme.inkSoft)
        Spacer()
        Image(systemName: "checklist").font(.system(size: 18, weight: .bold)).foregroundStyle(VesporColor.coral)
      }
      if tasks.isEmpty {
        Spacer(minLength: 0)
        Text("Nothing due in the next day.").font(WTheme.font(13, .bold)).foregroundStyle(WTheme.ink)
      } else {
        ForEach(tasks.prefix(family == .systemMedium ? 3 : 2)) { t in
          // Judge overdue by this entry's time, not the server's flag from
          // when the payload was sent, so it flips at the deadline.
          let overdue = t.dueAt < entry.date.addingTimeInterval(-entry.shift)
          HStack(spacing: 8) {
            RoundedRectangle(cornerRadius: 2, style: .continuous)
              .fill(overdue ? VesporColor.coral : Color(red: 0.95, green: 0.68, blue: 0.1))
              .frame(width: 4)
            VStack(alignment: .leading, spacing: 1) {
              Text(t.title).font(WTheme.font(12, .heavy)).foregroundStyle(WTheme.ink).lineLimit(1)
              if overdue {
                Text("Overdue").font(WTheme.font(11, .bold)).foregroundStyle(VesporColor.coral)
              } else {
                (Text("Due in ") + Text(t.dueAt.addingTimeInterval(entry.shift), style: .relative))
                  .font(WTheme.font(11, .semibold)).foregroundStyle(WTheme.inkSoft).lineLimit(1)
              }
            }
          }
          .frame(height: 30)
        }
        Spacer(minLength: 0)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .containerBackground(for: .widget) { CardBackground(style: .paper) }
  }
}

// MARK: - My day

/// The whole day on one large card: a timeline of classes, then the margin
/// that needs attention and what's due.
struct DayWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "VesporDay", provider: DayProvider()) { entry in
      DayView(entry: entry).widgetURL(URL(string: "vespor://today"))
    }
    .configurationDisplayName("My day")
    .description("Today's timetable at a glance, with attendance and deadlines.")
    .supportedFamilies([.systemLarge])
  }
}

struct DayView: View {
  let entry: DayEntry
  /// True in the Debug gallery, where live progress views can't animate.
  var staticRender = false

  var body: some View {
    VStack(alignment: .leading, spacing: 10) {
      if entry.model.isStale {
        StaleView()
      } else {
        header
        timeline
        Spacer(minLength: 0)
        footer
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .containerBackground(for: .widget) { CardBackground(style: .paper) }
  }

  private var classes: [WidgetToday.ClassItem] {
    WidgetSnapshotStore.load()?.today.classes ?? entry.model.remaining
  }

  private var header: some View {
    HStack(alignment: .firstTextBaseline) {
      VStack(alignment: .leading, spacing: 0) {
        Text(entry.date.addingTimeInterval(-entry.shift).formatted(.dateTime.weekday(.wide)))
          .font(WTheme.font(22, .black)).foregroundStyle(WTheme.ink)
        Text("\(entry.model.total) classes · \(entry.model.total - entry.model.done) left")
          .font(WTheme.font(12, .bold)).foregroundStyle(WTheme.inkSoft)
          .contentTransition(.numericText(value: Double(entry.model.done)))
      }
      Spacer()
      Pill(text: "Vespor", systemImage: "leaf.fill", tint: VesporColor.mintDeep)
    }
  }

  private var timeline: some View {
    VStack(spacing: 6) {
      ForEach(classes.prefix(5)) { c in
        let isNow = c.id == entry.model.current?.id
        let isDone = !entry.model.remaining.contains { $0.id == c.id }
        HStack(spacing: 10) {
          VStack(alignment: .trailing, spacing: 0) {
            Text(c.startTime).font(WTheme.font(13, .heavy)).monospacedDigit()
            Text(c.endTime).font(WTheme.font(10, .semibold)).monospacedDigit().foregroundStyle(WTheme.inkSoft)
          }
          .frame(width: 44, alignment: .trailing)
          .foregroundStyle(WTheme.ink)

          HStack(spacing: 8) {
            // A finished class is just over: no tick, which would read as attended.
            Image(systemName: isDone ? "circle.fill" : isNow ? "book.fill" : "circle")
              .font(.system(size: isDone ? 9 : 14, weight: .bold))
              .frame(width: 14)
              .foregroundStyle(isDone ? WTheme.inkSoft : WTheme.ink)
            VStack(alignment: .leading, spacing: 1) {
              Text(c.subject).font(WTheme.font(14, .heavy)).lineLimit(1)
              if let room = c.room {
                Text(isNow ? "Now · \(room)" : room).font(WTheme.font(11, .semibold)).foregroundStyle(WTheme.inkSoft)
              }
            }
            Spacer(minLength: 0)
            if isNow, let start = entry.realDate(c.startTime), let end = entry.realDate(c.endTime) {
              ClassRing(start: start, end: end, staticRender: staticRender)
                .foregroundStyle(WTheme.ink)
                .tint(WTheme.ink)
                .frame(width: 22, height: 22)
            }
          }
          .foregroundStyle(WTheme.ink)
          .padding(.horizontal, 10)
          .padding(.vertical, 7)
          .background(
            isNow
              ? AnyShapeStyle(LinearGradient(colors: [WTheme.mintTop, WTheme.mintBottom], startPoint: .leading, endPoint: .trailing))
              : AnyShapeStyle(isDone ? Color.white.opacity(0.55) : WTheme.butterTop.opacity(0.55)),
            in: RoundedRectangle(cornerRadius: 14, style: .continuous)
          )
          .opacity(isDone ? 0.75 : 1)
        }
      }
    }
  }

  private var footer: some View {
    HStack(spacing: 10) {
      if let s = entry.subjects.first {
        HStack(spacing: 8) {
          Ring(percentage: s.percentage, state: s.state, lineWidth: 4, fontSize: 10).frame(width: 38, height: 38)
          VStack(alignment: .leading, spacing: 1) {
            Text(s.name).font(WTheme.font(12, .heavy)).lineLimit(1)
            Text(s.margin).font(WTheme.font(10, .semibold)).foregroundStyle(WTheme.inkSoft).lineLimit(2)
          }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
      }
      if let t = entry.model.tasks.first {
        let overdue = t.dueAt < entry.date.addingTimeInterval(-entry.shift)
        VStack(alignment: .leading, spacing: 1) {
          Label(overdue ? "Overdue" : "Due soon", systemImage: "checklist")
            .font(WTheme.font(10, .heavy)).foregroundStyle(overdue ? VesporColor.coral : VesporColor.mintDeep)
          Text(t.title).font(WTheme.font(12, .heavy)).lineLimit(2)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
      }
    }
    .foregroundStyle(WTheme.ink)
    .padding(10)
    .background(.white.opacity(0.8), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
  }
}
