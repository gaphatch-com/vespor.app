import Foundation

/// The choices in the marking sheet, and the PATCH /api/attendance/{id} body
/// each one sends. Marks also set the session held (a class marked present
/// happened); clearing returns it to scheduled so it reads as unknown again.
enum MarkChoice: CaseIterable, Identifiable {
  case present, late, absent, excused, cancelled, clear

  var id: Self { self }

  var title: String {
    switch self {
    case .present: return "Present"
    case .late: return "Late"
    case .absent: return "Absent"
    case .excused: return "Excused"
    case .cancelled: return "Class cancelled"
    case .clear: return "Clear mark"
    }
  }

  var mark: SessionRecord.Mark? {
    switch self {
    case .present: return .present
    case .late: return .late
    case .absent: return .absent
    case .excused: return .excused
    case .cancelled, .clear: return nil
    }
  }

  var sessionStatus: SessionRecord.SessionStatus {
    switch self {
    case .cancelled: return .cancelled
    case .clear: return .scheduled
    default: return .held
    }
  }

  func applied(to record: SessionRecord) -> SessionRecord {
    var copy = record
    copy.status = mark
    copy.sessionStatus = sessionStatus
    return copy
  }

  var patchBody: PatchBody { PatchBody(status: mark, sessionStatus: sessionStatus) }

  struct PatchBody: Encodable {
    let status: SessionRecord.Mark?
    let sessionStatus: SessionRecord.SessionStatus

    func encode(to encoder: Encoder) throws {
      var c = encoder.container(keyedBy: CodingKeys.self)
      try c.encode(status, forKey: .status) // null un-marks
      try c.encode(sessionStatus, forKey: .sessionStatus)
    }

    enum CodingKeys: String, CodingKey { case status, sessionStatus }
  }
}

/// POST /api/attendance for one of today's classes. The slot names the exact
/// class and the date is the student's own day, not the server's UTC day.
struct TodayMarkBody: Encodable {
  let subjectId: String
  let slotId: String
  let status: SessionRecord.Mark
  let date: String
}

/// The body for POST /api/tasks and PUT /api/tasks/{id}. Every field is sent,
/// nulls included, so an edit can clear a due date or a subject.
struct TaskWrite: Encodable {
  let title: String
  let details: String?
  let dueAt: Date?
  let priority: TaskItem.Priority
  let subjectId: String?

  init(_ task: TaskItem) {
    title = task.title
    details = task.details
    dueAt = task.dueAt
    priority = task.priority
    subjectId = task.subjectId
  }

  func encode(to encoder: Encoder) throws {
    var c = encoder.container(keyedBy: CodingKeys.self)
    try c.encode(title, forKey: .title)
    try c.encode(details, forKey: .details)
    try c.encode(dueAt, forKey: .dueAt)
    try c.encode(priority, forKey: .priority)
    try c.encode(subjectId, forKey: .subjectId)
  }

  enum CodingKeys: String, CodingKey { case title, details, dueAt, priority, subjectId }
}

/// Timetable times are "HH:mm" in the student's local day.
enum ClassClock {
  static func minutes(_ hm: String) -> Int? {
    let parts = hm.split(separator: ":")
    guard parts.count == 2, let h = Int(parts[0]), let m = Int(parts[1]),
          (0..<24).contains(h), (0..<60).contains(m) else { return nil }
    return h * 60 + m
  }

  static func hasStarted(_ startTime: String, now: Date = .now, calendar: Calendar = .current) -> Bool {
    guard let start = minutes(startTime) else { return false }
    let c = calendar.dateComponents([.hour, .minute], from: now)
    return (c.hour ?? 0) * 60 + (c.minute ?? 0) >= start
  }
}
