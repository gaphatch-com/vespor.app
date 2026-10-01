import Foundation

/// GET /api/widget/today — the compact "today" payload. The Today tab and the
/// home-screen widgets both render from it. Contract: docs/api/v1-contract.md.
struct WidgetToday: Decodable, Equatable {
  struct ClassItem: Decodable, Equatable, Identifiable {
    let id: String
    let startTime: String
    let endTime: String
    let subject: String
    /// Lets Today mark attendance for this class directly.
    let subjectId: String
    let room: String?
  }

  struct Margin: Decodable, Equatable, Identifiable {
    let subject: String
    let sentence: String
    let state: Attendance.State
    var id: String { subject }
  }

  struct TaskItem: Decodable, Equatable, Identifiable {
    let id: String
    let title: String
    let dueAt: Date
    let overdue: Bool
  }

  let date: String
  let nextClass: ClassItem?
  let classes: [ClassItem]
  let margins: [Margin]
  let tasks: [TaskItem]

  /// Nothing scheduled and nothing due: the Today tab shows its empty state.
  var isEmpty: Bool { classes.isEmpty && tasks.isEmpty }
}
