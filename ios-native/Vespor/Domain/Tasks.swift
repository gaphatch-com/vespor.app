import Foundation

/// A task from GET /api/tasks.
struct TaskItem: Codable, Equatable, Identifiable {
  enum Priority: String, Codable, CaseIterable {
    case low = "LOW", medium = "MEDIUM", high = "HIGH"

    init(from decoder: Decoder) throws {
      let raw = try decoder.singleValueContainer().decode(String.self)
      self = Priority(rawValue: raw) ?? .medium
    }

    var label: String {
      switch self {
      case .low: return "Low"
      case .medium: return "Medium"
      case .high: return "High"
      }
    }
  }

  let id: String
  var subjectId: String?
  var title: String
  var details: String?
  var dueAt: Date?
  var priority: Priority
  var completed: Bool

  /// Past due and still open.
  func isOverdue(now: Date = .now) -> Bool {
    !completed && (dueAt.map { $0 < now } ?? false)
  }
}

/// Ordering and optimistic edits for the task list, kept pure so they are
/// tested without a server.
enum TaskList {
  enum Operation {
    case add(TaskItem)
    case update(TaskItem)
    case toggle(id: String)
    case delete(id: String)
  }

  /// Open tasks by due date (undated last), then done tasks.
  static func sorted(_ tasks: [TaskItem]) -> [TaskItem] {
    tasks.sorted { a, b in
      if a.completed != b.completed { return !a.completed }
      switch (a.dueAt, b.dueAt) {
      case let (x?, y?) where x != y: return x < y
      case (.some, nil): return true
      case (nil, .some): return false
      default: return a.title.localizedCaseInsensitiveCompare(b.title) == .orderedAscending
      }
    }
  }

  static func apply(_ op: Operation, to tasks: [TaskItem]) -> [TaskItem] {
    var list = tasks
    switch op {
    case let .add(task):
      list.append(task)
    case let .update(task):
      if let i = list.firstIndex(where: { $0.id == task.id }) { list[i] = task }
    case let .toggle(id):
      if let i = list.firstIndex(where: { $0.id == id }) { list[i].completed.toggle() }
    case let .delete(id):
      list.removeAll { $0.id == id }
    }
    return sorted(list)
  }
}
