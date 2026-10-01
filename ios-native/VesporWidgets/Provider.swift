import SwiftUI
import WidgetKit

/// One moment of the day, shared by every Vespor widget.
struct DayEntry: TimelineEntry {
  let date: Date
  let model: WidgetEntryModel
  let subjects: [WidgetSubject]
  let day: String
  /// Seconds between the real clock and the widget's "now" (non-zero only
  /// when Debug pins the time for screenshots). Timers add it so they count
  /// on the real clock.
  let shift: TimeInterval

  /// A class time on this entry's day, on the real clock.
  func realDate(_ hm: String) -> Date? {
    ClassTime.date(day: day, hm: hm, calendar: .current)?.addingTimeInterval(shift)
  }
}

struct DayProvider: TimelineProvider {
  func placeholder(in context: Context) -> DayEntry { Sample.entry }

  func getSnapshot(in context: Context, completion: @escaping (DayEntry) -> Void) {
    if context.isPreview {
      completion(Sample.entry)
      return
    }
    completion(entries().first ?? Sample.entry)
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<DayEntry>) -> Void) {
    let now = AppClock.now
    let shift = Date().timeIntervalSince(now)
    let refresh = WidgetTimeline.refreshDate(after: now).addingTimeInterval(shift)
    completion(Timeline(entries: entries(), policy: .after(refresh)))
  }

  /// The entry for right now, from the app's saved snapshot.
  static func currentEntry() -> DayEntry {
    DayProvider().entries().first ?? Sample.entry
  }

  fileprivate func entries() -> [DayEntry] {
    let now = AppClock.now
    // WidgetKit schedules entries on the real clock: move them by the pin
    // offset (zero outside Debug screenshots).
    let shift = Date().timeIntervalSince(now)
    let snapshot = WidgetSnapshotStore.load()
    let subjects = WidgetSnapshotStore.loadSubjects()
    let day = snapshot?.today.date ?? ClassTime.dayKey(now, calendar: .current)
    return WidgetTimeline.entries(snapshot: snapshot, now: now).map {
      DayEntry(date: $0.date.addingTimeInterval(shift), model: $0, subjects: subjects, day: day, shift: shift)
    }
  }
}

/// Realistic sample content for the widget gallery and placeholders.
enum Sample {
  /// Sample classes placed around the real time, so gallery countdowns run:
  /// the third class is twenty minutes in.
  static var classes: [WidgetToday.ClassItem] {
    let cal = Calendar.current
    let now = Date()
    func hm(_ minutes: Int) -> String {
      let d = now.addingTimeInterval(TimeInterval(minutes * 60))
      let c = cal.dateComponents([.hour, .minute], from: d)
      return String(format: "%02d:%02d", c.hour ?? 0, c.minute ?? 0)
    }
    return [
      WidgetToday.ClassItem(id: "1", startTime: hm(-200), endTime: hm(-140), subject: "Data Structures", subjectId: "a", room: "LH-2"),
      WidgetToday.ClassItem(id: "2", startTime: hm(-110), endTime: hm(-50), subject: "Operating Systems", subjectId: "b", room: "LH-4"),
      WidgetToday.ClassItem(id: "3", startTime: hm(-20), endTime: hm(40), subject: "Mathematics III", subjectId: "c", room: "LH-1"),
      WidgetToday.ClassItem(id: "4", startTime: hm(100), endTime: hm(220), subject: "DBMS", subjectId: "d", room: "Lab 2"),
    ]
  }

  static var entry: DayEntry {
    let classes = Self.classes
    let today = ClassTime.dayKey(.now, calendar: .current)
    let model = WidgetEntryModel(
      date: .now,
      current: classes[2], next: classes[3], remaining: Array(classes[2...]),
      done: 2, total: 4,
      margins: [WidgetToday.Margin(subject: "Mathematics III", sentence: "Attend 2 in a row to recover", state: .critical)],
      tasks: [WidgetToday.TaskItem(id: "t", title: "Submit DBMS lab record", dueAt: .now.addingTimeInterval(4 * 3600), overdue: false)],
      isStale: false
    )
    return DayEntry(
      date: .now, model: model,
      subjects: [
        WidgetSubject(name: "Mathematics III", percentage: 66.67, state: .critical, margin: "Attend 2 in a row to recover"),
        WidgetSubject(name: "DBMS", percentage: 75, state: .caution, margin: "0 classes to spare"),
        WidgetSubject(name: "Data Structures", percentage: 85.71, state: .safe, margin: "1 class to spare"),
      ],
      day: today, shift: 0
    )
  }
}
