import Foundation

/// DTOs mirroring the API payloads. Keep field names and shapes EXACT — every
/// write route validates with Zod `.strict()` and an extra field is a 400.
/// Fields the app doesn't use yet are omitted (Decodable ignores extras).

// MARK: - User

struct UserMe: Decodable {
  let id: String
  let name: String?
  let email: String?
  let plan: String
  let studentProfile: StudentProfile?
  let subscription: Subscription?
  let storageUsed: Double?
}

struct StudentProfile: Decodable {
  let stream: String?
  let universityId: String?
  let universityName: String?
  let branch: String?
  let year: Int?
  let onboardingCompleted: Bool?
}

struct Subscription: Decodable {
  let plan: String?
  let status: String?
}

// MARK: - Onboarding

/// Exact shape of `POST /api/onboarding/complete` (Zod strict). Times are
/// "HH:MM" strings; dates are "yyyy-MM-dd" strings (server treats term dates
/// as IST-local). `term` is singular — the wizard collects one term.
struct OnboardingPayload: Encodable {
  let mode: String?
  let stream: String?
  let universityId: String?
  let universityName: String?
  let branch: String?
  let year: Int?
  let batch: String?
  let gradeScaleId: String?
  let minAttendancePct: Double?
  let term: OnboardingTerm?
  let subjects: [OnboardingSubject]
  let slots: [OnboardingSlot]
}

struct OnboardingTerm: Encodable {
  let name: String
  let number: Int
  let labelType: String
  let startDate: String
  let endDate: String
}

struct OnboardingSubject: Encodable {
  let name: String
  let code: String?
  let creditHours: Double?
}

struct OnboardingSlot: Encodable {
  let subjectIndex: Int
  let day: String
  let startTime: String
  let endTime: String
  let room: String?
}

struct University: Decodable, Identifiable {
  let id: String
  let name: String
}

// MARK: - Digest (also the Today screen's briefing)

struct Digest: Decodable {
  let date: String?
  let name: String?
  let classes: [DigestClass]
  let tasks: [DigestTask]
  let warnings: [DigestWarning]
  let exams: [DigestExam]
  let undoneHabits: [DigestHabit]
  let unmarkedCount: Int
  let isEmpty: Bool
  let headline: String
}

/// `undoneHabits` is an array of objects `{title, icon, cadence}`.
struct DigestHabit: Decodable, Identifiable {
  var id: String { title }
  let title: String
  let icon: String?
  let cadence: String?
}

struct DigestClass: Decodable, Identifiable {
  var id: String { time + subject + (room ?? "") }
  let time: String
  let subject: String
  let room: String?
}

struct DigestTask: Decodable, Identifiable {
  var id: String { title + (subject ?? "") + (dueAt ?? "") }
  let title: String
  let subject: String?
  let dueAt: String?
  let overdue: Bool
}

struct DigestWarning: Decodable, Identifiable {
  var id: String { subject + sentence }
  let subject: String
  let percentage: Double
  let required: Double
  let sentence: String
  let state: String // "caution" | "critical"
}

struct DigestExam: Decodable, Identifiable {
  var id: String { title + subject }
  let title: String
  let subject: String
  let inDays: Int
}

// MARK: - Subjects

struct Subject: Decodable, Identifiable {
  let id: String
  let name: String
  let code: String?
  let color: String?
  let creditHours: Double?
  let internalMaxMarks: Double?
  let externalMaxMarks: Double?
  let minAttendancePct: Double?
  let manualAttendedAdjust: Int?
  let manualTotalAdjust: Int?
  let masteryScore: Double?
  let semesterId: String?
}

struct SubjectCreate: Encodable {
  let name: String
  let code: String?
  let color: String?
  let creditHours: Double?
}

// MARK: - Attendance

/// `GET /api/attendance/summary` returns the rows as a BARE ARRAY (not wrapped).
typealias AttendanceSummary = [AttendanceSummaryRow]

struct AttendanceSummaryRow: Decodable, Identifiable {
  var id: String { subjectId }
  let subjectId: String
  let subjectName: String
  let subjectCode: String?
  let color: String?
  let percentage: Double?
  let threshold: Double?
  let total: Int
  let attended: Int
  let state: String? // "safe" | "caution" | "critical" | "none"
  let isSafe: Bool
  let canBunk: Int?
  let mustAttend: Int?
  let margin: String
  let carriedAttended: Int
  let carriedTotal: Int
}

struct AttendanceMark: Encodable {
  let subjectId: String
  let status: String? // "PRESENT" | "ABSENT" | "LATE" | "EXCUSED" | null (unmark)
  let sessionStatus: String?
  let date: String?
  let slotId: String?
}

/// `GET /api/attendance/day?date=` — `{records: [...]}`. Subject names are
/// joined client-side against the subjects list.
struct AttendanceDay: Decodable {
  let records: [AttendanceRecord]
}

struct AttendanceRecord: Decodable, Identifiable {
  let id: String
  let subjectId: String
  let slotId: String?
  let status: String?
  let sessionStatus: String?
  let date: String
  let startTime: String
  let endTime: String
  let note: String?
}

// MARK: - Tasks

struct TaskItem: Decodable, Identifiable {
  let id: String
  let title: String
  let details: String?
  let dueAt: Date?
  let completed: Bool
  let priority: String?
  let subjectId: String?
  let createdAt: Date?

  /// Client-side: due date has passed and the task is still open.
  var overdue: Bool {
    guard !completed, let dueAt else { return false }
    return dueAt < Date()
  }
}

struct TaskCreate: Encodable {
  let title: String
  let details: String?
  let dueAt: String?
  let priority: String?
  let subjectId: String?
}

struct TaskPatch: Encodable {
  let completed: Bool?
  let title: String?
  let details: String?
  let dueAt: String?
  let priority: String?
}

// MARK: - Notes

/// List shape (`GET /api/notes`) — content comes from the detail endpoint.
struct Note: Decodable, Identifiable {
  let id: String
  let title: String?
  let content: NoteContent?
  let subjectId: String?
  let pinned: Bool?
  let tags: [String]?
  let updatedAt: Date?
}

/// `Note.content` is TipTap rich-doc JSON on web-created notes and a plain
/// string on iOS-created ones. Decode both: strings pass through, doc objects
/// render as their concatenated text (editing such a note overwrites with a
/// plain string — the web editor expects the doc shape, so warn in the UI).
enum NoteContent: Decodable {
  case text(String)
  case richDoc(String)

  init(from decoder: Decoder) throws {
    let container = try decoder.singleValueContainer()
    if let s = try? container.decode(String.self) {
      self = .text(s)
      return
    }
    if let doc = try? container.decode(TipTapDoc.self) {
      self = .richDoc(doc.extractedText)
      return
    }
    // Neither shape — treat as empty rather than failing the whole note.
    self = .text("")
  }

  var displayText: String {
    switch self {
    case let .text(s): return s
    case let .richDoc(s): return s
    }
  }

  var isRichDoc: Bool {
    if case .richDoc = self { return true }
    return false
  }
}

/// Minimal TipTap document shape — only the text nodes are read.
private struct TipTapDoc: Decodable {
  struct Node: Decodable {
    let type: String?
    let text: String?
    let content: [Node]?
  }

  let content: [Node]?

  var extractedText: String {
    var parts: [String] = []
    func walk(_ nodes: [Node]?) {
      for node in nodes ?? [] {
        if let text = node.text { parts.append(text) }
        walk(node.content)
      }
    }
    walk(content)
    return parts.joined(separator: "\n")
  }
}

struct NoteCreate: Encodable {
  let title: String?
  let subjectId: String?
}

struct NotePatch: Encodable {
  let title: String?
  let content: String?
  let subjectId: String?
  let pinned: Bool?
  let tags: [String]?
}

// MARK: - Files

struct FileItem: Decodable, Identifiable {
  let id: String
  let name: String
  let mimeType: String?
  let size: Int
  let createdAt: Date
  let subjectId: String?
  let url: String? // signed download URL when present
}

/// `GET /api/files` — `{files, used, limit}` (bytes).
struct FilesResponse: Decodable {
  let files: [FileItem]
  let used: Double?
  let limit: Double?
}

// MARK: - Marks

/// `GET /api/marks` — the server computes the columns (same pure functions
/// ported in MarksCalculator.swift, used client-side only for optimistic
/// recalculation while typing marks).
struct MarksResponse: Decodable {
  let subjects: [MarksRow]
  let cgpa: Double?
  let gradedCredits: Double?
}

struct MarksRow: Decodable, Identifiable {
  var id: String { subject.id }
  let subject: MarksSubject
  let assessments: [Assessment]
  let internalColumn: MarksColumn
  let externalColumn: MarksColumn
  let splitEnabled: Bool
  let totalMarks: Double?
  let totalMax: Double?
  let totalPercent: Double?
  let basisPercent: Double?
  let basis: String? // "total" | "internal" | null
  let result: SubjectResult?

  // `internal` is a Swift keyword — the JSON keys are "internal"/"external".
  enum CodingKeys: String, CodingKey {
    case subject, assessments, splitEnabled, totalMarks, totalMax
    case totalPercent, basisPercent, basis, result
    case internalColumn = "internal"
    case externalColumn = "external"
  }
}

struct MarksSubject: Decodable {
  let id: String
  let name: String
  let code: String?
  let color: String?
  let creditHours: Double?
  let internalMaxMarks: Double?
  let externalMaxMarks: Double?
}

struct Assessment: Decodable, Identifiable {
  let id: String
  let title: String
  let type: String
  let category: String
  let maxMarks: Double
  let marksObtained: Double?
  let scheduledAt: Date?
  let dueAt: Date?
}

struct MarksColumn: Decodable {
  let scoredRaw: Double
  let availableRaw: Double
  let marks: Double?
  let max: Double?
  let percent: Double?
  let gradedCount: Int
}

struct SubjectResult: Decodable, Identifiable {
  let id: String
  let gradeLetter: String?
  let gradeValue: Double?
  let creditsSnapshot: Double
  let countsTowardGpa: Bool
  let scaleId: String?
}

struct AssessmentCreate: Encodable {
  let subjectId: String
  let title: String
  let type: String
  let category: String
  let maxMarks: Double
  let marksObtained: Double?
  let syllabus: String?
  let when: String?
}

// MARK: - AI

/// `GET /api/ai/usage` — `{used, limit, pro, aiReady}`. limit is null for PRO.
struct AiUsage: Decodable {
  let used: Int
  let limit: Int?
  let pro: Bool
  let aiReady: Bool
}

/// List shape (`GET /api/flashcards`) — `[{id, title, cardCount, createdAt}]`.
struct FlashcardDeck: Decodable, Identifiable {
  let id: String
  let title: String
  let cardCount: Int?
  let createdAt: Date
}

/// Detail shape (`GET /api/flashcards/[id]`) — deck + cards.
struct FlashcardDeckDetail: Decodable {
  let id: String
  let title: String
  let cardCount: Int?
  let createdAt: Date
  let flashcards: [Flashcard]
}

struct Flashcard: Decodable, Identifiable {
  let id: String
  let front: String
  let back: String
}

/// `GET /api/quiz/[id]` — correct answers are only revealed once completed,
/// so those fields are optional and only present after submission.
struct QuizSession: Decodable {
  let id: String
  let total: Int
  let score: Int
  let completed: Bool
  let questions: [QuizQuestion]
}

struct QuizQuestion: Decodable, Identifiable {
  let id: String
  let question: String
  let options: [String]
  let correctIndex: Int?
  let selectedIndex: Int?
  let explanation: String?
}

struct QuizSubmitResult: Decodable {
  let score: Int
  let total: Int
}

struct QuizAnswer: Encodable {
  let questionId: String
  let selectedIndex: Int
}

struct QuizSubmit: Encodable {
  let answers: [QuizAnswer]
}

/// `POST /api/ai/explain` returns `{explanation: {title, summary, sections}}`.
struct ExplanationResponse: Decodable {
  let explanation: Explanation
}

struct Explanation: Decodable {
  let title: String
  let summary: String
  let sections: [ExplanationSection]
}

struct ExplanationSection: Decodable, Identifiable {
  var id: String { heading }
  let heading: String
  let body: String
}

struct AiGenerate: Encodable {
  let sourceText: String
  let deckTitle: String?
  let cardCount: Int?
  let subjectId: String?
}

struct QuizGenerate: Encodable {
  let sourceText: String
  let questionCount: Int?
  let subjectId: String?
}

struct ExplainRequest: Encodable {
  let topic: String
  let level: String?
}

// MARK: - Community

struct CommunityResponse: Decodable {
  let files: [CommunityFile]
  let canUpload: Bool
}

struct CommunityFile: Decodable, Identifiable {
  let id: String
  let title: String
  let description: String?
  let size: Int
  let mimeType: String?
  let verified: Bool
  let downloads: Int
  let stream: String?
  let createdAt: Date
  let uploader: String?
  let university: String?
  let mine: Bool
}

// MARK: - Grade scales

struct GradeScale: Decodable, Identifiable {
  let id: String
  let name: String
  let country: String?
}
