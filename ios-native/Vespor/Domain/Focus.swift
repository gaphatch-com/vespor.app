import Foundation

/// A focus countdown on wall-clock time, so it keeps counting while the app
/// is in the background and survives being rebuilt from saved state.
struct FocusTimer: Codable, Equatable {
  let duration: TimeInterval
  /// When the current run started; nil while paused.
  private(set) var runStartedAt: Date?
  /// Time counted in earlier runs, before the last pause.
  private(set) var banked: TimeInterval = 0

  static func start(minutes: Int, at now: Date) -> FocusTimer {
    FocusTimer(duration: TimeInterval(max(1, minutes)) * 60, runStartedAt: now)
  }

  var isRunning: Bool { runStartedAt != nil }

  func elapsed(at now: Date) -> TimeInterval {
    let running = runStartedAt.map { max(0, now.timeIntervalSince($0)) } ?? 0
    return min(duration, banked + running)
  }

  func remaining(at now: Date) -> TimeInterval { duration - elapsed(at: now) }
  func isFinished(at now: Date) -> Bool { elapsed(at: now) >= duration }
  func elapsedMinutes(at now: Date) -> Int { Int(elapsed(at: now) / 60) }

  mutating func pause(at now: Date) {
    guard runStartedAt != nil else { return }
    banked = elapsed(at: now)
    runStartedAt = nil
  }

  mutating func resume(at now: Date) {
    guard runStartedAt == nil, !isFinished(at: now) else { return }
    runStartedAt = now
  }
}

/// One logged focus session: GET /api/study-sessions.
struct StudySessionEntry: Codable, Equatable {
  let date: Date
  let minutes: Int
}

enum StudyStats {
  static func minutes(on day: Date, in entries: [StudySessionEntry], calendar: Calendar = .current) -> Int {
    entries.filter { calendar.isDate($0.date, inSameDayAs: day) }.reduce(0) { $0 + $1.minutes }
  }

  static func minutesInWeek(of day: Date, in entries: [StudySessionEntry], calendar: Calendar = .current) -> Int {
    guard let week = calendar.dateInterval(of: .weekOfYear, for: day) else { return 0 }
    return entries.filter { week.contains($0.date) }.reduce(0) { $0 + $1.minutes }
  }

  /// "45 min", "1 h", "1 h 35 min".
  static func text(_ minutes: Int) -> String {
    let h = minutes / 60, m = minutes % 60
    if h == 0 { return "\(m) min" }
    return m == 0 ? "\(h) h" : "\(h) h \(m) min"
  }

  /// A Monday-first calendar in the student's time zone.
  static var calendar: Calendar {
    var cal = Calendar.current
    cal.firstWeekday = 2
    return cal
  }
}
