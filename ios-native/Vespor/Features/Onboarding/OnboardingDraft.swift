import Foundation

/// Everything the onboarding screens collect, saved locally after every change
/// so a killed app resumes where it left off. `makeRequest()` turns it into
/// the body of POST /api/onboarding/complete (Zod schema in
/// frontend/src/app/api/onboarding/complete/route.ts).
struct OnboardingDraft: Codable, Equatable {
  enum Step: Int, CaseIterable, Codable {
    case welcome, stream, college, grading, term, subjects, timetable, review
  }

  enum Stream: String, Codable, CaseIterable {
    case engineering = "ENGINEERING"
    case medical = "MEDICAL"
    case commerce = "COMMERCE"
    case other = "OTHER"

    /// Commerce is reserved on the server and not offered yet.
    static let offered: [Stream] = [.engineering, .medical, .other]
  }

  enum Weekday: String, Codable, CaseIterable {
    case mon = "MON", tue = "TUE", wed = "WED", thu = "THU", fri = "FRI", sat = "SAT", sun = "SUN"
  }

  struct SubjectDraft: Codable, Equatable, Identifiable {
    var id = UUID()
    var name: String
    var code: String = ""
  }

  struct SlotDraft: Codable, Equatable, Identifiable {
    var id = UUID()
    var subjectID: UUID
    var day: Weekday
    var start: String
    var end: String
    var room: String = ""
  }

  /// The server's limits for one setup request.
  static let maxSubjects = 30
  static let maxSlots = 80

  var step: Step = .welcome
  var stream: Stream?
  var college = ""
  var branch = ""
  var year: Int?
  var gradeScaleId: String?
  var hasAttendanceRule = true
  var minAttendancePct: Double = 75
  var termNumber = 1
  var termStart = Calendar.current.startOfDay(for: .now)
  var termEnd = Calendar.current.date(byAdding: .day, value: 120, to: Calendar.current.startOfDay(for: .now))!
  var subjects: [SubjectDraft] = []
  var slots: [SlotDraft] = []

  // MARK: Validation

  func isValid(_ step: Step) -> Bool {
    switch step {
    case .welcome, .grading:
      return true
    case .stream:
      return stream != nil
    case .college:
      return !college.trimmed.isEmpty
    case .term:
      return (1...20).contains(termNumber) && termEnd > termStart
    case .subjects:
      return subjects.contains { !$0.name.trimmed.isEmpty }
    case .timetable:
      let ids = Set(subjects.map(\.id))
      return slots.allSatisfy { slot in
        ids.contains(slot.subjectID)
          && Self.isTime(slot.start) && Self.isTime(slot.end)
          && slot.start < slot.end
      }
    case .review:
      return Step.allCases.filter { $0 != .review }.allSatisfy(isValid)
    }
  }

  private static func isTime(_ s: String) -> Bool {
    s.range(of: #"^([01]\d|2[0-3]):[0-5]\d$"#, options: .regularExpression) != nil
  }

  // MARK: Request

  func makeRequest() -> OnboardingRequest {
    let kept = subjects.filter { !$0.name.trimmed.isEmpty }
    let index = Dictionary(uniqueKeysWithValues: kept.enumerated().map { ($1.id, $0) })
    let slotBodies = slots.compactMap { slot -> OnboardingRequest.Slot? in
      guard let i = index[slot.subjectID] else { return nil }
      return .init(
        subjectIndex: i, day: slot.day.rawValue, startTime: slot.start, endTime: slot.end,
        room: slot.room.trimmed.nilIfEmpty
      )
    }
    return OnboardingRequest(
      stream: stream?.rawValue,
      universityName: college.trimmed.nilIfEmpty,
      branch: branch.trimmed.nilIfEmpty,
      year: year,
      gradeScaleId: gradeScaleId,
      minAttendancePct: hasAttendanceRule ? minAttendancePct : nil,
      term: .init(
        name: "Semester \(termNumber)", number: termNumber, labelType: "semester",
        startDate: Self.dayString(termStart), endDate: Self.dayString(termEnd)
      ),
      subjects: kept.map { .init(name: $0.name.trimmed, code: $0.code.trimmed.nilIfEmpty) },
      slots: slotBodies
    )
  }

  static func dayString(_ date: Date) -> String {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.timeZone = .current
    f.dateFormat = "yyyy-MM-dd"
    return f.string(from: date)
  }
}

struct OnboardingRequest: Encodable {
  struct Term: Encodable {
    let name: String
    let number: Int
    let labelType: String
    let startDate: String
    let endDate: String
  }

  struct Subject: Encodable {
    let name: String
    let code: String?
  }

  struct Slot: Encodable {
    let subjectIndex: Int
    let day: String
    let startTime: String
    let endTime: String
    let room: String?
  }

  let mode = "student"
  let stream: String?
  let universityName: String?
  let branch: String?
  let year: Int?
  let gradeScaleId: String?
  /// Sent as null (not omitted) when the student has no requirement.
  let minAttendancePct: Double?
  let term: Term?
  let subjects: [Subject]?
  let slots: [Slot]?

  enum CodingKeys: String, CodingKey {
    case mode, stream, universityName, branch, year, gradeScaleId, minAttendancePct, term, subjects, slots
  }

  func encode(to encoder: Encoder) throws {
    var c = encoder.container(keyedBy: CodingKeys.self)
    try c.encode(mode, forKey: .mode)
    try c.encodeIfPresent(stream, forKey: .stream)
    try c.encodeIfPresent(universityName, forKey: .universityName)
    try c.encodeIfPresent(branch, forKey: .branch)
    try c.encodeIfPresent(year, forKey: .year)
    try c.encodeIfPresent(gradeScaleId, forKey: .gradeScaleId)
    try c.encode(minAttendancePct, forKey: .minAttendancePct)
    try c.encodeIfPresent(term, forKey: .term)
    try c.encodeIfPresent(subjects, forKey: .subjects)
    try c.encodeIfPresent(slots, forKey: .slots)
  }
}

extension String {
  var trimmed: String { trimmingCharacters(in: .whitespacesAndNewlines) }
  var nilIfEmpty: String? { isEmpty ? nil : self }
}
