import XCTest
@testable import Vespor

final class QuickAddTests: XCTestCase {
  private var cal: Calendar = {
    var c = Calendar(identifier: .gregorian)
    c.timeZone = TimeZone(identifier: "Asia/Kolkata")!
    return c
  }()
  /// Tuesday 29 December 2026, 14:00.
  private lazy var now = cal.date(from: DateComponents(year: 2026, month: 12, day: 29, hour: 14))!
  private let subjects = [
    SubjectRef(id: "1", name: "Data Structures"), SubjectRef(id: "2", name: "DBMS"), SubjectRef(id: "3", name: "Digital Logic"),
  ]

  private func check(
    _ text: String, _ title: String, _ due: String?, _ subject: String? = nil, file: StaticString = #filePath, line: UInt = #line
  ) {
    let r = QuickAdd.parse(text, subjects: subjects, now: now, calendar: cal)
    let f = DateFormatter()
    f.calendar = cal
    f.timeZone = cal.timeZone
    f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd HH:mm"
    XCTAssertEqual(r.title, title, file: file, line: line)
    XCTAssertEqual(r.dueAt.map(f.string(from:)), due, file: file, line: line)
    XCTAssertEqual(r.subjectId, subject, file: file, line: line)
  }

  func testDatesTimesAndSubjects() {
    check("Submit lab record tomorrow 5pm #dbms", "Submit lab record", "2026-12-30 17:00", "2")
    check("Essay by Friday", "Essay", "2027-01-01 23:59")
    check("Viva on 20 jan at 10:30", "Viva", "2027-01-20 10:30")
    check("Pay fees Jan 5th", "Pay fees", "2027-01-05 23:59")
    check("Revise in 3 days #ds", "Revise", "2027-01-01 23:59", "1")
    check("Call Asha at 5", "Call Asha", "2026-12-29 17:00")
    check("Print notes 9am", "Print notes", "2026-12-30 09:00") // already past today
    check("Quiz Tuesday", "Quiz", "2027-01-05 23:59") // the next one, not today
  }

  func testWordsThatOnlyLookLikeDatesStay() {
    check("Read chapter 5", "Read chapter 5", nil)
    check("Problems 1 to 20", "Problems 1 to 20", nil)
    check("Draw the sun diagram", "Draw the sun diagram", nil)
    check("Fix 31 feb bug", "Fix 31 feb bug", nil)
    check("tomorrow", "tomorrow", nil)
    check("Lab #d", "Lab #d", nil) // two subjects match
    check("Lab #art", "Lab #art", nil)
  }

  func testPriority() {
    let r = QuickAdd.parse("Project report !", now: now, calendar: cal)
    XCTAssertTrue(r.isHigh)
    XCTAssertEqual(r.title, "Project report")
  }
}

final class CalendarTests: XCTestCase {
  private func holiday(_ id: String, _ day: String, _ title: String = "Diwali") -> Holiday {
    Holiday(id: id, title: title, date: DayKey.stored(day)!)
  }

  func testABreakIsOneEntry() {
    let breaks = HolidayBreak.group([holiday("c", "2027-01-03"), holiday("a", "2027-01-01"), holiday("b", "2027-01-02"), holiday("d", "2027-01-26", "Republic Day")])
    XCTAssertEqual(breaks.map(\.days.count), [3, 1])
    XCTAssertEqual(breaks[0].last, "2027-01-03")
  }

  func testMonthGridIsWholeWeeksFromMonday() {
    let jan = MonthGrid.days(year: 2027, month: 1) // starts on a Friday
    XCTAssertEqual(jan.first, "2026-12-28")
    XCTAssertEqual(jan.count % 7, 0)
    XCTAssertTrue(jan.contains("2027-01-31"))
    XCTAssertEqual(MonthGrid.days(year: 2027, month: 2).count, 28) // Monday 1 to Sunday 28
  }

  private func exam(_ id: String, _ at: String?, graded: Bool = false, type: String = "MIDTERM") -> Assessment {
    Assessment(
      id: id, subjectId: "s", title: id, type: type, category: "INTERNAL", maxMarks: 100,
      marksObtained: graded ? 50 : nil, scheduledAt: at.flatMap { ISO8601DateFormatter().date(from: $0) }
    )
  }

  func testExamDaysAndTimes() {
    var cal = Calendar(identifier: .gregorian)
    cal.timeZone = TimeZone(identifier: "Asia/Kolkata")!
    // A day alone never shifts; a moment is read on the student's clock.
    XCTAssertEqual(Assessment.day(of: DayKey.stored("2027-01-20")!, calendar: cal), "2027-01-20")
    XCTAssertNil(exam("a", "2027-01-20T00:00:00Z").startTime(calendar: cal))
    let early = exam("b", "2027-01-19T20:30:00Z") // 02:00 on the 20th in India
    XCTAssertEqual(Assessment.day(of: early.scheduledAt!, calendar: cal), "2027-01-20")
    XCTAssertEqual(exam("c", "2027-01-20T04:00:00Z").startTime(calendar: cal), "09:30")
  }

  func testUpcomingAndPastExams() {
    let all = [
      exam("later", "2027-02-01T00:00:00Z"), exam("soon", "2027-01-05T00:00:00Z"), exam("gone", "2026-12-01T00:00:00Z"),
      exam("graded", "2027-01-06T00:00:00Z", graded: true), exam("quiz", "2027-01-06T00:00:00Z", type: "QUIZ"),
    ]
    XCTAssertEqual(Exams.upcoming(all, today: "2027-01-01").map(\.id), ["soon", "later"])
    XCTAssertEqual(Exams.past(all, today: "2027-01-01").map(\.id), ["graded", "gone"])
    XCTAssertEqual(Exams.countdown(to: "2027-01-02", from: "2027-01-01"), "Tomorrow")
    XCTAssertEqual(Exams.countdown(to: "2027-01-13", from: "2027-01-01"), "12 days")
  }

  func testHolidaysGetNoClassReminders() {
    let slot = ClassSlot(id: "x", subjectId: "s", day: .fri, startTime: "09:00", endTime: "10:00", room: nil, effectiveFrom: nil, effectiveTo: nil, subject: nil)
    var cal = Calendar(identifier: .gregorian)
    cal.timeZone = TimeZone(identifier: "UTC")!
    let now = ISO8601DateFormatter().date(from: "2026-12-29T08:00:00Z")!
    XCTAssertEqual(ReminderPlanner.plan(slots: [slot], tasks: [], now: now, calendar: cal).count, 1)
    XCTAssertTrue(ReminderPlanner.plan(slots: [slot], tasks: [], daysOff: ["2027-01-01"], now: now, calendar: cal).isEmpty)
  }

  func testChecklistNamesTheNextStep() {
    let list = SetupChecklist(done: [.subjects, .task])
    XCTAssertEqual(list.next, .timetable)
    XCTAssertTrue(SetupChecklist(done: Set(SetupChecklist.Step.allCases)).isComplete)
  }
}

final class NoteTextTests: XCTestCase {
  func testPlainTextSurvivesTheRoundTrip() {
    let text = "# Trees\nA tree is a graph.\n\n- root\n- leaf\nEnd"
    XCTAssertEqual(NoteText.plain(NoteText.document(text)), text)
    XCTAssertEqual(NoteText.plain(NoteText.document("")), "")
    XCTAssertFalse(NoteText.losesFormatting(NoteText.document(text)))
  }

  func testRichNotesReadAsTextAndSayTheyWouldChange() throws {
    let json = #"{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Big "},{"type":"text","marks":[{"type":"bold"}],"text":"O"}]},{"type":"orderedList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"one"}]}]}]}]}"#
    let doc = try JSONDecoder().decode(JSONValue.self, from: Data(json.utf8))
    XCTAssertEqual(NoteText.plain(doc), "Big O\n1. one")
    XCTAssertTrue(NoteText.losesFormatting(doc))
  }
}

final class SubjectCardTests: XCTestCase {
  private func subject(_ attended: Int, _ total: Int, rule: Double? = 75) -> SubjectAttendance {
    let s = Attendance.summarize(attended: attended, total: total, requiredPct: rule)
    return SubjectAttendance(
      subjectId: "s", subjectName: "Maths", subjectCode: nil, percentage: s.percentage, threshold: rule, total: total,
      attended: attended, state: s.state, canBunk: s.canBunk, mustAttend: s.mustAttend,
      margin: Attendance.marginSentence(s), carriedAttended: 0, carriedTotal: 0
    )
  }

  func testTheCardLeadsWithTheAnswer() {
    XCTAssertEqual(SubjectAnswer(subject(19, 21)).figure, "4")
    XCTAssertEqual(SubjectAnswer(subject(15, 22)).caption, "classes in a row to recover")
    XCTAssertEqual(SubjectAnswer(subject(3, 4)).figure, "0")
    XCTAssertEqual(SubjectAnswer(subject(3, 4, rule: nil)).caption, "attended, no rule set")
    XCTAssertEqual(SubjectAnswer(subject(0, 0)).caption, "nothing counted yet")
  }

  func testOverallCountsClassesNotAverages() {
    XCTAssertEqual(SubjectAttendance.overall([subject(0, 1), subject(9, 9)]), 90)
    XCTAssertNil(SubjectAttendance.overall([subject(0, 0)]))
  }

  func testNextClassSkipsHolidaysAndFinishedClasses() {
    var cal = Calendar(identifier: .gregorian)
    cal.timeZone = TimeZone(identifier: "UTC")!
    let slots = [Weekday.tue, .thu, .fri].map {
      ClassSlot(id: $0.rawValue, subjectId: "s", day: $0, startTime: "12:00", endTime: "13:00", room: nil, effectiveFrom: nil, effectiveTo: nil, subject: nil)
    }
    func at(_ iso: String, off: Set<String> = []) -> String? {
      NextClass.text(subjectId: "s", slots: slots, daysOff: off, now: ISO8601DateFormatter().date(from: iso)!, calendar: cal)
    }
    XCTAssertEqual(at("2026-12-29T09:00:00Z"), "today 12:00") // Tuesday
    XCTAssertEqual(at("2026-12-29T12:30:00Z"), "now, until 13:00")
    XCTAssertEqual(at("2026-12-29T14:00:00Z"), "Thu 12:00")
    XCTAssertEqual(at("2026-12-30T14:00:00Z"), "tomorrow 12:00")
    XCTAssertEqual(at("2026-12-29T14:00:00Z", off: ["2026-12-31"]), "Fri 12:00")
    XCTAssertNil(NextClass.text(subjectId: "other", slots: slots, daysOff: []))
  }
}
