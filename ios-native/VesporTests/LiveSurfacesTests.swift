import XCTest
@testable import Vespor

private var ist: Calendar {
  var cal = Calendar(identifier: .gregorian)
  cal.timeZone = TimeZone(identifier: "Asia/Kolkata")!
  cal.firstWeekday = 2
  return cal
}

private func at(_ d: Int, _ h: Int, _ m: Int = 0, month: Int = 10) -> Date {
  ist.date(from: DateComponents(year: 2026, month: month, day: d, hour: h, minute: m))!
}

private func cls(_ id: String, _ start: String, _ end: String, subject: String = "S", room: String? = "LH-1") -> WidgetToday.ClassItem {
  WidgetToday.ClassItem(id: id, startTime: start, endTime: end, subject: subject, subjectId: "sub-\(id)", room: room)
}

private func snapshot(date: String, classes: [WidgetToday.ClassItem]) -> WidgetSnapshot {
  WidgetSnapshot(
    today: WidgetToday(date: date, nextClass: classes.first, classes: classes, margins: [], tasks: []),
    savedAt: at(1, 8)
  )
}

// MARK: - Widget timeline

final class WidgetTimelineTests: XCTestCase {
  let classes = [cls("a", "09:00", "10:00"), cls("b", "10:30", "11:30"), cls("c", "12:00", "13:00")]

  func testEntriesChangeAtEveryClassBoundary() {
    let entries = WidgetTimeline.entries(snapshot: snapshot(date: "2026-10-01", classes: classes), now: at(1, 10, 45), calendar: ist)
    XCTAssertEqual(entries.map(\.date), [at(1, 10, 45), at(1, 11, 30), at(1, 12), at(1, 13)])
    XCTAssertEqual(entries.map { $0.current?.id }, ["b", nil, "c", nil])
    XCTAssertEqual(entries.map { $0.next?.id }, ["c", "c", nil, nil])
    XCTAssertEqual(entries.map(\.done), [1, 2, 2, 3])
    XCTAssertEqual(entries.map(\.total), [3, 3, 3, 3])
    XCTAssertEqual(entries[0].remaining.map(\.id), ["b", "c"])
    XCTAssertFalse(entries[0].isStale)
  }

  func testAYesterdaySnapshotIsStale() {
    let entries = WidgetTimeline.entries(snapshot: snapshot(date: "2026-09-30", classes: classes), now: at(1, 9), calendar: ist)
    XCTAssertEqual(entries.count, 1)
    XCTAssertTrue(entries[0].isStale)
    XCTAssertNil(entries[0].next)
  }

  func testNoSnapshotYieldsOneEmptyEntry() {
    let entries = WidgetTimeline.entries(snapshot: nil, now: at(1, 9), calendar: ist)
    XCTAssertEqual(entries.count, 1)
    XCTAssertTrue(entries[0].isStale)
  }

  func testRefreshesAfterMidnight() {
    XCTAssertEqual(WidgetTimeline.refreshDate(after: at(1, 21), calendar: ist), at(2, 0, 1))
  }
}

// MARK: - Live Activity

final class LiveClassPlannerTests: XCTestCase {
  let classes = [cls("a", "09:00", "10:00"), cls("b", "10:30", "11:30")]

  func testAClassInProgressIsLive() {
    let t = LiveClassPlanner.target(classes: classes, day: "2026-10-01", now: at(1, 9, 20), calendar: ist)
    XCTAssertEqual(t?.classItem.id, "a")
    XCTAssertEqual(t?.phase, .live)
    XCTAssertEqual(t?.start, at(1, 9))
    XCTAssertEqual(t?.end, at(1, 10))
  }

  func testAClassStartingSoonIsUpcoming() {
    let t = LiveClassPlanner.target(classes: classes, day: "2026-10-01", now: at(1, 10, 20), calendar: ist)
    XCTAssertEqual(t?.classItem.id, "b")
    XCTAssertEqual(t?.phase, .upcoming)
  }

  func testNothingWhenTheNextClassIsFarOffOrTheDayIsDone() {
    XCTAssertNil(LiveClassPlanner.target(classes: classes, day: "2026-10-01", now: at(1, 8), calendar: ist))
    XCTAssertNil(LiveClassPlanner.target(classes: classes, day: "2026-10-01", now: at(1, 12), calendar: ist))
  }

  func testNothingForAnotherDaysClasses() {
    XCTAssertNil(LiveClassPlanner.target(classes: classes, day: "2026-09-30", now: at(1, 9, 20), calendar: ist))
  }
}

// MARK: - Reminders

final class ReminderPlannerTests: XCTestCase {
  private func slot(_ id: String, _ day: Weekday, _ start: String, _ end: String, room: String? = "LH-1") -> ClassSlot {
    ClassSlot(
      id: id, subjectId: "sub-\(id)", day: day, startTime: start, endTime: end, room: room,
      effectiveFrom: nil, effectiveTo: nil, subject: SubjectRef(id: "sub-\(id)", name: "Subject \(id)")
    )
  }

  private func task(_ id: String, due: Date?, done: Bool = false) -> TaskItem {
    TaskItem(id: id, subjectId: nil, title: "Task \(id)", details: nil, dueAt: due, priority: .high, completed: done)
  }

  func testRemindsTenMinutesBeforeEachUpcomingClass() {
    // Thu 1 Oct 10:45. Thursday 09:00 has passed; Thursday 12:00 is next;
    // Friday 11:00 falls tomorrow.
    let reminders = ReminderPlanner.plan(
      slots: [slot("a", .thu, "09:00", "10:00"), slot("b", .thu, "12:00", "13:00"), slot("c", .fri, "11:00", "12:00", room: nil)],
      tasks: [], now: at(1, 10, 45), calendar: ist, days: 2
    )
    XCTAssertEqual(reminders.map(\.fireDate), [at(1, 11, 50), at(2, 10, 50)])
    XCTAssertEqual(reminders[0].title, "Subject b in 10 minutes")
    XCTAssertEqual(reminders[0].body, "LH-1 · 12:00–13:00")
    XCTAssertEqual(reminders[1].body, "11:00–12:00")
    XCTAssertEqual(reminders[0].link, "vespor://subject/sub-b")
    XCTAssertEqual(reminders[0].id, "vespor.class.b.2026-10-01")
  }

  func testRemindsTwoHoursBeforeADeadline() {
    let reminders = ReminderPlanner.plan(
      slots: [],
      tasks: [task("t1", due: at(1, 17)), task("t2", due: at(1, 11)), task("t3", due: at(1, 18), done: true), task("t4", due: nil)],
      now: at(1, 10, 45), calendar: ist, days: 2
    )
    XCTAssertEqual(reminders.map(\.id), ["vespor.task.t1"])
    XCTAssertEqual(reminders[0].fireDate, at(1, 15))
    XCTAssertEqual(reminders[0].title, "Due in 2 hours: Task t1")
    XCTAssertEqual(reminders[0].link, "vespor://task/t1")
  }

  func testUsesTheLeadTheStudentPicked() {
    let reminders = ReminderPlanner.plan(
      slots: [slot("b", .thu, "12:00", "13:00")], tasks: [task("t1", due: at(1, 17))],
      now: at(1, 10, 45), calendar: ist, days: 1, classLead: 60, taskLead: 60
    )
    XCTAssertEqual(reminders.map(\.fireDate), [at(1, 11), at(1, 16)])
    XCTAssertEqual(reminders[0].title, "Subject b in 1 hour")
    XCTAssertEqual(reminders[1].title, "Due in 1 hour: Task t1")
    XCTAssertEqual(ReminderPlanner.leadPhrase(1440), "a day")
    XCTAssertEqual(ReminderPlanner.leadPhrase(15), "15 minutes")
    XCTAssertEqual(ReminderPlanner.effectiveLead(5), 10)
  }

  func testKeepsWithinTheSystemLimitSoonestFirst() {
    let slots = Weekday.allCases.flatMap { d in (8..<18).map { h in slot("\(d.rawValue)\(h)", d, String(format: "%02d:00", h), String(format: "%02d:50", h)) } }
    let reminders = ReminderPlanner.plan(slots: slots, tasks: [], now: at(1, 7), calendar: ist, days: 7)
    XCTAssertEqual(reminders.count, ReminderPlanner.limit)
    XCTAssertEqual(reminders, reminders.sorted { $0.fireDate < $1.fireDate })
  }
}

// MARK: - Up next on Today

final class UpNextTests: XCTestCase {
  func testHighlightsTheClassInProgressThenTheNextOne() {
    let today = WidgetToday(
      date: "2026-10-01", nextClass: nil,
      classes: [cls("a", "09:00", "10:00"), cls("b", "12:00", "13:00")], margins: [], tasks: []
    )
    XCTAssertEqual(today.upNext(at: at(1, 9, 30), calendar: ist)?.id, "a")
    XCTAssertEqual(today.upNext(at: at(1, 10, 15), calendar: ist)?.id, "b")
    XCTAssertEqual(today.upNext(at: at(1, 12, 20), calendar: ist)?.id, "b")
    XCTAssertNil(today.upNext(at: at(1, 13, 5), calendar: ist))
    // Another day's payload highlights nothing.
    XCTAssertNil(today.upNext(at: at(2, 9), calendar: ist))
  }

  func testScreenshotClockReadsTheLaunchArgument() {
    #if DEBUG
    AppClock.configureFromLaunchArguments(["Vespor", "-VesporScreenshotTime", "12:20"])
    let c = Calendar.current.dateComponents([.hour, .minute], from: AppClock.now)
    XCTAssertEqual(c.hour, 12)
    XCTAssertEqual(c.minute, 20)
    AppClock.configureFromLaunchArguments(["Vespor"])
    XCTAssertNil(AppClock.pinnedTime)
    #endif
  }
}

// MARK: - Attendance widget data

final class WidgetSubjectTests: XCTestCase {
  func testRanksTheSubjectsThatNeedAttentionFirst() {
    let ranked = WidgetSubject.ranked([
      WidgetSubject(name: "Safe high", percentage: 100, state: .safe, margin: ""),
      WidgetSubject(name: "Critical", percentage: 66.67, state: .critical, margin: ""),
      WidgetSubject(name: "Nothing yet", percentage: nil, state: .neutral, margin: ""),
      WidgetSubject(name: "Caution", percentage: 75, state: .caution, margin: ""),
      WidgetSubject(name: "Safe low", percentage: 85.71, state: .safe, margin: ""),
    ])
    XCTAssertEqual(ranked.map(\.name), ["Critical", "Caution", "Safe low", "Safe high", "Nothing yet"])
  }

  func testMapsFromTheAttendanceSummary() {
    let subject = SubjectAttendance(
      subjectId: "s", subjectName: "DBMS", subjectCode: nil, percentage: 75, threshold: 75,
      total: 4, attended: 3, state: .caution, canBunk: 0, mustAttend: 0,
      margin: "0 classes to spare", carriedAttended: 0, carriedTotal: 0
    )
    XCTAssertEqual(WidgetSubject(subject), WidgetSubject(subjectId: "s", name: "DBMS", percentage: 75, state: .caution, margin: "0 classes to spare"))
  }
}
