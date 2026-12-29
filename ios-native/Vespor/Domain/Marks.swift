import Foundation

/// An assessment: GET /api/assessments, and nested in GET /api/marks (where
/// `subjectId` is implied by the parent and absent).
struct Assessment: Codable, Equatable, Identifiable {
  static let types = ["ASSIGNMENT", "QUIZ", "TEST", "MIDTERM", "FINAL_EXAM", "LAB", "PROJECT", "PRESENTATION"]

  let id: String
  var subjectId: String?
  var title: String
  var type: String
  var category: String
  var maxMarks: Double
  var marksObtained: Double?
  /// Exams are scheduled; everything else is due.
  var scheduledAt: Date?
  var dueAt: Date?
  /// Exams use it for the room, the syllabus, anything to remember.
  var syllabus: String?

  var isExam: Bool { scheduledAt != nil }
  /// The stored calendar day of the exam or deadline.
  var dayKey: String? { (scheduledAt ?? dueAt).map { Self.day(of: $0) } }

  static func typeLabel(_ type: String) -> String {
    type.replacingOccurrences(of: "_", with: " ").capitalized
  }
}

/// GET /api/marks: every subject's marks and the published-result CGPA.
struct MarksOverview: Codable, Equatable {
  struct Subject: Codable, Equatable {
    let id: String
    let name: String
    let code: String?
    var creditHours: Double?
  }

  struct Component: Codable, Equatable {
    let percent: Double?
    let gradedCount: Int
  }

  struct Result: Codable, Equatable {
    let id: String
    var gradeLetter: String?
    var gradeValue: Double?
    var creditsSnapshot: Double
    var countsTowardGpa: Bool
    var scaleId: String?
  }

  struct SubjectMarks: Codable, Equatable, Identifiable {
    var subject: Subject
    var assessments: [Assessment]
    let `internal`: Component
    let external: Component
    let totalPercent: Double?
    /// The percent the grade suggestion reads: total when both halves are
    /// graded, otherwise whichever half has marks.
    let basisPercent: Double?
    var result: Result?

    var id: String { subject.id }
  }

  var subjects: [SubjectMarks]
  var cgpa: Double?
  var gradedCredits: Double

  /// CGPA recomputed from the results held locally, after an offline edit.
  func recomputed() -> MarksOverview {
    var copy = self
    let results = subjects.compactMap(\.result)
    copy.cgpa = GPA.compute(results.map { .init(credits: $0.creditsSnapshot, value: $0.gradeValue, counts: $0.countsTowardGpa) })
    copy.gradedCredits = results
      .filter { $0.countsTowardGpa && $0.gradeValue != nil }
      .reduce(0) { $0 + $1.creditsSnapshot }
    return copy
  }
}

/// GET /api/grade-scales.
struct GradeScale: Codable, Equatable, Identifiable {
  struct Entry: Codable, Equatable, Hashable {
    let letter: String
    let value: Double
    /// Nil on scales with no percent bands (US letter GPA, classifications).
    let minPercent: Double?
    let maxPercent: Double?
    let isFailing: Bool
    let sort: Int
  }

  let id: String
  let key: String
  let name: String
  let maxValue: Double
  let entries: [Entry]

  /// The grade a percentage falls in: the highest band whose floor it reaches.
  func suggest(forPercent percent: Double?) -> Entry? {
    guard let percent else { return nil }
    return entries
      .compactMap { entry in entry.minPercent.map { (entry, $0) } }
      .sorted { $0.1 > $1.1 }
      .first { percent >= $0.1 }?.0
  }

  static let defaultKey = "10-point"
}

/// Port of `gpa()` in frontend/src/features/marks/marks.ts: credit-weighted,
/// counted results with a grade only, rounded to two places.
enum GPA {
  struct Input {
    let credits: Double
    let value: Double?
    let counts: Bool
  }

  static func compute(_ results: [Input]) -> Double? {
    let counted = results.filter { $0.counts && $0.value != nil }
    let credits = counted.reduce(0) { $0 + $1.credits }
    guard credits > 0 else { return nil }
    let points = counted.reduce(0) { $0 + $1.credits * ($1.value ?? 0) }
    return (points / credits * 100).rounded() / 100
  }
}
