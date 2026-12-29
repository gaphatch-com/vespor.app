import Foundation

/// A habit: GET /api/habits. `logDates` are the student's local calendar days
/// on which it was done.
struct Habit: Codable, Equatable, Identifiable {
  enum Frequency: String, Codable, CaseIterable {
    case daily = "DAILY", weekdays = "WEEKDAYS", timesPerWeek = "TIMES_PER_WEEK"

    var label: String {
      switch self {
      case .daily: return "Every day"
      case .weekdays: return "On set days"
      case .timesPerWeek: return "Times a week"
      }
    }
  }

  let id: String
  var title: String
  var icon: String?
  var frequencyType: Frequency
  var daysOfWeek: [Weekday]
  var timesPerWeek: Int?
  var archived: Bool
  var logDates: [String]
}

/// Done-today, streaks and weekly progress, all on calendar-day strings.
enum HabitProgress {
  /// Monday to Sunday of the week `day` is in.
  static func weekDays(of day: String) -> [String] {
    guard let weekday = Weekday.of(dayKey: day), let offset = Weekday.allCases.firstIndex(of: weekday) else { return [] }
    return (0..<7).map { DayKey.adding($0 - offset, to: day) }
  }

  static func isDone(_ habit: Habit, on day: String) -> Bool {
    habit.logDates.contains(day)
  }

  static func isScheduled(_ habit: Habit, on day: String) -> Bool {
    switch habit.frequencyType {
    case .daily, .timesPerWeek: return true
    case .weekdays: return Weekday.of(dayKey: day).map(habit.daysOfWeek.contains) ?? false
    }
  }

  /// Consecutive scheduled days done, counting back from today. Today not
  /// done yet does not break the streak; the day isn't over.
  static func streak(_ habit: Habit, today: String) -> Int {
    guard habit.frequencyType != .timesPerWeek else { return 0 }
    let logged = Set(habit.logDates)
    var count = 0
    var cursor = today
    for _ in 0..<400 {
      if isScheduled(habit, on: cursor) {
        if logged.contains(cursor) {
          count += 1
        } else if cursor != today {
          break
        }
      }
      cursor = DayKey.adding(-1, to: cursor)
    }
    return count
  }

  /// Days done in the current Monday-to-Sunday week, up to today.
  static func weekCount(_ habit: Habit, today: String) -> Int {
    guard let weekday = Weekday.of(dayKey: today),
          let offset = Weekday.allCases.firstIndex(of: weekday) else { return 0 }
    let monday = DayKey.adding(-offset, to: today)
    return Set(habit.logDates).filter { $0 >= monday && $0 <= today }.count
  }

  static func summary(_ habit: Habit, today: String) -> String {
    if habit.frequencyType == .timesPerWeek {
      return "\(weekCount(habit, today: today)) of \(habit.timesPerWeek ?? 1) this week"
    }
    let n = streak(habit, today: today)
    return n == 0 ? "No streak yet" : "\(n)-day streak"
  }
}
