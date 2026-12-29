import Observation
import SwiftUI

/// The Subjects tab's shared state: the attendance summary for every subject,
/// and the one place a mark is applied, so the list, the detail ring and the
/// session history all move together before the server replies.
@MainActor
@Observable
final class SubjectsModel {
  let summary = CachedResource<[SubjectAttendance]>(path: "api/attendance/summary")
  let slots = CachedResource<[ClassSlot]>(path: "api/class-slots")
  let holidays = CachedResource<[Holiday]>(path: "api/holidays")

  /// The timetable behind "next class" on the cards.
  func loadTimetable(using app: AppModel) async {
    async let a: Void = slots.load(api: app.api, cache: app.cache)
    await holidays.load(api: app.api, cache: app.cache)
    await a
  }

  func nextClass(_ subjectId: String) -> String? {
    NextClass.text(
      subjectId: subjectId, slots: slots.value ?? [], daysOff: Set((holidays.value ?? []).map(\.dayKey))
    )
  }

  func load(using app: AppModel) async {
    await summary.load(api: app.api, cache: app.cache)
    if let error = summary.error { app.handle(error) }
  }

  func subject(_ id: String) -> SubjectAttendance? {
    summary.value?.first { $0.id == id }
  }

  /// Apply a mark locally (history, ring, sentence), then queue the PATCH.
  func mark(
    _ record: SessionRecord,
    as choice: MarkChoice,
    in sessions: CachedResource<SessionRecordList>,
    using app: AppModel
  ) async {
    guard var list = sessions.value,
          let index = list.records.firstIndex(where: { $0.id == record.id }) else { return }
    list.records[index] = choice.applied(to: record)
    await sessions.replace(list, cache: app.cache)

    if var all = summary.value, let i = all.firstIndex(where: { $0.id == record.subjectId }) {
      all[i] = all[i].recounted(with: list.records)
      await summary.replace(all, cache: app.cache)
    }
    await app.enqueue(method: "PATCH", path: "api/attendance/\(record.id)", body: choice.patchBody)
  }
}

extension SessionRecord.Mark {
  var label: String {
    switch self {
    case .present: return "Present"
    case .late: return "Late"
    case .absent: return "Absent"
    case .excused: return "Excused"
    }
  }

  var chipTone: Chip.Tone {
    switch self {
    case .present, .late, .excused: return .safe
    case .absent: return .critical
    }
  }

  var systemImage: String {
    switch self {
    case .present: return "checkmark"
    case .late: return "clock"
    case .absent: return "xmark"
    case .excused: return "doc.text"
    }
  }
}

extension SessionRecord {
  /// The session's state as a short phrase with an icon, never colour alone.
  var statusLabel: (text: String, systemImage: String, tone: Chip.Tone) {
    if sessionStatus == .cancelled { return ("Cancelled", "slash.circle", .neutral) }
    guard let status else { return ("Not marked", "questionmark", .neutral) }
    return (status.label, status.systemImage, status.chipTone)
  }
}
