import Foundation

// Shared by the app and the widget extension: the snapshot the app leaves for
// widgets, the widget timeline, and which class gets a Live Activity. Pure
// logic on plain values, so it is unit-tested in the app's test target.

/// The app's last good Today payload, stored in the App Group so widgets and
/// the lock screen render without the network.
struct WidgetSnapshot: Codable, Equatable {
  let today: WidgetToday
  let savedAt: Date
}

enum WidgetSnapshotStore {
  static let appGroup = "group.com.vespor.ios"
  private static let key = "vespor.widget.snapshot"

  private static var defaults: UserDefaults? { UserDefaults(suiteName: appGroup) }

  static func save(_ today: WidgetToday, at date: Date = .now) {
    guard let data = try? JSONEncoder().encode(WidgetSnapshot(today: today, savedAt: date)) else { return }
    defaults?.set(data, forKey: key)
  }

  static func load() -> WidgetSnapshot? {
    guard let data = defaults?.data(forKey: key) else { return nil }
    return try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
  }

  /// Signing out or switching accounts must not leave the old student's day
  /// on the lock screen.
  static func clear() {
    defaults?.removeObject(forKey: key)
  }
}

/// "HH:mm" timetable times on a given calendar day.
enum ClassTime {
  static func minutes(_ hm: String) -> Int? {
    let parts = hm.split(separator: ":")
    guard parts.count == 2, let h = Int(parts[0]), let m = Int(parts[1]),
          (0..<24).contains(h), (0..<60).contains(m) else { return nil }
    return h * 60 + m
  }

  /// The instant `hm` happens on `day` ("YYYY-MM-DD") in `calendar`.
  static func date(day: String, hm: String, calendar: Calendar) -> Date? {
    let d = day.split(separator: "-").compactMap { Int($0) }
    guard d.count == 3, let mins = minutes(hm) else { return nil }
    return calendar.date(from: DateComponents(year: d[0], month: d[1], day: d[2], hour: mins / 60, minute: mins % 60))
  }

  static func dayKey(_ date: Date, calendar: Calendar) -> String {
    let c = calendar.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
  }
}

/// What a widget shows at one moment.
struct WidgetEntryModel: Equatable {
  let date: Date
  /// The class in progress.
  let current: WidgetToday.ClassItem?
  /// The next class to start.
  let next: WidgetToday.ClassItem?
  /// Classes not finished yet, in order (the current one first).
  let remaining: [WidgetToday.ClassItem]
  let done: Int
  let total: Int
  let margins: [WidgetToday.Margin]
  let tasks: [WidgetToday.TaskItem]
  /// No snapshot for today: ask the student to open the app.
  let isStale: Bool

  var progress: Double { total == 0 ? 0 : Double(done) / Double(total) }
}

enum WidgetTimeline {
  /// One entry now, then one at every class start and end still to come, so
  /// "next class" moves on through the day without the network.
  static func entries(snapshot: WidgetSnapshot?, now: Date, calendar: Calendar = .current) -> [WidgetEntryModel] {
    guard let snapshot, snapshot.today.date == ClassTime.dayKey(now, calendar: calendar) else {
      return [stale(at: now)]
    }
    let today = snapshot.today
    let timed = today.classes.compactMap { c -> (WidgetToday.ClassItem, Date, Date)? in
      guard let s = ClassTime.date(day: today.date, hm: c.startTime, calendar: calendar),
            let e = ClassTime.date(day: today.date, hm: c.endTime, calendar: calendar) else { return nil }
      return (c, s, e)
    }
    .sorted { $0.1 < $1.1 }

    let boundaries = Set(timed.flatMap { [$0.1, $0.2] }.filter { $0 > now })
    return ([now] + boundaries.sorted()).map { t in
      WidgetEntryModel(
        date: t,
        current: timed.first { $0.1 <= t && t < $0.2 }?.0,
        next: timed.first { $0.1 > t }?.0,
        remaining: timed.filter { $0.2 > t }.map(\.0),
        done: timed.filter { $0.2 <= t }.count,
        total: timed.count,
        margins: today.margins,
        tasks: today.tasks,
        isStale: false
      )
    }
  }

  /// Ask for a new timeline just after midnight, when today's snapshot expires.
  static func refreshDate(after now: Date, calendar: Calendar = .current) -> Date {
    let midnight = calendar.startOfDay(for: calendar.date(byAdding: .day, value: 1, to: now) ?? now)
    return midnight.addingTimeInterval(60)
  }

  private static func stale(at now: Date) -> WidgetEntryModel {
    WidgetEntryModel(date: now, current: nil, next: nil, remaining: [], done: 0, total: 0, margins: [], tasks: [], isStale: true)
  }
}

/// Which class deserves a Live Activity right now.
struct LiveClassTarget: Equatable {
  enum Phase: String, Codable, Equatable { case upcoming, live }

  let classItem: WidgetToday.ClassItem
  let start: Date
  let end: Date
  let phase: Phase
}

enum LiveClassPlanner {
  /// How long before a class its Live Activity appears.
  static let leadMinutes = 15

  /// The class in progress, else the next one starting within the lead time.
  static func target(
    classes: [WidgetToday.ClassItem],
    day: String,
    now: Date,
    calendar: Calendar = .current
  ) -> LiveClassTarget? {
    guard day == ClassTime.dayKey(now, calendar: calendar) else { return nil }
    let timed = classes.compactMap { c -> LiveClassTarget? in
      guard let s = ClassTime.date(day: day, hm: c.startTime, calendar: calendar),
            let e = ClassTime.date(day: day, hm: c.endTime, calendar: calendar), e > now else { return nil }
      return LiveClassTarget(classItem: c, start: s, end: e, phase: s <= now ? .live : .upcoming)
    }
    .sorted { $0.start < $1.start }

    if let live = timed.first(where: { $0.phase == .live }) { return live }
    if let soon = timed.first, soon.start.timeIntervalSince(now) <= Double(leadMinutes * 60) { return soon }
    return nil
  }
}

extension WidgetToday {
  /// The class in progress, else the next to start, by the phone's clock (the
  /// payload's own `nextClass` was computed by the server when it was sent).
  func upNext(at now: Date, calendar: Calendar = .current) -> ClassItem? {
    guard date == ClassTime.dayKey(now, calendar: calendar) else { return nil }
    return classes.first { c in
      ClassTime.date(day: date, hm: c.endTime, calendar: calendar).map { $0 > now } ?? false
    }
  }
}

/// One subject's attendance, as the attendance widget shows it.
struct WidgetSubject: Codable, Equatable, Identifiable {
  /// Two subjects can share a name, so identity is the server id when the
  /// snapshot has one (older snapshots don't).
  var subjectId: String?
  let name: String
  let percentage: Double?
  let state: Attendance.State
  let margin: String

  var id: String { subjectId ?? name }

  private static let severity: [Attendance.State: Int] = [.critical: 0, .caution: 1, .safe: 2, .neutral: 3]

  /// The subjects that need attention first: worst state, then lowest percent.
  static func ranked(_ subjects: [WidgetSubject]) -> [WidgetSubject] {
    subjects.sorted {
      let a = severity[$0.state] ?? 3, b = severity[$1.state] ?? 3
      if a != b { return a < b }
      return ($0.percentage ?? 101) < ($1.percentage ?? 101)
    }
  }
}

extension WidgetSnapshotStore {
  private static let subjectsKey = "vespor.widget.subjects"

  static func saveSubjects(_ subjects: [WidgetSubject]) {
    guard let data = try? JSONEncoder().encode(WidgetSubject.ranked(subjects)) else { return }
    UserDefaults(suiteName: appGroup)?.set(data, forKey: subjectsKey)
  }

  static func loadSubjects() -> [WidgetSubject] {
    guard let data = UserDefaults(suiteName: appGroup)?.data(forKey: subjectsKey) else { return [] }
    return (try? JSONDecoder().decode([WidgetSubject].self, from: data)) ?? []
  }

  static func clearSubjects() {
    UserDefaults(suiteName: appGroup)?.removeObject(forKey: subjectsKey)
  }
}
