import SwiftUI
import WidgetKit

// MARK: - Attendance

/// How many classes can be skipped, tightest subject first.
struct AttendanceWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "VesporAttendance", provider: DayProvider()) { entry in
      AttendanceView(entry: entry).widgetURL(URL(string: "vespor://today"))
    }
    .configurationDisplayName("Attendance")
    .description("How many classes you can skip, subject by subject.")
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
        VStack(alignment: .leading, spacing: 4) {
          Heading(text: "Attendance")
          Spacer(minLength: 0)
          Text("Mark a few classes").font(WTheme.font(17)).foregroundStyle(VesporColor.ink)
          Text("Your subjects show up here.").font(WTheme.font(12, .medium)).foregroundStyle(VesporColor.inkMuted)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      } else if family == .systemMedium {
        medium
      } else {
        small
      }
    }
    .containerBackground(for: .widget) { CardBackground() }
  }

  private var small: some View {
    let s = entry.subjects[0]
    return VStack(alignment: .leading, spacing: 0) {
      Text(s.name).font(WTheme.font(14, .semibold)).foregroundStyle(VesporColor.ink).lineLimit(1)
      Spacer(minLength: 0)
      Text(s.figure ?? s.percentText)
        .font(WTheme.font(44)).monospacedDigit().foregroundStyle(VesporColor.ink)
        .contentTransition(.numericText())
      Text(s.caption ?? s.margin)
        .font(WTheme.font(12, .medium)).lineLimit(2)
        .foregroundStyle(s.state == .critical || s.state == .caution ? s.state.widgetColor : VesporColor.inkMuted)
      Bar(subject: s).padding(.top, 8)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(s.name), \(s.percentText), \(s.margin)")
  }

  private var medium: some View {
    VStack(alignment: .leading, spacing: 0) {
      Heading(text: "Attendance")
      Spacer(minLength: 4)
      VStack(spacing: 9) { ForEach(entry.subjects.prefix(3)) { SubjectLine(subject: $0) } }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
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
          .font(WTheme.font(34)).foregroundStyle(VesporColor.ink)
          .contentTransition(.numericText(value: Double(tasks.count)))
        Text("due soon")
          .font(WTheme.font(13, .semibold)).foregroundStyle(VesporColor.inkMuted)
        Spacer()
        Image(systemName: "checklist").font(.system(size: 18, weight: .bold)).foregroundStyle(VesporColor.inkMuted)
      }
      if tasks.isEmpty {
        Spacer(minLength: 0)
        Text("Nothing due in the next day.").font(WTheme.font(13, .bold)).foregroundStyle(VesporColor.ink)
      } else {
        ForEach(tasks.prefix(family == .systemMedium ? 3 : 2)) { t in
          // Judge overdue by this entry's time, not the server's flag from
          // when the payload was sent, so it flips at the deadline.
          let overdue = t.dueAt < entry.date.addingTimeInterval(-entry.shift)
          HStack(spacing: 8) {
            RoundedRectangle(cornerRadius: 2, style: .continuous)
              .fill(overdue ? VesporColor.critical : VesporColor.controlBorder)
              .frame(width: 4)
            VStack(alignment: .leading, spacing: 1) {
              Text(t.title).font(WTheme.font(12, .semibold)).foregroundStyle(VesporColor.ink).lineLimit(1)
              if overdue {
                Text("Overdue").font(WTheme.font(11, .bold)).foregroundStyle(VesporColor.critical)
              } else {
                (Text("Due in ") + Text(t.dueAt.addingTimeInterval(entry.shift), style: .relative))
                  .font(WTheme.font(11, .semibold)).foregroundStyle(VesporColor.inkMuted).lineLimit(1)
              }
            }
          }
          .frame(height: 30)
        }
        Spacer(minLength: 0)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .containerBackground(for: .widget) { CardBackground() }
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
    .containerBackground(for: .widget) { CardBackground() }
  }

  private var classes: [WidgetToday.ClassItem] {
    WidgetSnapshotStore.load()?.today.classes ?? entry.model.remaining
  }

  private var header: some View {
    HStack(alignment: .firstTextBaseline) {
      Text(entry.date.addingTimeInterval(-entry.shift).formatted(.dateTime.weekday(.wide)))
        .font(WTheme.font(24)).foregroundStyle(VesporColor.ink)
      Spacer()
      let left = entry.model.total - entry.model.done
      Text(entry.model.total == 0 ? "No classes" : left == 0 ? "Classes done" : "\(left) \(left == 1 ? "class" : "classes") left")
        .font(WTheme.font(13, .medium)).foregroundStyle(VesporColor.inkMuted)
        .contentTransition(.numericText(value: Double(entry.model.done)))
    }
  }

  /// The app's timeline: times, a line, and gold on the class that is on.
  private var timeline: some View {
    let shown = Array(classes.prefix(5))
    return VStack(spacing: 0) {
      ForEach(Array(shown.enumerated()), id: \.element.id) { i, c in
        let isNow = c.id == entry.model.current?.id
        let isDone = !entry.model.remaining.contains { $0.id == c.id }
        HStack(alignment: .top, spacing: 10) {
          Text(c.startTime).font(WTheme.font(13, .semibold)).monospacedDigit()
            .foregroundStyle(isNow ? VesporColor.accent : isDone ? VesporColor.inkMuted : VesporColor.ink)
            .frame(width: 42, alignment: .trailing)
          VStack(spacing: 0) {
            Rectangle().fill(VesporColor.line).frame(width: 2, height: 4).opacity(i == 0 ? 0 : 1)
            Circle()
              .fill(isNow ? VesporColor.accent : isDone ? VesporColor.controlBorder : .clear)
              .overlay(Circle().strokeBorder(isNow || isDone ? .clear : VesporColor.controlBorder, lineWidth: 1.5))
              .frame(width: isNow ? 10 : 8, height: isNow ? 10 : 8)
            Rectangle().fill(VesporColor.line).frame(width: 2).frame(maxHeight: .infinity).opacity(i == shown.count - 1 ? 0 : 1)
          }
          .frame(width: 10)
          VStack(alignment: .leading, spacing: 0) {
            Text(c.subject).font(WTheme.font(15, .semibold)).lineLimit(1)
              .foregroundStyle(isDone ? VesporColor.inkMuted : VesporColor.ink)
            if isNow || c.room != nil {
              Text(isNow ? [c.room, "until \(c.endTime)"].compactMap { $0 }.joined(separator: ", ") : c.room ?? "")
                .font(WTheme.font(12, .medium)).lineLimit(1)
                .foregroundStyle(isNow ? VesporColor.accent : VesporColor.inkMuted)
            }
          }
          Spacer(minLength: 0)
        }
        .frame(height: 40, alignment: .top)
        .accessibilityElement(children: .combine)
      }
    }
  }

  private var footer: some View {
    VStack(alignment: .leading, spacing: 8) {
      Rectangle().fill(VesporColor.line).frame(height: 1)
      if let t = entry.model.tasks.first {
        let overdue = t.dueAt < entry.date.addingTimeInterval(-entry.shift)
        HStack(spacing: 6) {
          Image(systemName: overdue ? "exclamationmark.circle" : "checklist")
          Text(t.title).lineLimit(1)
          Spacer(minLength: 4)
          Text(overdue ? "Overdue" : "Due soon")
        }
        .font(WTheme.font(13, .semibold))
        .foregroundStyle(overdue ? VesporColor.critical : VesporColor.ink)
      }
      if let s = entry.subjects.first { SubjectLine(subject: s) }
    }
  }
}
