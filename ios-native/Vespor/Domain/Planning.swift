import Foundation

/// A subject's id and name, for pickers, labels and nested payloads.
struct SubjectRef: Codable, Equatable, Identifiable, Hashable {
  let id: String
  let name: String
}

/// Timetable days as the API spells them.
enum Weekday: String, Codable, CaseIterable, Identifiable {
  case mon = "MON", tue = "TUE", wed = "WED", thu = "THU", fri = "FRI", sat = "SAT", sun = "SUN"

  var id: Self { self }

  var name: String {
    switch self {
    case .mon: return "Monday"
    case .tue: return "Tuesday"
    case .wed: return "Wednesday"
    case .thu: return "Thursday"
    case .fri: return "Friday"
    case .sat: return "Saturday"
    case .sun: return "Sunday"
    }
  }

  var short: String { String(name.prefix(3)) }

  /// The weekday of a "YYYY-MM-DD" calendar day.
  static func of(dayKey: String) -> Weekday? {
    guard let date = DayKey.stored(dayKey) else { return nil }
    var utc = Calendar(identifier: .gregorian)
    utc.timeZone = TimeZone(identifier: "UTC")!
    // Calendar weekdays run 1 (Sunday) … 7 (Saturday).
    let order: [Weekday] = [.sun, .mon, .tue, .wed, .thu, .fri, .sat]
    return order[utc.component(.weekday, from: date) - 1]
  }
}

extension DayKey {
  private static let utcCalendar: Calendar = {
    var cal = Calendar(identifier: .gregorian)
    cal.timeZone = TimeZone(identifier: "UTC")!
    return cal
  }()

  /// A calendar day moved by whole days.
  static func adding(_ days: Int, to day: String) -> String {
    guard let date = stored(day), let moved = utcCalendar.date(byAdding: .day, value: days, to: date) else {
      return day
    }
    return string(from: moved)
  }

  /// Whole days from one calendar day to another.
  static func days(from a: String, to b: String) -> Int {
    guard let x = stored(a), let y = stored(b) else { return 0 }
    return utcCalendar.dateComponents([.day], from: x, to: y).day ?? 0
  }

  /// The calendar day an instant falls on for the given calendar.
  static func key(of date: Date, calendar: Calendar) -> String {
    let c = calendar.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
  }
}

/// A timetable slot: GET /api/class-slots.
struct ClassSlot: Codable, Equatable, Identifiable {
  let id: String
  var subjectId: String
  var day: Weekday
  var startTime: String
  var endTime: String
  var room: String?
  var effectiveFrom: Date?
  var effectiveTo: Date?
  var subject: SubjectRef?

  /// Does the slot run on this calendar day?
  func runs(on day: String) -> Bool {
    guard Weekday.of(dayKey: day) == self.day else { return false }
    if let from = effectiveFrom, DayKey.string(from: from) > day { return false }
    if let to = effectiveTo, DayKey.string(from: to) < day { return false }
    return true
  }
}

enum Timetable {
  static func slots(on day: String, from slots: [ClassSlot]) -> [ClassSlot] {
    slots.filter { $0.runs(on: day) }.sorted { $0.startTime < $1.startTime }
  }

  /// Monday to Sunday, every day present, each day's slots by start time.
  static func byWeekday(_ slots: [ClassSlot]) -> [(day: Weekday, slots: [ClassSlot])] {
    Weekday.allCases.map { day in
      (day, slots.filter { $0.day == day }.sorted { $0.startTime < $1.startTime })
    }
  }
}

/// A study block on one day: GET /api/schedule?date=.
struct ScheduleBlock: Codable, Equatable, Identifiable {
  struct BlockSubject: Codable, Equatable { let name: String }

  let id: String
  var taskId: String?
  var subjectId: String?
  var label: String
  let date: Date
  var startTime: String
  var endTime: String
  var completed: Bool
  var source: String?
  var subject: BlockSubject?

  var dayKey: String { DayKey.string(from: date) }
}

/// One entry in the Plan tab's ranked worklist.
struct WorkItem: Equatable, Identifiable {
  enum Source: Equatable {
    case task(TaskItem)
    case assessment(Assessment)
  }

  let id: String
  let title: String
  /// Why the item is on the list, in words.
  let reason: String
  let subjectName: String?
  let isOverdue: Bool
  let source: Source
}

/// What to work on for a day: overdue tasks (oldest first), tasks due that
/// day, then ungraded assessments in the next two weeks (soonest first).
enum Worklist {
  static let assessmentHorizonDays = 14

  static func rank(
    tasks: [TaskItem],
    assessments: [Assessment],
    subjects: [SubjectRef],
    on day: Date,
    calendar: Calendar = .current
  ) -> [WorkItem] {
    let names = Dictionary(subjects.map { ($0.id, $0.name) }, uniquingKeysWith: { a, _ in a })
    let start = calendar.startOfDay(for: day)

    let dated = tasks.compactMap { task -> (TaskItem, Date, Int)? in
      guard !task.completed, let due = task.dueAt else { return nil }
      let days = calendar.dateComponents([.day], from: start, to: calendar.startOfDay(for: due)).day ?? 0
      return days <= 0 ? (task, due, days) : nil
    }
    .sorted { $0.1 < $1.1 }

    let taskItems = dated.map { task, _, days in
      WorkItem(
        id: task.id, title: task.title,
        reason: days == 0 ? "Due today" : days == -1 ? "Overdue since yesterday" : "Overdue by \(-days) days",
        subjectName: task.subjectId.flatMap { names[$0] },
        isOverdue: days < 0, source: .task(task)
      )
    }

    let today = DayKey.key(of: day, calendar: calendar)
    let upcoming = assessments.compactMap { a -> (Assessment, Int)? in
      guard a.marksObtained == nil, let key = a.dayKey else { return nil }
      let days = DayKey.days(from: today, to: key)
      return (0...assessmentHorizonDays).contains(days) ? (a, days) : nil
    }
    .sorted { $0.1 < $1.1 }

    let assessmentItems = upcoming.map { a, days in
      WorkItem(
        id: a.id, title: a.title, reason: assessmentReason(days: days, exam: a.isExam),
        subjectName: a.subjectId.flatMap { names[$0] }, isOverdue: false, source: .assessment(a)
      )
    }
    return taskItems + assessmentItems
  }

  private static func assessmentReason(days: Int, exam: Bool) -> String {
    switch (days, exam) {
    case (0, true): return "Today"
    case (1, true): return "Tomorrow"
    case (_, true): return "In \(days) days"
    case (0, false): return "Due today"
    case (1, false): return "Due tomorrow"
    default: return "Due in \(days) days"
    }
  }
}

/// One GET /api/search result.
struct SearchHit: Codable, Equatable, Identifiable {
  enum Kind: String, Codable {
    case subject, task, note, assessment, file, other

    init(from decoder: Decoder) throws {
      let raw = try decoder.singleValueContainer().decode(String.self)
      self = Kind(rawValue: raw) ?? .other
    }

    var label: String {
      switch self {
      case .subject: return "Subject"
      case .task: return "Task"
      case .note: return "Note"
      case .assessment: return "Assessment"
      case .file: return "File"
      case .other: return "Result"
      }
    }

    var systemImage: String {
      switch self {
      case .subject: return "books.vertical"
      case .task: return "checklist"
      case .note: return "note.text"
      case .assessment: return "graduationcap"
      case .file: return "doc"
      case .other: return "magnifyingglass"
      }
    }
  }

  let kind: Kind
  let id: String
  let title: String
  let subtitle: String?

  var uniqueId: String { "\(kind.rawValue)-\(id)" }
}
