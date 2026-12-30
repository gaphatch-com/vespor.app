import XCTest
@testable import Vespor

final class DayTimelineTests: XCTestCase {
  private func slot(_ id: String, _ start: String, _ end: String, day: Weekday = .mon) -> ClassSlot {
    ClassSlot(id: id, subjectId: "s", day: day, startTime: start, endTime: end, room: nil, effectiveFrom: nil, effectiveTo: nil, subject: nil)
  }

  func testGapsAppearOnlyBetweenEventsAndOnlyWhenUsable() {
    let items = DayTimeline.items(
      slots: [slot("b", "11:30", "12:30"), slot("a", "09:00", "10:00"), slot("c", "12:45", "13:45")], blocks: []
    )
    XCTAssertEqual(items.map(\.id), ["class-a", "gap-10:00", "class-b", "class-c"])
    XCTAssertEqual(DayTimeline.length("10:00", "11:30"), "1 h 30 min")
  }

  func testAnOverlappingShortClassDoesNotOpenAFalseGap() {
    let items = DayTimeline.items(
      slots: [slot("long", "09:00", "12:00"), slot("short", "09:30", "10:00"), slot("next", "12:00", "13:00")], blocks: []
    )
    XCTAssertEqual(items.map(\.id), ["class-long", "class-short", "class-next"])
  }

  func testClashingClassesShareTheColumn() {
    let layout = WeekGridLayout([slot("a", "09:00", "10:00"), slot("b", "09:30", "10:30"), slot("c", "11:00", "12:00")])
    let monday = layout.columns[.mon] ?? []
    XCTAssertEqual(monday.map(\.lanes), [2, 2, 1])
    XCTAssertEqual(Set(monday.prefix(2).map(\.lane)), [0, 1])
    XCTAssertEqual(layout.firstHour, 9)
    XCTAssertEqual(layout.lastHour, 12)
    XCTAssertEqual(layout.days, [.mon, .tue, .wed, .thu, .fri])
  }

  func testTheWeekendShowsOnlyWithAClassOnIt() {
    XCTAssertEqual(WeekGridLayout([slot("a", "09:00", "10:00", day: .sat)]).days.last, .sat)
  }
}

final class DaySentenceTests: XCTestCase {
  private func item(_ name: String, _ start: String, _ end: String) -> WidgetToday.ClassItem {
    .init(id: name, startTime: start, endTime: end, subject: name, subjectId: name, room: nil)
  }

  private func at(_ hour: Int, _ minute: Int = 0) -> Date {
    Calendar.current.date(bySettingHour: hour, minute: minute, second: 0, of: .now)!
  }

  func testTheDayInWords() {
    let day = [item("OS", "10:30", "11:30"), item("DBMS", "14:00", "15:00")]
    func text(_ now: Date, _ due: Int = 0) -> String {
      DaySentence.text(classes: day, tasksDue: due, firstName: "Asha", now: now)
    }
    XCTAssertEqual(text(at(8), 2), "2 classes today, next at 10:30. 2 tasks are due.")
    XCTAssertEqual(text(at(10, 45)), "OS now, then 1 more.")
    XCTAssertEqual(text(at(12), 1), "One class left, next at 14:00. One task is due.")
    XCTAssertEqual(text(at(14, 30)), "DBMS is your last class today.")
    XCTAssertEqual(text(at(16)), "That's all your classes, Asha.")
    XCTAssertEqual(
      DaySentence.text(classes: [], tasksDue: 0, overdue: 2, firstName: nil, now: at(9)),
      "No classes today. 2 tasks are overdue."
    )
    XCTAssertEqual(DaySentence.text(classes: [], tasksDue: 0, firstName: nil, now: at(9)), "No classes today.")
  }
}

final class RedesignModelTests: XCTestCase {
  func testTasksAreGroupedByWhenTheyNeedDoing() {
    let now = Calendar.current.date(bySettingHour: 12, minute: 0, second: 0, of: .now)!
    func task(_ id: String, _ days: Int?) -> TaskItem {
      TaskItem(
        id: id, subjectId: nil, title: id, details: nil,
        dueAt: days.map { Calendar.current.date(byAdding: .day, value: $0, to: now)!.addingTimeInterval(60) },
        priority: .medium, completed: false
      )
    }
    let groups = TaskList.grouped([task("none", nil), task("later", 20), task("today", 0), task("late", -2), task("week", 5)], now: now)
    XCTAssertEqual(groups.map(\.group), [.overdue, .today, .week, .later, .undated])
  }

  func testAProfileEditClearsWithNullAndShowsAtOnce() throws {
    let me = try APIClient.decoder.decode(UserMe.self, from: Data(#"{"email":"a@b.c","name":"Asha","plan":"FREE","storageUsed":0,"studentProfile":{"stream":"MEDICAL","branch":"MBBS","year":2,"university":{"name":"AIIMS"}}}"#.utf8))
    var edit = ProfileEdit(me)
    XCTAssertEqual(edit.universityName, "AIIMS")
    edit.branch = nil
    edit.year = 3
    let applied = edit.applied(to: me)
    XCTAssertNil(applied.studentProfile?.branch)
    XCTAssertEqual(applied.studentProfile?.year, 3)
    let json = try JSONSerialization.jsonObject(with: APIClient.encoder.encode(edit)) as? [String: Any]
    XCTAssertTrue(json?["branch"] is NSNull)
    XCTAssertEqual(json?["stream"] as? String, "MEDICAL")
  }

  func testADeckNeedsATitleAndNoHalfWrittenCards() {
    var draft = DeckDraft()
    XCTAssertFalse(draft.isValid)
    draft.title = "Trees"
    draft.cards = [.init(front: "Q", back: "A"), .init()]
    XCTAssertTrue(draft.isValid)
    XCTAssertEqual(draft.complete.count, 1)
    draft.cards.append(.init(front: "Q2", back: ""))
    XCTAssertFalse(draft.isValid)
  }

  func testAFeatureSwitchedOffOnTheServerReadsAsUnavailable() {
    XCTAssertEqual(APIError.from(status: 403, body: Data(#"{"error":"not_in_beta"}"#.utf8), retryAfter: nil), .notConfigured)
  }

  func testAHabitWeekRunsMondayToSunday() {
    let days = HabitProgress.weekDays(of: "2026-12-29") // a Tuesday
    XCTAssertEqual(days.first, "2026-12-28")
    XCTAssertEqual(days.last, "2027-01-03")
  }
}
