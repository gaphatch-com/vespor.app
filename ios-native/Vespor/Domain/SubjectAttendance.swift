import Foundation

/// One row of GET /api/attendance/summary: a subject with its counts, state
/// and margin sentence, computed by the server.
struct SubjectAttendance: Codable, Equatable, Identifiable {
  let subjectId: String
  let subjectName: String
  let subjectCode: String?
  var percentage: Double?
  /// The requirement in percent; nil when there is none.
  let threshold: Double?
  var total: Int
  var attended: Int
  var state: Attendance.State
  var canBunk: Int?
  var mustAttend: Int?
  var margin: String
  let carriedAttended: Int
  let carriedTotal: Int
  var color: String? = nil

  var id: String { subjectId }

  /// Every counted class across subjects, not an average of percentages:
  /// a lab with three classes must not weigh as much as a lecture with forty.
  static func overall(_ subjects: [SubjectAttendance]) -> Double? {
    let total = subjects.reduce(0) { $0 + $1.total }
    guard total > 0 else { return nil }
    return Double(subjects.reduce(0) { $0 + $1.attended }) / Double(total) * 100
  }

  /// The same subject recounted from its sessions, for an optimistic update
  /// after a local mark. Uses the server's rules and words.
  func recounted(with sessions: [SessionRecord]) -> SubjectAttendance {
    let counts = AttendanceCounting.count(
      sessions, carriedAttended: carriedAttended, carriedTotal: carriedTotal
    )
    let s = Attendance.summarize(attended: counts.attended, total: counts.total, requiredPct: threshold)
    var copy = self
    copy.attended = s.attended
    copy.total = s.total
    copy.percentage = s.percentage
    copy.state = s.state
    copy.canBunk = s.canBunk
    copy.mustAttend = s.mustAttend
    copy.margin = Attendance.marginSentence(s)
    return copy
  }
}

/// "What if I skip N more?" for the subject detail stepper.
enum BunkWhatIf {
  static func project(attended: Int, total: Int, required: Double?, skips: Int) -> Attendance.Summary {
    Attendance.summarize(attended: attended, total: total + max(0, skips), requiredPct: required)
  }

  static func project(_ subject: SubjectAttendance, skips: Int) -> Attendance.Summary {
    project(attended: subject.attended, total: subject.total, required: subject.threshold, skips: skips)
  }

  /// The projection in words; the stepper never relies on the ring colour alone.
  static func sentence(skips: Int, projected: Attendance.Summary) -> String {
    let lead = "Skip \(skips) more and you're at \(percentText(projected.percentage))"
    switch projected.state {
    case .critical: return lead + ", below your requirement."
    case .caution: return lead + ", right on the edge."
    case .safe: return lead + ", still safe."
    case .neutral: return lead + "."
    }
  }

  /// 75 → "75%", 69.23 → "69.23%", nil → "—".
  static func percentText(_ value: Double?) -> String {
    guard let value else { return "—" }
    if value == value.rounded() { return "\(Int(value))%" }
    return String(format: "%g%%", value)
  }
}

extension WidgetSubject {
  init(_ subject: SubjectAttendance) {
    let answer = SubjectAnswer(subject)
    self.init(
      subjectId: subject.subjectId, name: subject.subjectName, percentage: subject.percentage, state: subject.state,
      margin: subject.margin, required: subject.threshold, figure: answer.figure, caption: answer.caption
    )
  }
}
