import ActivityKit
import Foundation

/// The Live Activity for one class: on the lock screen and in the Dynamic
/// Island, counting down to the start, then to the end.
struct ClassActivityAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var phase: LiveClassTarget.Phase
    var start: Date
    var end: Date
  }

  /// The class slot id, so the app can tell one class's activity from another.
  let classId: String
  let subjectId: String
  let subject: String
  let room: String?
  /// Timetable times as written ("12:00"), shown as labels.
  let startTime: String
  let endTime: String
}
