import XCTest
@testable import Vespor

/// Scripted transport: each send pops the next result for that item's path.
final class FakeTransport: OutboxTransport, @unchecked Sendable {
  var results: [String: [Result<Void, APIError>]] = [:]
  var sent: [(path: String, key: String)] = []

  func send(_ item: OutboxSnapshot) async throws {
    sent.append((item.path, item.idempotencyKey))
    var queue = results[item.path] ?? []
    let next = queue.isEmpty ? .success(()) : queue.removeFirst()
    results[item.path] = queue
    try next.get()
  }
}

final class SyncEngineTests: XCTestCase {
  private var store: InMemoryOutboxStore!
  private var transport: FakeTransport!
  private var now: Date!
  private var engine: SyncEngine!

  override func setUp() async throws {
    store = InMemoryOutboxStore()
    transport = FakeTransport()
    now = Date(timeIntervalSince1970: 1_000_000)
    engine = SyncEngine(store: store, transport: transport, clock: { [unowned self] in self.now })
  }

  private func enqueue(_ path: String) async {
    await engine.enqueue(method: "PUT", path: path, body: Data("{}".utf8), drain: false)
  }

  func testDrainsInOrderAndDeletesSent() async {
    await enqueue("a"); await enqueue("b"); await enqueue("c")
    let summary = await engine.drain()
    XCTAssertEqual(transport.sent.map(\.path), ["a", "b", "c"])
    XCTAssertEqual(summary.sent, 3)
    let remaining = await store.all()
    XCTAssertTrue(remaining.isEmpty)
  }

  func testTransientFailureStopsTheDrainToKeepOrder() async {
    transport.results["a"] = [.failure(.offline)]
    await enqueue("a"); await enqueue("b")
    let summary = await engine.drain()
    XCTAssertEqual(transport.sent.map(\.path), ["a"], "b must not overtake a")
    XCTAssertEqual(summary.sent, 0)
    let items = await store.all()
    XCTAssertEqual(items.map(\.path), ["a", "b"])
    XCTAssertEqual(items[0].attempts, 1)
    XCTAssertEqual(items[0].state, .pending)
    XCTAssertEqual(items[0].nextAttemptAt, now.addingTimeInterval(2))
  }

  func testBackoffDoublesAndIsCapped() {
    XCTAssertEqual(SyncEngine.backoff(attempts: 1), 2)
    XCTAssertEqual(SyncEngine.backoff(attempts: 2), 4)
    XCTAssertEqual(SyncEngine.backoff(attempts: 5), 32)
    XCTAssertEqual(SyncEngine.backoff(attempts: 30), 300)
  }

  func testWaitsUntilTheNextAttemptTime() async {
    transport.results["a"] = [.failure(.server(status: 503, message: nil))]
    await enqueue("a")
    _ = await engine.drain()
    _ = await engine.drain() // too soon: nothing sent
    XCTAssertEqual(transport.sent.count, 1)
    now = now.addingTimeInterval(3)
    let summary = await engine.drain()
    XCTAssertEqual(summary.sent, 1)
    XCTAssertEqual(transport.sent.count, 2)
  }

  func testPermanentFailureIsParkedAndTheDrainContinues() async {
    transport.results["bad"] = [.failure(.server(status: 404, message: "Task not found"))]
    await enqueue("bad"); await enqueue("good")
    let summary = await engine.drain()
    XCTAssertEqual(summary.failed, 1)
    XCTAssertEqual(summary.sent, 1)
    let items = await store.all()
    XCTAssertEqual(items.map(\.path), ["bad"])
    XCTAssertEqual(items[0].state, .failed)
    XCTAssertEqual(items[0].lastError, "Task not found")
  }

  func testClassifiesErrors() {
    XCTAssertTrue(SyncEngine.isTransient(.offline))
    XCTAssertTrue(SyncEngine.isTransient(.unauthorized))
    XCTAssertTrue(SyncEngine.isTransient(.launchGate))
    XCTAssertTrue(SyncEngine.isTransient(.rateLimited(retryAfter: 3)))
    XCTAssertTrue(SyncEngine.isTransient(.server(status: 500, message: nil)))
    XCTAssertTrue(SyncEngine.isTransient(.notConfigured))
    XCTAssertFalse(SyncEngine.isTransient(.server(status: 400, message: nil)))
    XCTAssertFalse(SyncEngine.isTransient(.proRequired))
    XCTAssertFalse(SyncEngine.isTransient(.decoding))
  }

  func testRetryAfterIsHonoured() async {
    transport.results["a"] = [.failure(.rateLimited(retryAfter: 30))]
    await enqueue("a")
    _ = await engine.drain()
    let item = await store.all()[0]
    XCTAssertEqual(item.nextAttemptAt, now.addingTimeInterval(30))
  }

  func testIdempotencyKeyIsStableAcrossRetries() async {
    transport.results["a"] = [.failure(.offline)]
    await enqueue("a")
    _ = await engine.drain()
    now = now.addingTimeInterval(10)
    _ = await engine.drain()
    XCTAssertEqual(transport.sent.count, 2)
    XCTAssertEqual(transport.sent[0].key, transport.sent[1].key)
    XCTAssertFalse(transport.sent[0].key.isEmpty)
  }

  func testRetryRequeuesAFailedItemAndDiscardRemovesIt() async {
    transport.results["bad"] = [.failure(.server(status: 422, message: nil))]
    await enqueue("bad")
    _ = await engine.drain()
    var item = await store.all()[0]
    XCTAssertEqual(item.state, .failed)

    await engine.retry(id: item.id)
    item = await store.all()[0]
    XCTAssertEqual(item.state, .pending)
    XCTAssertEqual(item.attempts, 0)
    let summary = await engine.drain()
    XCTAssertEqual(summary.sent, 1)

    transport.results["x"] = [.failure(.server(status: 400, message: nil))]
    await enqueue("x")
    _ = await engine.drain()
    let failed = await store.all()[0]
    await engine.discard(id: failed.id)
    let left = await store.all()
    XCTAssertTrue(left.isEmpty)
  }

  func testStatusCounts() async {
    transport.results["bad"] = [.failure(.server(status: 400, message: nil))]
    transport.results["slow"] = [.failure(.offline)]
    await enqueue("bad"); await enqueue("slow")
    _ = await engine.drain()
    let status = await engine.status()
    XCTAssertEqual(status.pending, 1)
    XCTAssertEqual(status.failed, 1)
  }

  func testWipeClearsEverything() async {
    await enqueue("a")
    await engine.wipe()
    let items = await store.all()
    XCTAssertTrue(items.isEmpty)
  }
}

// MARK: - Audit fixes (December 2026)

/// Holds the first send open until released, to test writes that arrive while
/// another is on its way.
private actor GateTransport: OutboxTransport {
  private(set) var sent: [String] = []
  private var gate: CheckedContinuation<Void, Never>?
  private var opened = false

  func send(_ item: OutboxSnapshot) async throws {
    sent.append(item.path)
    if !opened { await withCheckedContinuation { gate = $0 } }
  }

  func open() {
    opened = true
    gate?.resume()
    gate = nil
  }
}

extension SyncEngineTests {
  func testWritesQueuedDuringADrainAreSentBeforeItsCallerReturns() async {
    let store = InMemoryOutboxStore()
    let transport = GateTransport()
    let engine = SyncEngine(store: store, transport: transport)
    await engine.enqueue(method: "PUT", path: "a", body: Data(), drain: false)
    let first = Task { await engine.drain() }
    while await transport.sent.isEmpty { await Task.yield() }
    let second = Task { await engine.enqueue(method: "PUT", path: "b", body: Data()) }
    while await store.all().count < 2 { await Task.yield() }
    await transport.open()
    _ = await first.value
    await second.value
    let sent = await transport.sent
    XCTAssertEqual(sent, ["a", "b"])
    let left = await store.all()
    XCTAssertTrue(left.isEmpty)
  }

  func testReconnectingSkipsTheBackoff() async {
    let store = InMemoryOutboxStore()
    let transport = FakeTransport()
    transport.results["a"] = [.failure(.offline)]
    let engine = SyncEngine(store: store, transport: transport)
    await engine.enqueue(method: "PUT", path: "a", body: Data())
    let waiting = await engine.nextAttempt()
    XCTAssertNotNil(waiting)
    let summary = await engine.drain(ignoringBackoff: true)
    XCTAssertEqual(summary.sent, 1)
    let next = await engine.nextAttempt()
    XCTAssertNil(next)
  }

  func testAWriteTheServerKeepsFailingOnStopsBlockingTheRest() async {
    let store = InMemoryOutboxStore()
    let transport = FakeTransport()
    transport.results["bad"] = Array(repeating: .failure(.server(status: 500, message: nil)), count: 20)
    let engine = SyncEngine(store: store, transport: transport)
    await engine.enqueue(method: "PUT", path: "bad", body: Data(), drain: false)
    await engine.enqueue(method: "PUT", path: "good", body: Data(), drain: false)
    for _ in 0..<SyncEngine.maxServerAttempts { await engine.drain(ignoringBackoff: true) }
    let left = await store.all()
    XCTAssertEqual(left.map(\.path), ["bad"])
    XCTAssertEqual(left.first?.state, .failed)
  }

  func testBeingOfflineNeverParksAWrite() async {
    let store = InMemoryOutboxStore()
    let transport = FakeTransport()
    transport.results["a"] = Array(repeating: .failure(.offline), count: 30)
    let engine = SyncEngine(store: store, transport: transport)
    await engine.enqueue(method: "PUT", path: "a", body: Data(), drain: false)
    for _ in 0..<30 { await engine.drain(ignoringBackoff: true) }
    let item = await store.all().first
    XCTAssertEqual(item?.state, .pending)
  }

  func testDeletingSomethingAlreadyGoneCountsAsDone() async {
    let store = InMemoryOutboxStore()
    let transport = FakeTransport()
    transport.results["x"] = [.failure(.server(status: 404, message: "Not found"))]
    let engine = SyncEngine(store: store, transport: transport)
    await engine.enqueue(method: "DELETE", path: "x", body: Data())
    let left = await store.all()
    XCTAssertTrue(left.isEmpty)
  }

  func testAFirstTryStillInProgressIsRetriedNotFailed() {
    XCTAssertTrue(SyncEngine.isTransient(.server(status: 409, message: "request_in_progress")))
    XCTAssertFalse(SyncEngine.isTransient(.server(status: 409, message: "conflict")))
  }
}

final class AuditFixTests: XCTestCase {
  func testMarksKeepTwoDecimalPlaces() {
    XCTAssertEqual(MarksFormat.number(7.25), "7.25")
    XCTAssertEqual(MarksFormat.number(7.5), "7.5")
    XCTAssertEqual(MarksFormat.number(40), "40")
    XCTAssertEqual(MarksFormat.number(1500), "1500")
  }

  func testEarlierClassesValidation() {
    XCTAssertTrue(EarlierClasses(attended: "", held: "").isValid)
    XCTAssertTrue(EarlierClasses(attended: "12", held: "15").isValid)
    XCTAssertFalse(EarlierClasses(attended: "16", held: "15").isValid)
    XCTAssertFalse(EarlierClasses(attended: "a", held: "15").isValid)
    XCTAssertFalse(EarlierClasses(attended: "1", held: "1001").isValid)
  }

  func testPickersIncludeASavedValueOutsideTheUsualChoices() {
    XCTAssertEqual(NotificationPrefs.leadChoices(including: 45), [15, 30, 45, 60, 120, 1440])
    XCTAssertEqual(NotificationPrefs.briefingTimes(including: "07:30").filter { $0.hasPrefix("07") }, ["07:00", "07:30"])
    XCTAssertEqual(NotificationPrefs.leadLabel(90), "90 minutes before")
  }

  func testTwoSubjectsWithOneNameStaySeparateInWidgets() {
    let a = WidgetSubject(subjectId: "1", name: "Maths", percentage: nil, state: .neutral, margin: "")
    let b = WidgetSubject(subjectId: "2", name: "Maths", percentage: nil, state: .neutral, margin: "")
    XCTAssertNotEqual(a.id, b.id)
  }
}
