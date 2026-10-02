import XCTest
@testable import Vespor

private func decode<T: Decodable>(_ type: T.Type, _ json: String) throws -> T {
  try APIClient.decoder.decode(T.self, from: Data(json.utf8))
}

private var ist: Calendar {
  var cal = Calendar(identifier: .gregorian)
  cal.timeZone = TimeZone(identifier: "Asia/Kolkata")!
  cal.firstWeekday = 2
  return cal
}

private func at(_ y: Int, _ m: Int, _ d: Int, _ h: Int = 12, _ min: Int = 0) -> Date {
  ist.date(from: DateComponents(year: y, month: m, day: d, hour: h, minute: min))!
}

// MARK: - Timetable

final class TimetableTests: XCTestCase {
  // From GET /api/class-slots on the local server (2026-09-30).
  private let json = #"[{"id":"a","userId":"u","subjectId":"s1","day":"MON","startTime":"09:00","endTime":"10:00","room":"B204","effectiveFrom":"2026-09-30T00:00:00.000Z","effectiveTo":"2027-01-28T00:00:00.000Z","subject":{"id":"s1","name":"Data Structures","color":null}},{"id":"b","subjectId":"s2","day":"WED","startTime":"10:00","endTime":"11:00","room":"Lab 2","effectiveFrom":null,"effectiveTo":null,"subject":{"id":"s2","name":"DBMS","color":null}},{"id":"c","subjectId":"s2","day":"WED","startTime":"08:00","endTime":"09:00","room":null,"effectiveFrom":null,"effectiveTo":"2026-09-29T00:00:00.000Z","subject":{"id":"s2","name":"DBMS","color":null}}]"#

  func testDecodesSlots() throws {
    let slots = try decode([ClassSlot].self, json)
    XCTAssertEqual(slots[0].day, .mon)
    XCTAssertEqual(slots[0].subject?.name, "Data Structures")
    XCTAssertNil(slots[1].effectiveFrom)
  }

  func testPicksTheWeekdaysSlotsInsideTheirWindow() throws {
    let slots = try decode([ClassSlot].self, json)
    // Wed 30 Sep: "c" ended on the 29th.
    XCTAssertEqual(Timetable.slots(on: "2026-09-30", from: slots).map(\.id), ["b"])
    // Wed 23 Sep: "c" still ran, and sorts first by start time.
    XCTAssertEqual(Timetable.slots(on: "2026-09-23", from: slots).map(\.id), ["c", "b"])
    // Mon 28 Sep is before "a" starts; Mon 5 Oct is inside it.
    XCTAssertEqual(Timetable.slots(on: "2026-09-28", from: slots).map(\.id), [])
    XCTAssertEqual(Timetable.slots(on: "2026-10-05", from: slots).map(\.id), ["a"])
  }

  func testWeekdayOfADayKey() {
    XCTAssertEqual(Weekday.of(dayKey: "2026-09-30"), .wed)
    XCTAssertEqual(Weekday.of(dayKey: "2026-10-04"), .sun)
  }

  func testGroupsByWeekdayMondayFirst() throws {
    let week = Timetable.byWeekday(try decode([ClassSlot].self, json))
    XCTAssertEqual(week.map(\.day), [.mon, .tue, .wed, .thu, .fri, .sat, .sun])
    XCTAssertEqual(week[2].slots.map(\.id), ["c", "b"])
  }
}

// MARK: - Worklist

final class WorklistTests: XCTestCase {
  private func task(_ id: String, due: Date?, done: Bool = false) -> TaskItem {
    TaskItem(id: id, subjectId: nil, title: id, details: nil, dueAt: due, priority: .medium, completed: done)
  }

  private func assessment(_ id: String, day: String, marks: Double? = nil, exam: Bool = true) -> Assessment {
    Assessment(
      id: id, subjectId: "s1", title: id, type: exam ? "MIDTERM" : "ASSIGNMENT", category: "INTERNAL",
      maxMarks: 30, marksObtained: marks,
      scheduledAt: exam ? DayKey.stored(day) : nil, dueAt: exam ? nil : DayKey.stored(day)
    )
  }

  func testRanksOverdueThenDueTodayThenUpcomingAssessments() {
    let day = at(2026, 9, 30)
    let items = Worklist.rank(
      tasks: [
        task("today", due: at(2026, 9, 30, 17)),
        task("late2", due: at(2026, 9, 28, 9)),
        task("late1", due: at(2026, 9, 29, 9)),
        task("later", due: at(2026, 10, 3)),
        task("done", due: at(2026, 9, 29), done: true),
        task("undated", due: nil),
      ],
      assessments: [
        assessment("far", day: "2026-10-20"),
        assessment("mid", day: "2026-10-12"),
        assessment("graded", day: "2026-10-02", marks: 20),
        assessment("lab", day: "2026-10-01", exam: false),
      ],
      subjects: [SubjectRef(id: "s1", name: "DS")],
      on: day, calendar: ist
    )
    XCTAssertEqual(items.map(\.id), ["late2", "late1", "today", "lab", "mid"])
    XCTAssertEqual(items.map(\.reason), [
      "Overdue by 2 days", "Overdue since yesterday", "Due today", "Due tomorrow", "In 12 days",
    ])
    XCTAssertEqual(items[4].subjectName, "DS")
  }
}

// MARK: - Habits

final class HabitProgressTests: XCTestCase {
  private func habit(_ freq: Habit.Frequency, days: [Weekday] = [], times: Int? = nil, logs: [String]) -> Habit {
    Habit(id: "h", title: "Revise", icon: nil, frequencyType: freq, daysOfWeek: days, timesPerWeek: times, archived: false, logDates: logs)
  }

  func testDecodesAHabit() throws {
    let h = try decode([Habit].self, #"[{"id":"h1","userId":"u","title":"Revise 30 min","icon":null,"frequencyType":"DAILY","daysOfWeek":[],"timesPerWeek":null,"archived":false,"createdAt":"2026-09-30T18:28:57.491Z","updatedAt":"2026-09-30T18:28:57.491Z","logDates":["2026-09-30"]}]"#)
    XCTAssertEqual(h[0].frequencyType, .daily)
    XCTAssertTrue(HabitProgress.isDone(h[0], on: "2026-09-30"))
  }

  func testDailyStreakCountsBackFromTodayOrYesterday() {
    let h = habit(.daily, logs: ["2026-09-27", "2026-09-28", "2026-09-29"])
    // Not done yet today: the streak still stands until the day is over.
    XCTAssertEqual(HabitProgress.streak(h, today: "2026-09-30"), 3)
    XCTAssertEqual(HabitProgress.summary(h, today: "2026-09-30"), "3-day streak")
    XCTAssertEqual(HabitProgress.streak(h, today: "2026-10-01"), 0)
    XCTAssertEqual(HabitProgress.summary(h, today: "2026-10-01"), "No streak yet")
  }

  func testWeekdayHabitsSkipUnscheduledDays() {
    // Mon, Wed, Fri habit; logged Fri 25, Mon 28, Wed 30 Sep.
    let h = habit(.weekdays, days: [.mon, .wed, .fri], logs: ["2026-09-25", "2026-09-28", "2026-09-30"])
    XCTAssertEqual(HabitProgress.streak(h, today: "2026-09-30"), 3)
    XCTAssertTrue(HabitProgress.isScheduled(h, on: "2026-09-30"))
    XCTAssertFalse(HabitProgress.isScheduled(h, on: "2026-09-29"))
  }

  func testTimesPerWeekCountsThisWeekFromMonday() {
    let h = habit(.timesPerWeek, times: 3, logs: ["2026-09-27", "2026-09-28", "2026-09-30"])
    XCTAssertEqual(HabitProgress.weekCount(h, today: "2026-09-30"), 2)
    XCTAssertEqual(HabitProgress.summary(h, today: "2026-09-30"), "2 of 3 this week")
  }
}

// MARK: - Focus timer and study stats

final class FocusTimerTests: XCTestCase {
  func testRunsPausesAndResumesOnWallClockTime() {
    let t0 = Date(timeIntervalSince1970: 1_000_000)
    var timer = FocusTimer.start(minutes: 25, at: t0)
    XCTAssertTrue(timer.isRunning)
    XCTAssertEqual(timer.remaining(at: t0.addingTimeInterval(60)), 24 * 60)

    timer.pause(at: t0.addingTimeInterval(10 * 60))
    XCTAssertFalse(timer.isRunning)
    // Paused time does not count.
    XCTAssertEqual(timer.remaining(at: t0.addingTimeInterval(30 * 60)), 15 * 60)

    timer.resume(at: t0.addingTimeInterval(30 * 60))
    XCTAssertEqual(timer.elapsedMinutes(at: t0.addingTimeInterval(35 * 60)), 15)
    XCTAssertFalse(timer.isFinished(at: t0.addingTimeInterval(44 * 60)))
    XCTAssertTrue(timer.isFinished(at: t0.addingTimeInterval(45 * 60)))
    // Never counts past the chosen length.
    XCTAssertEqual(timer.elapsedMinutes(at: t0.addingTimeInterval(3 * 3600)), 25)
    XCTAssertEqual(timer.remaining(at: t0.addingTimeInterval(3 * 3600)), 0)
  }

  func testStudyStatsBucketByLocalDay() throws {
    // 18:28Z on the 30th is 23:58 IST on the 30th; 19:00Z is 00:30 IST on the 1st.
    let entries = try decode([StudySessionEntry].self, #"[{"date":"2026-09-30T18:28:57.991Z","minutes":25},{"date":"2026-09-30T19:00:00.000Z","minutes":30},{"date":"2026-09-27T10:00:00.000Z","minutes":40}]"#)
    XCTAssertEqual(StudyStats.minutes(on: at(2026, 9, 30), in: entries, calendar: ist), 25)
    XCTAssertEqual(StudyStats.minutes(on: at(2026, 10, 1), in: entries, calendar: ist), 30)
    // Week of Mon 28 Sep: the 27th (Sunday) belongs to the week before.
    XCTAssertEqual(StudyStats.minutesInWeek(of: at(2026, 10, 1), in: entries, calendar: ist), 55)
  }

  func testMinutesText() {
    XCTAssertEqual(StudyStats.text(0), "0 min")
    XCTAssertEqual(StudyStats.text(45), "45 min")
    XCTAssertEqual(StudyStats.text(60), "1 h")
    XCTAssertEqual(StudyStats.text(95), "1 h 35 min")
  }
}

// MARK: - Marks, grades and GPA

final class MarksTests: XCTestCase {
  func testDecodesTheMarksOverview() throws {
    let json = #"{"subjects":[{"subject":{"id":"s1","name":"Data Structures","code":null,"color":null,"creditHours":4,"internalMaxMarks":null,"externalMaxMarks":null},"assessments":[{"id":"a2","title":"Mid-sem","type":"MIDTERM","category":"INTERNAL","maxMarks":30,"marksObtained":null,"scheduledAt":"2026-10-12T00:00:00.000Z","dueAt":null},{"id":"a1","title":"Quiz 1","type":"QUIZ","category":"INTERNAL","maxMarks":10,"marksObtained":8,"scheduledAt":null,"dueAt":"2026-09-25T00:00:00.000Z"}],"internal":{"scoredRaw":8,"availableRaw":10,"marks":null,"max":null,"percent":80,"gradedCount":1},"external":{"scoredRaw":0,"availableRaw":0,"marks":null,"max":null,"percent":null,"gradedCount":0},"splitEnabled":false,"totalMarks":null,"totalMax":null,"totalPercent":null,"basisPercent":80,"basis":"internal","result":{"id":"r1","gradeLetter":"A+","gradeValue":9,"creditsSnapshot":4,"countsTowardGpa":true,"scaleId":"sc1"}}],"cgpa":9,"gradedCredits":4}"#
    let marks = try decode(MarksOverview.self, json)
    XCTAssertEqual(marks.cgpa, 9)
    let ds = marks.subjects[0]
    XCTAssertEqual(ds.subject.creditHours, 4)
    XCTAssertEqual(ds.assessments.count, 2)
    XCTAssertNil(ds.assessments[0].marksObtained)
    XCTAssertEqual(ds.internal.percent, 80)
    XCTAssertEqual(ds.basisPercent, 80)
    XCTAssertEqual(ds.result?.gradeLetter, "A+")
    XCTAssertEqual(ds.assessments[1].dayKey, "2026-09-25")
  }

  func testDecodesAScaleAndSuggestsAGrade() throws {
    let json = #"[{"id":"sc1","key":"10-point","name":"10-point (India)","kind":"POINTS","maxValue":10,"regionHint":"IN","inverted":false,"entries":[{"letter":"O","value":10,"minPercent":90,"maxPercent":100,"isFailing":false,"sort":0},{"letter":"A+","value":9,"minPercent":80,"maxPercent":90,"isFailing":false,"sort":1},{"letter":"A","value":8,"minPercent":70,"maxPercent":80,"isFailing":false,"sort":2},{"letter":"F","value":0,"minPercent":0,"maxPercent":40,"isFailing":true,"sort":8}]}]"#
    let scale = try decode([GradeScale].self, json)[0]
    XCTAssertEqual(scale.suggest(forPercent: 80)?.letter, "A+")
    XCTAssertEqual(scale.suggest(forPercent: 100)?.letter, "O")
    XCTAssertEqual(scale.suggest(forPercent: 79.99)?.letter, "A")
    XCTAssertEqual(scale.suggest(forPercent: 12)?.letter, "F")
    XCTAssertNil(scale.suggest(forPercent: nil))
  }

  /// Scales without percent bands (US letter GPA, classifications) send
  /// null percents; one of them must not break decoding the whole list.
  func testDecodesAScaleWithoutPercentBandsAndSuggestsNothing() throws {
    let json = #"[{"id":"sc2","key":"us-4","name":"US 4.0","kind":"GPA","maxValue":4,"regionHint":"US","inverted":false,"entries":[{"letter":"A","value":4,"minPercent":null,"maxPercent":null,"isFailing":false,"sort":0},{"letter":"F","value":0,"minPercent":null,"maxPercent":null,"isFailing":true,"sort":1}]}]"#
    let scale = try decode([GradeScale].self, json)[0]
    XCTAssertEqual(scale.entries.count, 2)
    XCTAssertNil(scale.suggest(forPercent: 95))
  }

  func testGPAWeighsByFrozenCreditsAndSkipsUncounted() {
    XCTAssertEqual(GPA.compute([
      .init(credits: 4, value: 9, counts: true),
      .init(credits: 3, value: 8, counts: true),
      .init(credits: 2, value: 4, counts: false),
      .init(credits: 2, value: nil, counts: true),
    ]), 8.57)
    XCTAssertNil(GPA.compute([.init(credits: 0, value: 9, counts: true)]))
  }
}

// MARK: - Schedule blocks and search

final class PlanDecodingTests: XCTestCase {
  func testDecodesScheduleBlocks() throws {
    let blocks = try decode([ScheduleBlock].self, #"[{"id":"b1","userId":"u","taskId":null,"subjectId":"s2","label":"DBMS revision","date":"2026-10-01T00:00:00.000Z","startTime":"18:00","endTime":"19:00","completed":false,"source":"MANUAL","subject":{"name":"DBMS","color":null}}]"#)
    XCTAssertEqual(blocks[0].label, "DBMS revision")
    XCTAssertEqual(blocks[0].subject?.name, "DBMS")
    XCTAssertEqual(blocks[0].dayKey, "2026-10-01")
  }

  func testDecodesSearchHits() throws {
    let hits = try decode([SearchHit].self, #"[{"kind":"subject","id":"s2","title":"DBMS","subtitle":null,"href":"/subjects/s2"},{"kind":"task","id":"t1","title":"Submit DBMS lab record","subtitle":"Done","href":"/tasks"},{"kind":"flashcard","id":"x","title":"New kind","subtitle":null,"href":"/x"}]"#)
    XCTAssertEqual(hits.map(\.kind), [.subject, .task, .other])
    XCTAssertEqual(hits[1].subtitle, "Done")
  }
}
