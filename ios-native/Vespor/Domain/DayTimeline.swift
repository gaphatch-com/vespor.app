import Foundation

/// A day in Plan as one line through time: classes, study blocks, and the
/// free gaps between them that are long enough to use.
enum DayTimeline {
  enum Item: Equatable, Identifiable {
    case lesson(ClassSlot)
    case block(ScheduleBlock)
    case gap(start: String, end: String)

    var id: String {
      switch self {
      case let .lesson(slot): return "class-\(slot.id)"
      case let .block(block): return "block-\(block.id)"
      case let .gap(start, _): return "gap-\(start)"
      }
    }

    var start: String {
      switch self {
      case let .lesson(slot): return slot.startTime
      case let .block(block): return block.startTime
      case let .gap(start, _): return start
      }
    }

    var end: String {
      switch self {
      case let .lesson(slot): return slot.endTime
      case let .block(block): return block.endTime
      case let .gap(_, end): return end
      }
    }
  }

  static let shortestGap = 45

  static func items(slots: [ClassSlot], blocks: [ScheduleBlock]) -> [Item] {
    var events: [Item] = slots.map { .lesson($0) }
    events += blocks.map { .block($0) }
    events.sort { (a: Item, b: Item) -> Bool in
      a.start == b.start ? a.end < b.end : a.start < b.start
    }
    var out: [Item] = []
    var busyUntil: String?
    for event in events {
      if let busyUntil, let from = ClassClock.minutes(busyUntil), let to = ClassClock.minutes(event.start),
         to - from >= shortestGap {
        out.append(.gap(start: busyUntil, end: event.start))
      }
      out.append(event)
      busyUntil = max(busyUntil ?? event.end, event.end)
    }
    return out
  }

  /// "1 h 30 min" between two clock times.
  static func length(_ start: String, _ end: String) -> String {
    StudyStats.text(max(0, (ClassClock.minutes(end) ?? 0) - (ClassClock.minutes(start) ?? 0)))
  }
}

/// Where a week's classes sit on the timetable grid.
struct WeekGridLayout: Equatable {
  struct Placed: Equatable, Identifiable {
    let slot: ClassSlot
    let top: Int
    let minutes: Int
    /// Clashing classes share the column side by side.
    let lane: Int
    let lanes: Int
    var id: String { slot.id }
  }

  let days: [Weekday]
  let firstHour: Int
  let lastHour: Int
  let columns: [Weekday: [Placed]]

  init(_ slots: [ClassSlot]) {
    let timed = slots.compactMap { slot -> (ClassSlot, Int, Int)? in
      guard let a = ClassClock.minutes(slot.startTime), let b = ClassClock.minutes(slot.endTime), b > a else { return nil }
      return (slot, a, b)
    }
    // Monday to Friday always; the weekend only when something is on it.
    days = Weekday.allCases.filter { day in
      (day != .sat && day != .sun) || slots.contains { $0.day == day }
    }
    firstHour = timed.map { $0.1 / 60 }.min() ?? 9
    lastHour = max(firstHour + 1, timed.map { ($0.2 + 59) / 60 }.max() ?? 17)
    let origin = firstHour * 60
    var columns: [Weekday: [Placed]] = [:]
    for (day, entries) in Dictionary(grouping: timed, by: { $0.0.day }) {
      var cluster: [(ClassSlot, Int, Int, Int)] = []
      var clusterEnd = 0
      var placed: [Placed] = []
      func flush() {
        let lanes = (cluster.map(\.3).max() ?? 0) + 1
        placed += cluster.map { Placed(slot: $0.0, top: $0.1 - origin, minutes: $0.2 - $0.1, lane: $0.3, lanes: lanes) }
        cluster = []
      }
      for (slot, a, b) in entries.sorted(by: { $0.1 < $1.1 }) {
        if a >= clusterEnd { flush() }
        let taken = Set(cluster.filter { $0.2 > a }.map(\.3))
        let lane = (0...).first { !taken.contains($0) } ?? 0
        cluster.append((slot, a, b, lane))
        clusterEnd = max(clusterEnd, b)
      }
      flush()
      columns[day] = placed
    }
    self.columns = columns
  }
}
