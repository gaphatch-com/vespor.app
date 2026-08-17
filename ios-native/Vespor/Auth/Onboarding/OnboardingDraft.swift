import Foundation

/// The draft is every answer the wizard collects, in one persistable object.
/// Mirrors `frontend/src/components/onboarding/onboarding-draft.ts` 1:1 —
/// lives in UserDefaults keyed by clerkId until POST /api/onboarding/complete
/// succeeds, so a relaunch at step 8 no longer costs the student everything.

enum DayOfWeek: String, CaseIterable, Codable {
  case mon = "MON"
  case tue = "TUE"
  case wed = "WED"
  case thu = "THU"
  case fri = "FRI"
  case sat = "SAT"
  case sun = "SUN"

  var label: String {
    switch self {
    case .mon: return "Mon"
    case .tue: return "Tue"
    case .wed: return "Wed"
    case .thu: return "Thu"
    case .fri: return "Fri"
    case .sat: return "Sat"
    case .sun: return "Sun"
    }
  }
}

struct DraftSubject: Codable {
  var name: String
  var code: String
  var creditHours: String
}

struct DraftSlot: Codable {
  var subjectIndex: Int
  var day: DayOfWeek
  var startTime: String
  var endTime: String
  var room: String
}

struct OnboardingDraft: Codable {
  var step: Int
  var maxStepReached: Int
  var mode: String
  var stream: String?
  var search: String
  var universityId: String?
  var universityName: String
  var branch: String
  var batch: String
  var year: Int?
  var gradeScaleId: String?
  var minAttendancePct: Int?
  var labelType: String
  var termNumber: Int
  var termStart: String
  var termEnd: String
  var termSkipped: Bool
  var subjects: [DraftSubject]
  var slots: [DraftSlot]
}

enum OnboardingSteps {
  static let steps = [
    (id: "mode", label: "Mode", optional: false),
    (id: "stream", label: "Stream", optional: false),
    (id: "college", label: "College", optional: false),
    (id: "branch", label: "Branch", optional: false),
    (id: "year", label: "Year", optional: false),
    (id: "grading", label: "Grading", optional: true),
    (id: "term", label: "Term", optional: true),
    (id: "subjects", label: "Subjects", optional: false),
    (id: "timetable", label: "Timetable", optional: true),
  ]
  static let total = steps.count
}

/// yyyy-MM-dd in the user's LOCAL calendar. The old wizard used UTC, which put
/// every IST student's term start on *yesterday* whenever they onboarded
/// before 05:30 (BUG-065 — the web fix ports here).
private let localDateFormatter: DateFormatter = {
  let f = DateFormatter()
  f.calendar = Calendar(identifier: .gregorian)
  f.dateFormat = "yyyy-MM-dd"
  return f
}()

func localDate(_ d: Date) -> String {
  localDateFormatter.string(from: d)
}

func defaultTermDates() -> (start: String, end: String) {
  let start = Date()
  let end = Calendar.current.date(byAdding: .month, value: 5, to: start) ?? start
  return (localDate(start), localDate(end))
}

func makeEmptyDraft() -> OnboardingDraft {
  let term = defaultTermDates()
  return OnboardingDraft(
    step: 0,
    maxStepReached: 0,
    mode: "student",
    stream: nil,
    search: "",
    universityId: nil,
    universityName: "",
    branch: "",
    batch: "",
    year: nil,
    gradeScaleId: nil,
    minAttendancePct: 75,
    labelType: "semester",
    termNumber: 1,
    termStart: term.start,
    termEnd: term.end,
    termSkipped: false,
    subjects: [],
    slots: []
  )
}

// MARK: - Persistence (UserDefaults — one draft per account, keyed by clerkId)

private let storagePrefix = "vespor:onboarding:v1:"

func draftStorageKey(clerkId: String?) -> String {
  "\(storagePrefix)\(clerkId ?? "anon")"
}

func saveDraft(_ draft: OnboardingDraft, for clerkId: String?) {
  guard let data = try? JSONEncoder().encode(draft) else { return }
  UserDefaults.standard.set(data, forKey: draftStorageKey(clerkId: clerkId))
}

func restoreDraft(for clerkId: String?) -> OnboardingDraft? {
  guard let data = UserDefaults.standard.data(forKey: draftStorageKey(clerkId: clerkId)),
        let parsed = try? JSONDecoder().decode(OnboardingDraft.self, from: data)
  else { return nil }
  // Clamp step bounds the way the web restore does.
  var draft = parsed
  draft.step = min(max(0, draft.step), OnboardingSteps.total - 1)
  draft.maxStepReached = min(max(draft.step, draft.maxStepReached), OnboardingSteps.total - 1)
  return draft
}

func clearDraft(for clerkId: String?) {
  UserDefaults.standard.removeObject(forKey: draftStorageKey(clerkId: clerkId))
}
