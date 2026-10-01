import Foundation

/// A local notification the app schedules.
struct PlannedReminder: Equatable {
  let id: String
  let fireDate: Date
  let title: String
  let body: String
  /// Deep link opened when the notification is tapped.
  let link: String
}

/// Reminders from the timetable and tasks: 10 minutes before each class and
/// 2 hours before each deadline, over the coming days. Rebuilt on every
/// refresh, so edits to the timetable or tasks are picked up.
enum ReminderPlanner {
  static let idPrefix = "vespor."
  /// iOS keeps at most 64 pending notifications per app; leave headroom.
  static let limit = 60
  static let classLeadMinutes = 10
  static let taskLeadMinutes = 120

  static func plan(
    slots: [ClassSlot],
    tasks: [TaskItem],
    now: Date,
    calendar: Calendar = .current,
    days: Int = 7
  ) -> [PlannedReminder] {
    var out: [PlannedReminder] = []

    for offset in 0..<days {
      guard let date = calendar.date(byAdding: .day, value: offset, to: now) else { continue }
      let day = ClassTime.dayKey(date, calendar: calendar)
      for slot in Timetable.slots(on: day, from: slots) {
        guard let start = ClassTime.date(day: day, hm: slot.startTime, calendar: calendar) else { continue }
        let fire = start.addingTimeInterval(TimeInterval(-classLeadMinutes * 60))
        guard fire > now else { continue }
        let name = slot.subject?.name ?? "Class"
        let times = "\(slot.startTime)–\(slot.endTime)"
        out.append(PlannedReminder(
          id: "\(idPrefix)class.\(slot.id).\(day)",
          fireDate: fire,
          title: "\(name) in \(classLeadMinutes) minutes",
          body: slot.room.map { "\($0) · \(times)" } ?? times,
          link: "vespor://subject/\(slot.subjectId)"
        ))
      }
    }

    let horizon = calendar.date(byAdding: .day, value: days, to: now) ?? now
    for task in tasks where !task.completed {
      guard let due = task.dueAt, due <= horizon else { continue }
      let fire = due.addingTimeInterval(TimeInterval(-taskLeadMinutes * 60))
      guard fire > now else { continue }
      out.append(PlannedReminder(
        id: "\(idPrefix)task.\(task.id)",
        fireDate: fire,
        title: "Due in 2 hours: \(task.title)",
        body: "Tap to open your tasks.",
        link: "vespor://task/\(task.id)"
      ))
    }

    return Array(out.sorted { $0.fireDate < $1.fireDate }.prefix(limit))
  }
}
