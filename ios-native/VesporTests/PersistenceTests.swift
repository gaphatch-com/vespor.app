import SwiftData
import XCTest
@testable import Vespor

final class PersistenceTests: XCTestCase {
  private func container() throws -> ModelContainer {
    try LocalStore.makeContainer(inMemory: true)
  }

  private func snapshot(_ path: String) -> OutboxSnapshot {
    OutboxSnapshot(
      id: UUID(), seq: 0, createdAt: .now, method: "PUT", path: path,
      body: Data("{}".utf8), idempotencyKey: UUID().uuidString, state: .pending,
      attempts: 0, nextAttemptAt: .now, lastError: nil
    )
  }

  func testOutboxStoreKeepsFIFOOrderAndRoundTripsFields() async throws {
    let store = SwiftDataOutboxStore(modelContainer: try container())
    let a = await store.insert(snapshot("a"))
    _ = await store.insert(snapshot("b"))
    let ordered = await store.all()
    XCTAssertLessThan(a.seq, ordered[1].seq)

    var changed = a
    changed.state = .failed
    changed.attempts = 3
    changed.lastError = "Task not found"
    await store.update(changed)

    let all = await store.all()
    XCTAssertEqual(all.map(\.path), ["a", "b"])
    XCTAssertEqual(all[0], changed)

    await store.delete(id: a.id)
    let afterDelete = await store.all()
    XCTAssertEqual(afterDelete.map(\.path), ["b"])
    await store.deleteAll()
    let empty = await store.all()
    XCTAssertTrue(empty.isEmpty)
  }

  func testEngineRunsOnTheSwiftDataStore() async throws {
    let store = SwiftDataOutboxStore(modelContainer: try container())
    let transport = FakeTransport()
    let engine = SyncEngine(store: store, transport: transport)
    await engine.enqueue(method: "PUT", path: "x", body: Data(), drain: false)
    let summary = await engine.drain()
    XCTAssertEqual(summary.sent, 1)
  }

  func testResponseCacheStoresAndReplacesByPath() async throws {
    let cache = ResponseCache(modelContainer: try container())
    let missing = await cache.get("api/widget/today")
    XCTAssertNil(missing)

    await cache.put("api/widget/today", data: Data("one".utf8), etag: "\"1\"")
    await cache.put("api/widget/today", data: Data("two".utf8), etag: "\"2\"")
    let hit = await cache.get("api/widget/today")
    XCTAssertEqual(hit?.data, Data("two".utf8))
    XCTAssertEqual(hit?.etag, "\"2\"")

    await cache.wipe()
    let gone = await cache.get("api/widget/today")
    XCTAssertNil(gone)
  }
}
