import SwiftData
import XCTest
@testable import Vespor

// MARK: - Counting rules (port of countSessions)

final class AttendanceCountingTests: XCTestCase {
  private func s(_ status: SessionRecord.Mark?, _ session: SessionRecord.SessionStatus = .held) -> (SessionRecord.Mark?, SessionRecord.SessionStatus) {
    (status, session)
  }

  func testCountsPerTheServerRules() {
    let sessions = [
      s(.present), s(.late), s(.excused), s(.absent),
      s(nil), // unmarked: unknown, never an absence
      s(.present, .cancelled), // the class did not happen
    ]
    let c = AttendanceCounting.count(sessions)
    XCTAssertEqual(c.attended, 3)
    XCTAssertEqual(c.total, 4)
  }

  func testAddsCarriedOverCounts() {
    let c = AttendanceCounting.count([s(.present)], carriedAttended: 8, carriedTotal: 10)
    XCTAssertEqual(c.attended, 9)
    XCTAssertEqual(c.total, 11)
  }
}

// MARK: - Live payload decoding

final class CoreLoopDecodingTests: XCTestCase {
  private func decode<T: Decodable>(_ type: T.Type, _ json: String) throws -> T {
    try APIClient.decoder.decode(T.self, from: Data(json.utf8))
  }

  func testDecodesAttendanceSummary() throws {
    // From GET /api/attendance/summary on the local server (2026-09-30).
    let json = #"[{"subjectId":"s1","subjectName":"Data Structures","subjectCode":null,"color":null,"percentage":null,"threshold":75,"total":0,"attended":0,"state":"none","isSafe":true,"canBunk":0,"mustAttend":0,"margin":"Requirement 75% — nothing counted yet","carriedAttended":0,"carriedTotal":0},{"subjectId":"s2","subjectName":"OS","subjectCode":"CS302","color":null,"percentage":60,"threshold":75,"total":10,"attended":6,"state":"critical","isSafe":false,"canBunk":0,"mustAttend":6,"margin":"Below requirement — attend 6 in a row to recover","carriedAttended":2,"carriedTotal":3}]"#
    let list = try decode([SubjectAttendance].self, json)
    XCTAssertEqual(list.count, 2)
    XCTAssertNil(list[0].percentage)
    XCTAssertEqual(list[0].state, .neutral)
    XCTAssertEqual(list[1].state, .critical)
    XCTAssertEqual(list[1].subjectCode, "CS302")
    XCTAssertEqual(list[1].carriedTotal, 3)
    XCTAssertEqual(list[1].id, "s2")
  }

  func testDecodesSessionRecordsWithUTCDates() throws {
    let json = #"{"records":[{"id":"r1","subjectId":"s1","slotId":"slot1","status":null,"sessionStatus":"HELD","date":"2026-09-28T00:00:00.000Z","startTime":"09:00","endTime":"10:00","note":null},{"id":"r2","subjectId":"s1","slotId":null,"status":"ABSENT","sessionStatus":"CANCELLED","date":"2026-09-21T00:00:00.000Z","startTime":null,"endTime":null,"note":"holiday"}]}"#
    let records = try decode(SessionRecordList.self, json).records
    XCTAssertNil(records[0].status)
    XCTAssertEqual(records[1].status, .absent)
    XCTAssertEqual(records[1].sessionStatus, .cancelled)
    // A @db.Date is UTC midnight: the calendar day must not shift in IST.
    XCTAssertEqual(records[0].dayKey, "2026-09-28")
  }

  func testDecodesUnmarkedAndTasks() throws {
    let unmarked = try decode([UnmarkedSession].self, #"[{"id":"r1","subjectId":"s1","subjectName":"Data Structures","subjectCode":null,"color":null,"date":"2026-09-28T00:00:00.000Z","startTime":"09:00","endTime":"10:00"}]"#)
    XCTAssertEqual(unmarked[0].subjectName, "Data Structures")

    let tasks = try decode([TaskItem].self, #"[{"id":"t1","userId":"u","subjectId":null,"title":"Submit lab record","details":null,"dueAt":"2026-09-30T19:50:54.921Z","priority":"MEDIUM","completed":true,"createdAt":"2026-09-30T17:50:55.134Z","updatedAt":"2026-09-30T17:52:45.090Z"},{"id":"t2","subjectId":"s1","title":"Read ch 4","details":"pp 40-60","dueAt":null,"priority":"HIGH","completed":false}]"#)
    XCTAssertEqual(tasks[0].priority, .medium)
    XCTAssertTrue(tasks[0].completed)
    XCTAssertNil(tasks[1].dueAt)
    XCTAssertEqual(tasks[1].priority, .high)
  }
}

// MARK: - What-if and local marking

final class BunkWhatIfTests: XCTestCase {
  func testProjectsSkippingMoreClasses() {
    // 9 of 10 at 75%.
    XCTAssertEqual(BunkWhatIf.project(attended: 9, total: 10, required: 75, skips: 0).state, .safe)
    let two = BunkWhatIf.project(attended: 9, total: 10, required: 75, skips: 2)
    XCTAssertEqual(two.percentage, 75)
    XCTAssertEqual(two.state, .caution)
    let three = BunkWhatIf.project(attended: 9, total: 10, required: 75, skips: 3)
    XCTAssertEqual(three.state, .critical)
    XCTAssertEqual(
      BunkWhatIf.sentence(skips: 3, projected: three),
      "Skip 3 more and you're at 69.23%, below your requirement."
    )
    XCTAssertEqual(
      BunkWhatIf.sentence(skips: 2, projected: two),
      "Skip 2 more and you're at 75%, right on the edge."
    )
    XCTAssertEqual(
      BunkWhatIf.sentence(skips: 1, projected: BunkWhatIf.project(attended: 9, total: 10, required: 75, skips: 1)),
      "Skip 1 more and you're at 81.82%, still safe."
    )
  }

  func testRecountsASubjectAfterALocalMark() {
    let subject = SubjectAttendance(
      subjectId: "s1", subjectName: "DS", subjectCode: nil, percentage: nil, threshold: 75,
      total: 0, attended: 0, state: .neutral, canBunk: 0, mustAttend: 0,
      margin: "Requirement 75% — nothing counted yet", carriedAttended: 0, carriedTotal: 0
    )
    var sessions = [
      SessionRecord(id: "r1", subjectId: "s1", slotId: nil, status: nil, sessionStatus: .held, date: .now, startTime: "09:00", endTime: "10:00"),
      SessionRecord(id: "r2", subjectId: "s1", slotId: nil, status: .absent, sessionStatus: .held, date: .now, startTime: "09:00", endTime: "10:00"),
    ]
    sessions[0].status = .present
    let updated = subject.recounted(with: sessions)
    XCTAssertEqual(updated.attended, 1)
    XCTAssertEqual(updated.total, 2)
    XCTAssertEqual(updated.percentage, 50)
    XCTAssertEqual(updated.state, .critical)
    XCTAssertEqual(updated.margin, "Below requirement — attend 2 in a row to recover")
  }
}

// MARK: - Optimistic task list

final class TaskListTests: XCTestCase {
  private func task(_ id: String, due: TimeInterval? = nil, done: Bool = false) -> TaskItem {
    TaskItem(
      id: id, subjectId: nil, title: id, details: nil,
      dueAt: due.map { Date(timeIntervalSince1970: $0) }, priority: .medium, completed: done
    )
  }

  func testOrdersOpenByDueDateThenUndatedThenDone() {
    let list = TaskList.sorted([task("done", due: 1, done: true), task("nodate"), task("late", due: 50), task("soon", due: 10)])
    XCTAssertEqual(list.map(\.id), ["soon", "late", "nodate", "done"])
  }

  func testAppliesOptimisticOperations() {
    var list = [task("a", due: 10), task("b", due: 20)]
    list = TaskList.apply(.add(task("c", due: 5)), to: list)
    XCTAssertEqual(list.map(\.id), ["c", "a", "b"])
    list = TaskList.apply(.toggle(id: "c"), to: list)
    XCTAssertEqual(list.last?.id, "c")
    XCTAssertTrue(list.last!.completed)
    var edited = task("a", due: 30)
    edited.title = "renamed"
    list = TaskList.apply(.update(edited), to: list)
    XCTAssertEqual(list.first { $0.id == "a" }?.title, "renamed")
    list = TaskList.apply(.delete(id: "b"), to: list)
    XCTAssertEqual(list.map(\.id), ["a", "c"])
  }
}

// MARK: - Cache-then-network loading

final class CachedResourceTests: XCTestCase {
  private var cache: ResponseCache!
  private var client: APIClient!

  override func setUp() async throws {
    cache = ResponseCache(modelContainer: try LocalStore.makeContainer(inMemory: true))
    StubProtocol.requests = []
    let config = URLSessionConfiguration.ephemeral
    config.protocolClasses = [StubProtocol.self]
    client = APIClient(
      baseURL: URL(string: "http://api.test")!, tokenProvider: NoTokenProvider(),
      session: URLSession(configuration: config)
    )
  }

  @MainActor
  func testLoadsFromNetworkAndCaches() async {
    StubProtocol.handler = { _ in (200, [:], Data(#"[{"id":"a"}]"#.utf8)) }
    let resource = CachedResource<[Item]>(path: "api/items")
    await resource.load(api: client, cache: cache)
    XCTAssertEqual(resource.value, [Item(id: "a")])
    XCTAssertFalse(resource.isStale)
    let cached = await cache.get("api/items")
    XCTAssertNotNil(cached)
  }

  @MainActor
  func testShowsCachedDataWhenOffline() async {
    await cache.put("api/items", data: Data(#"[{"id":"old"}]"#.utf8), etag: nil)
    StubProtocol.handler = { _ in (503, [:], Data(#"{"error":"down"}"#.utf8)) }
    let resource = CachedResource<[Item]>(path: "api/items")
    await resource.load(api: client, cache: cache)
    XCTAssertEqual(resource.value, [Item(id: "old")])
    XCTAssertTrue(resource.isStale)
    XCTAssertNil(resource.error)
  }

  @MainActor
  func testReportsAnErrorWithNothingCached() async {
    StubProtocol.handler = { _ in (503, [:], Data(#"{"error":"down"}"#.utf8)) }
    let resource = CachedResource<[Item]>(path: "api/items")
    await resource.load(api: client, cache: cache)
    XCTAssertNil(resource.value)
    XCTAssertEqual(resource.error, .notConfigured)
  }

  @MainActor
  func testLocalEditsReplaceTheValueAndTheCache() async {
    StubProtocol.handler = { _ in (200, [:], Data(#"[{"id":"a"}]"#.utf8)) }
    let resource = CachedResource<[Item]>(path: "api/items")
    await resource.load(api: client, cache: cache)
    await resource.replace([Item(id: "a"), Item(id: "b")], cache: cache)
    XCTAssertEqual(resource.value?.count, 2)
    let cached = await cache.get("api/items")
    let decoded = try? APIClient.decoder.decode([Item].self, from: cached!.data)
    XCTAssertEqual(decoded?.count, 2)
  }
}

// MARK: - Write bodies

final class WriteBodyTests: XCTestCase {
  private func json(_ value: some Encodable) throws -> [String: Any] {
    let data = try APIClient.encoder.encode(value)
    return try JSONSerialization.jsonObject(with: data) as! [String: Any]
  }

  private let record = SessionRecord(
    id: "r1", subjectId: "s1", slotId: "slot1", status: nil, sessionStatus: .cancelled,
    date: .now, startTime: "09:00", endTime: "10:00"
  )

  func testMarkChoicesSetStatusAndSession() throws {
    let present = MarkChoice.present.applied(to: record)
    XCTAssertEqual(present.status, .present)
    XCTAssertEqual(present.sessionStatus, .held)
    XCTAssertEqual(try json(MarkChoice.present.patchBody) as NSDictionary, ["status": "PRESENT", "sessionStatus": "HELD"])

    let cancelled = MarkChoice.cancelled.applied(to: record)
    XCTAssertNil(cancelled.status)
    XCTAssertEqual(cancelled.sessionStatus, .cancelled)
    XCTAssertEqual(try json(MarkChoice.cancelled.patchBody) as NSDictionary, ["status": NSNull(), "sessionStatus": "CANCELLED"])

    // Clearing makes the class unknown again, not an absence.
    let cleared = MarkChoice.clear.applied(to: present)
    XCTAssertNil(cleared.status)
    XCTAssertEqual(cleared.sessionStatus, .scheduled)
    XCTAssertEqual(try json(MarkChoice.clear.patchBody) as NSDictionary, ["status": NSNull(), "sessionStatus": "SCHEDULED"])
  }

  func testTodayMarkBodyNamesTheClassAndDay() throws {
    let body = TodayMarkBody(subjectId: "s1", slotId: "slot1", status: .absent, date: "2026-09-30")
    XCTAssertEqual(
      try json(body) as NSDictionary,
      ["subjectId": "s1", "slotId": "slot1", "status": "ABSENT", "date": "2026-09-30"]
    )
  }

  func testTaskWriteSendsExplicitNullsSoEditsCanClearFields() throws {
    let task = TaskItem(
      id: "t1", subjectId: nil, title: "Lab record", details: nil, dueAt: nil,
      priority: .high, completed: false
    )
    XCTAssertEqual(
      try json(TaskWrite(task)) as NSDictionary,
      ["title": "Lab record", "details": NSNull(), "dueAt": NSNull(), "priority": "HIGH", "subjectId": NSNull()]
    )
    var due = task
    due.dueAt = Date(timeIntervalSince1970: 0)
    XCTAssertEqual(try json(TaskWrite(due))["dueAt"] as? String, "1970-01-01T00:00:00Z")
  }

  func testClassHasStartedComparesLocalClockTimes() {
    var cal = Calendar(identifier: .gregorian)
    cal.timeZone = TimeZone(identifier: "Asia/Kolkata")!
    let now = cal.date(from: DateComponents(year: 2026, month: 9, day: 30, hour: 9, minute: 30))!
    XCTAssertTrue(ClassClock.hasStarted("09:00", now: now, calendar: cal))
    XCTAssertTrue(ClassClock.hasStarted("09:30", now: now, calendar: cal))
    XCTAssertFalse(ClassClock.hasStarted("10:00", now: now, calendar: cal))
    XCTAssertFalse(ClassClock.hasStarted("garbage", now: now, calendar: cal))
  }
}

/// Today's later classes are not "Not marked": they haven't happened yet.
final class SessionStartTests: XCTestCase {
  private var ist: Calendar = {
    var cal = Calendar(identifier: .gregorian)
    cal.timeZone = TimeZone(identifier: "Asia/Kolkata")!
    return cal
  }()

  private func record(day: String, start: String?) -> SessionRecord {
    SessionRecord(
      id: "r", subjectId: "s", slotId: nil, status: nil, sessionStatus: .scheduled,
      date: DayKey.stored(day)!, startTime: start, endTime: nil
    )
  }

  /// 2 Oct 2026, 14:30 in India.
  private var now: Date {
    ist.date(from: DateComponents(year: 2026, month: 10, day: 2, hour: 14, minute: 30))!
  }

  func testPastDaysHaveStarted() {
    XCTAssertTrue(record(day: "2026-10-01", start: "16:00").hasStarted(now: now, calendar: ist))
  }

  func testTodayStartsAtItsStartTime() {
    XCTAssertTrue(record(day: "2026-10-02", start: "14:00").hasStarted(now: now, calendar: ist))
    XCTAssertTrue(record(day: "2026-10-02", start: "14:30").hasStarted(now: now, calendar: ist))
    XCTAssertFalse(record(day: "2026-10-02", start: "16:00").hasStarted(now: now, calendar: ist))
  }

  func testFutureDaysHaveNotStarted() {
    XCTAssertFalse(record(day: "2026-10-03", start: "09:00").hasStarted(now: now, calendar: ist))
  }

  func testTodayWithoutATimeCountsAsStarted() {
    XCTAssertTrue(record(day: "2026-10-02", start: nil).hasStarted(now: now, calendar: ist))
  }
}
