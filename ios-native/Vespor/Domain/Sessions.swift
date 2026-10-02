import Foundation

/// One class session: GET /api/attendance?subjectId= and /api/attendance/day.
/// Rows are materialised from the timetable on the server, so an unmarked
/// class exists as a record with a nil status.
struct SessionRecord: Codable, Equatable, Identifiable {
  enum Mark: String, Codable, CaseIterable {
    case present = "PRESENT", absent = "ABSENT", late = "LATE", excused = "EXCUSED"
  }

  enum SessionStatus: String, Codable {
    case scheduled = "SCHEDULED", held = "HELD", cancelled = "CANCELLED"
  }

  let id: String
  let subjectId: String
  let slotId: String?
  var status: Mark?
  var sessionStatus: SessionStatus
  /// A `@db.Date`: UTC midnight of the calendar day.
  let date: Date
  let startTime: String?
  let endTime: String?
  var note: String? = nil

  /// "YYYY-MM-DD" as stored, read in UTC so the day never shifts.
  var dayKey: String { DayKey.string(from: date) }

  /// Has the class begun? Earlier days have; today's has once its start
  /// time passes on the student's clock. A class that hasn't started can't
  /// be "not marked" yet.
  func hasStarted(now: Date = AppClock.now, calendar: Calendar = .current) -> Bool {
    let today = DayKey.key(of: now, calendar: calendar)
    if dayKey != today { return dayKey < today }
    guard let start = startTime, let minutes = ClassClock.minutes(start) else { return true }
    let parts = calendar.dateComponents([.hour, .minute], from: now)
    return (parts.hour ?? 0) * 60 + (parts.minute ?? 0) >= minutes
  }
}

struct SessionRecordList: Codable, Equatable {
  var records: [SessionRecord]
}

/// GET /api/attendance/unmarked — past classes nobody has marked yet.
struct UnmarkedSession: Codable, Equatable, Identifiable {
  let id: String
  let subjectId: String
  let subjectName: String
  let subjectCode: String?
  let color: String?
  let date: Date
  let startTime: String?
  let endTime: String?

  var dayKey: String { DayKey.string(from: date) }
}

/// Calendar-date strings for `@db.Date` values and for request bodies.
enum DayKey {
  private static let utc: DateFormatter = {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.timeZone = TimeZone(identifier: "UTC")
    f.dateFormat = "yyyy-MM-dd"
    return f
  }()

  private static let local: DateFormatter = {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd"
    return f
  }()

  /// A stored date (UTC midnight) as its calendar day.
  static func string(from stored: Date) -> String { utc.string(from: stored) }

  /// The student's own calendar day, for "today" in request bodies.
  static func today(_ now: Date = .now) -> String { local.string(from: now) }

  /// A calendar day as the UTC-midnight instant the server stores.
  static func stored(_ day: String) -> Date? { utc.date(from: day) }
}

/// Port of `countSessions()` in frontend/src/lib/attendance/bunk-calculator.ts,
/// used only to recount a subject after a local mark so the ring updates before
/// the server replies. Present, late and excused count as attended and held;
/// absent counts as held only; cancelled and unmarked count toward neither.
enum AttendanceCounting {
  struct Counts: Equatable {
    let attended: Int
    let total: Int
  }

  static func count(
    _ sessions: [(SessionRecord.Mark?, SessionRecord.SessionStatus)],
    carriedAttended: Int = 0,
    carriedTotal: Int = 0
  ) -> Counts {
    let counted = sessions.filter { $0.1 != .cancelled && $0.0 != nil }
    let attended = counted.filter { $0.0 != .absent }.count
    return Counts(attended: attended + carriedAttended, total: counted.count + carriedTotal)
  }

  static func count(_ records: [SessionRecord], carriedAttended: Int = 0, carriedTotal: Int = 0) -> Counts {
    count(
      records.map { ($0.status, $0.sessionStatus) },
      carriedAttended: carriedAttended, carriedTotal: carriedTotal
    )
  }
}
