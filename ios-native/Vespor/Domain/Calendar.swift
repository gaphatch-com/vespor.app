import Foundation

/// A day off: GET /api/holidays. A longer break is several of these.
struct Holiday: Codable, Equatable, Identifiable {
  let id: String
  let title: String
  let date: Date

  var dayKey: String { DayKey.string(from: date) }
}

/// Consecutive days with one name, shown and removed as one break.
struct HolidayBreak: Equatable, Identifiable {
  let title: String
  let days: [Holiday]

  var id: String { days[0].id }
  var first: String { days[0].dayKey }
  var last: String { days[days.count - 1].dayKey }

  static func group(_ holidays: [Holiday]) -> [HolidayBreak] {
    var out: [HolidayBreak] = []
    for holiday in holidays.sorted(by: { ($0.dayKey, $0.id) < ($1.dayKey, $1.id) }) {
      if let current = out.last, current.title == holiday.title, DayKey.days(from: current.last, to: holiday.dayKey) <= 1 {
        out[out.count - 1] = HolidayBreak(title: current.title, days: current.days + [holiday])
      } else {
        out.append(HolidayBreak(title: holiday.title, days: [holiday]))
      }
    }
    return out
  }
}

extension Assessment {
  static let examTypes = ["TEST", "MIDTERM", "FINAL_EXAM"]
  var isExamType: Bool { Self.examTypes.contains(type) }

  /// A date alone is stored as midnight UTC; anything else is a real moment.
  static func hasTime(_ date: Date) -> Bool {
    Int(date.timeIntervalSince1970.rounded()) % 86400 != 0
  }

  static func day(of date: Date, calendar: Calendar = .current) -> String {
    hasTime(date) ? DayKey.key(of: date, calendar: calendar) : DayKey.string(from: date)
  }

  /// "09:30", or nil when only the day is known.
  func startTime(calendar: Calendar = .current) -> String? {
    guard let date = scheduledAt, Self.hasTime(date) else { return nil }
    let c = calendar.dateComponents([.hour, .minute], from: date)
    return String(format: "%02d:%02d", c.hour ?? 0, c.minute ?? 0)
  }
}

enum Exams {
  /// Exams from today on, soonest first. A graded one is over.
  static func upcoming(_ all: [Assessment], today: String) -> [Assessment] {
    all.filter { $0.isExamType && $0.marksObtained == nil && ($0.dayKey ?? "") >= today }
      .sorted { ($0.scheduledAt ?? .distantFuture) < ($1.scheduledAt ?? .distantFuture) }
  }

  static func past(_ all: [Assessment], today: String) -> [Assessment] {
    let ahead = Set(upcoming(all, today: today).map(\.id))
    return all.filter { $0.isExamType && !ahead.contains($0.id) }
      .sorted { ($0.scheduledAt ?? .distantPast) > ($1.scheduledAt ?? .distantPast) }
  }

  static func countdown(to day: String, from today: String) -> String {
    switch DayKey.days(from: today, to: day) {
    case 0: return "Today"
    case 1: return "Tomorrow"
    case let n where n < 0: return n == -1 ? "Yesterday" : "\(-n) days ago"
    case let n: return "\(n) days"
    }
  }
}

/// When a subject meets next, holidays skipped.
enum NextClass {
  static func text(
    subjectId: String, slots: [ClassSlot], daysOff: Set<String>, now: Date = AppClock.now, calendar: Calendar = .current
  ) -> String? {
    let mine = slots.filter { $0.subjectId == subjectId }
    guard !mine.isEmpty else { return nil }
    let today = DayKey.key(of: now, calendar: calendar)
    for offset in 0..<7 {
      let day = DayKey.adding(offset, to: today)
      if daysOff.contains(day) { continue }
      for slot in Timetable.slots(on: day, from: mine) {
        if offset == 0, ClassClock.hasStarted(slot.startTime, now: now, calendar: calendar) {
          if ClassClock.hasStarted(slot.endTime, now: now, calendar: calendar) { continue }
          return "now, until \(slot.endTime)"
        }
        let when = offset == 0 ? "today" : offset == 1 ? "tomorrow" : slot.day.short
        return "\(when) \(slot.startTime)"
      }
    }
    return nil
  }
}

/// The weeks of a month, Monday first, with the days around it filled in.
enum MonthGrid {
  static func days(year: Int, month: Int) -> [String] {
    let first = String(format: "%04d-%02d-01", year, month)
    guard let weekday = Weekday.of(dayKey: first), let lead = Weekday.allCases.firstIndex(of: weekday) else { return [] }
    let next = month == 12 ? String(format: "%04d-01-01", year + 1) : String(format: "%04d-%02d-01", year, month + 1)
    let cells = lead + DayKey.days(from: first, to: next)
    let total = (cells + 6) / 7 * 7
    return (0..<total).map { DayKey.adding($0 - lead, to: first) }
  }
}

/// What a new student still has to do, read from their real data.
struct SetupChecklist: Equatable {
  enum Step: String, CaseIterable, Identifiable {
    case subjects, timetable, task, exam, reminders
    var id: Self { self }

    var title: String {
      switch self {
      case .subjects: return "Add your subjects"
      case .timetable: return "Add your timetable"
      case .task: return "Add a task"
      case .exam: return "Add your next exam"
      case .reminders: return "Turn on reminders"
      }
    }
  }

  let done: Set<Step>
  var next: Step? { Step.allCases.first { !done.contains($0) } }
  var isComplete: Bool { next == nil }
}

/// Reads "Submit lab record tomorrow 5pm #dbms" into a task. Plain rules, no
/// AI; anything not understood stays in the title.
enum QuickAdd {
  struct Result: Equatable {
    var title: String
    var dueAt: Date?
    var subjectId: String?
    var isHigh = false
  }

  static func parse(
    _ text: String, subjects: [SubjectRef] = [], now: Date = .now, calendar: Calendar = .current
  ) -> Result {
    var words = text.split(whereSeparator: \.isWhitespace).map(String.init)
    var result = Result(title: "")
    var day: Date?
    var time: (Int, Int)?

    func lower(_ i: Int) -> String {
      words.indices.contains(i) ? words[i].lowercased().trimmingCharacters(in: CharacterSet(charactersIn: ",.")) : ""
    }
    func dropLinkWord(before i: Int, _ links: Set<String>) -> Int {
      guard i > 0, links.contains(lower(i - 1)) else { return i }
      words.remove(at: i - 1)
      return i - 1
    }

    var i = 0
    while i < words.count {
      let w = lower(i)
      if w.hasPrefix("#"), w.count > 1, let match = subject(String(w.dropFirst()), in: subjects), result.subjectId == nil {
        result.subjectId = match.id
        words.remove(at: i)
      } else if w == "!" || w == "!!" || w == "!high" {
        result.isHigh = true
        words.remove(at: i)
      } else if day == nil, let (found, used) = date(at: i, lower: lower, now: now, calendar: calendar) {
        day = found
        words.removeSubrange(i..<min(i + used, words.count))
        i = dropLinkWord(before: i, ["on", "by", "due", "next", "this"])
      } else if time == nil, let found = clock(w, explicit: i > 0 && ["at", "by"].contains(lower(i - 1))) {
        time = found
        words.remove(at: i)
        i = dropLinkWord(before: i, ["at", "by"])
      } else {
        i += 1
      }
    }

    if day != nil || time != nil {
      let base = day ?? now
      let (h, m) = time ?? (23, 59)
      var due = calendar.date(bySettingHour: h, minute: m, second: 0, of: base)
      // A bare time that has passed today means tomorrow.
      if day == nil, let at = due, at <= now { due = calendar.date(byAdding: .day, value: 1, to: at) }
      result.dueAt = due
    }
    let title = words.joined(separator: " ").trimmingCharacters(in: .whitespacesAndNewlines)
    // All of it was a date: keep the words rather than make a nameless task.
    if title.isEmpty { return Result(title: text.trimmingCharacters(in: .whitespacesAndNewlines)) }
    result.title = title
    return result
  }

  private static func subject(_ tag: String, in subjects: [SubjectRef]) -> SubjectRef? {
    func key(_ s: String) -> String { s.lowercased().filter { $0.isLetter || $0.isNumber } }
    let t = key(tag)
    guard !t.isEmpty else { return nil }
    if let exact = subjects.first(where: { key($0.name) == t }) { return exact }
    let hits = subjects.filter { s in
      let initials = key(String(s.name.split(separator: " ").compactMap(\.first)))
      return key(s.name).hasPrefix(t) || initials == t
    }
    return hits.count == 1 ? hits[0] : nil
  }

  private static let weekdays = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]
  private static let weekdayWords: [String: Int] = {
    let full = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
    var out: [String: Int] = ["tues": 2, "thur": 4, "thurs": 4]
    for (i, name) in full.enumerated() { out[name] = i }
    // "sun" and "sat" are ordinary words, so only the clear short forms count.
    for (i, name) in weekdays.enumerated() where name != "sun" && name != "sat" { out[name] = i }
    return out
  }()
  private static let months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
  private static let monthNames = [
    "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december",
  ]

  private static func month(_ w: String) -> Int? {
    if w == "sept" { return 9 }
    return (months.firstIndex(of: w) ?? monthNames.firstIndex(of: w)).map { $0 + 1 }
  }

  private static func dayNumber(_ w: String) -> Int? {
    let digits = ["st", "nd", "rd", "th"].first { w.hasSuffix($0) }.map { String(w.dropLast($0.count)) } ?? w
    return Int(digits).flatMap { (1...31).contains($0) ? $0 : nil }
  }

  private static func date(
    at i: Int, lower: (Int) -> String, now: Date, calendar: Calendar
  ) -> (Date, Int)? {
    let w = lower(i)
    func plus(_ n: Int) -> Date? { calendar.date(byAdding: .day, value: n, to: now) }
    switch w {
    case "today", "tonight": return plus(0).map { ($0, 1) }
    case "tomorrow", "tmr", "tmrw": return plus(1).map { ($0, 1) }
    case "in":
      if let n = Int(lower(i + 1)), (1...365).contains(n) {
        if ["day", "days"].contains(lower(i + 2)) { return plus(n).map { ($0, 3) } }
        if ["week", "weeks"].contains(lower(i + 2)) { return plus(n * 7).map { ($0, 3) } }
      }
      return nil
    default: break
    }
    if let target = weekdayWords[w] {
      let today = calendar.component(.weekday, from: now) - 1
      let ahead = (target - today + 7) % 7
      return plus(ahead == 0 ? 7 : ahead).map { ($0, 1) }
    }
    // "20 jan" or "jan 20"
    var parts: (day: Int, month: Int)?
    if let d = dayNumber(w), let m = month(lower(i + 1)) { parts = (d, m) }
    if parts == nil, let m = month(w), let d = dayNumber(lower(i + 1)) { parts = (d, m) }
    guard let parts else { return nil }
    let year = calendar.component(.year, from: now)
    for y in [year, year + 1] {
      let wanted = DateComponents(year: y, month: parts.month, day: parts.day)
      if let found = calendar.date(from: wanted), calendar.component(.day, from: found) == parts.day,
         found >= calendar.startOfDay(for: now) { return (found, 2) }
    }
    return nil
  }

  /// "5pm", "5:30pm", "17:00"; a bare "5" only after "at" or "by".
  private static func clock(_ w: String, explicit: Bool) -> (Int, Int)? {
    var s = w
    var pm: Bool?
    if s.hasSuffix("pm") { pm = true } else if s.hasSuffix("am") { pm = false }
    if pm != nil { s = String(s.dropLast(2)) }
    let parts = s.split(separator: ":", omittingEmptySubsequences: false).map(String.init)
    guard parts.count <= 2, let h = Int(parts[0]), pm != nil || parts.count == 2 || explicit else { return nil }
    guard parts.count == 1 || parts[1].count == 2 else { return nil }
    let m = parts.count == 2 ? Int(parts[1]) : 0
    guard let m, (0..<60).contains(m) else { return nil }
    if let pm {
      guard (1...12).contains(h) else { return nil }
      return (h % 12 + (pm ? 12 : 0), m)
    }
    guard (0..<24).contains(h) else { return nil }
    // "at 5" is the afternoon; nobody hands work in at five in the morning.
    return (parts.count == 1 && (1...7).contains(h) ? h + 12 : h, m)
  }
}
