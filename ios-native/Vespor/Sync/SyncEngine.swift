import Foundation

/// One queued write. A value snapshot, so the engine's logic never touches
/// SwiftData objects directly and can be tested with an in-memory store.
struct OutboxSnapshot: Equatable, Sendable, Identifiable {
  enum State: String, Sendable { case pending, failed }

  let id: UUID
  /// Insertion order; the drain is strictly FIFO on this.
  var seq: Int
  let createdAt: Date
  let method: String
  let path: String
  let body: Data
  /// Created when the write is queued and reused on every retry, so the
  /// server can recognise a replay (Phase 2 idempotency).
  let idempotencyKey: String
  var state: State
  var attempts: Int
  var nextAttemptAt: Date
  var lastError: String?
}

protocol OutboxStore: Sendable {
  /// All items in FIFO order.
  func all() async -> [OutboxSnapshot]
  /// Stores the item and returns it with its assigned sequence number.
  func insert(_ item: OutboxSnapshot) async -> OutboxSnapshot
  func update(_ item: OutboxSnapshot) async
  func delete(id: UUID) async
  func deleteAll() async
}

protocol OutboxTransport: Sendable {
  /// Throws `APIError` on failure.
  func send(_ item: OutboxSnapshot) async throws
}

/// Sends queued writes in order once the network allows (native apps spec §3).
///
/// Rules: strictly FIFO. A transient failure stops the drain (later writes
/// must not overtake an earlier one) and schedules a retry with exponential
/// backoff. A permanent failure parks the item as failed for the user to
/// retry or discard, and the drain moves on.
actor SyncEngine {
  struct Summary: Equatable {
    var sent = 0
    var failed = 0
    var stopped = false
  }

  struct Status: Equatable {
    var pending = 0
    var failed = 0
  }

  private let store: OutboxStore
  private let transport: OutboxTransport
  private let clock: () -> Date
  private var draining = false

  init(store: OutboxStore, transport: OutboxTransport, clock: @escaping () -> Date = Date.init) {
    self.store = store
    self.transport = transport
    self.clock = clock
  }

  /// Seconds before retry number `attempts`: 2, 4, 8 … capped at 5 minutes.
  static func backoff(attempts: Int) -> TimeInterval {
    min(pow(2, Double(min(attempts, 20))), 300)
  }

  /// Worth retrying later, as opposed to a request the server will never accept.
  static func isTransient(_ error: APIError) -> Bool {
    switch error {
    case .offline, .unauthorized, .launchGate, .rateLimited, .notConfigured, .notModified, .cancelled:
      return true
    case let .server(status, _):
      return status == 0 || status == 408 || status >= 500
    case .proRequired, .decoding:
      return false
    }
  }

  func enqueue(method: String, path: String, body: Data, drain shouldDrain: Bool = true) async {
    let now = clock()
    _ = await store.insert(
      OutboxSnapshot(
        id: UUID(), seq: 0, createdAt: now, method: method, path: path, body: body,
        idempotencyKey: UUID().uuidString, state: .pending, attempts: 0,
        nextAttemptAt: now, lastError: nil
      )
    )
    if shouldDrain { _ = await drain() }
  }

  @discardableResult
  func drain() async -> Summary {
    // Actor methods can re-enter at each await; one drain at a time.
    guard !draining else { return Summary() }
    draining = true
    defer { draining = false }

    var summary = Summary()
    for var item in await store.all() where item.state == .pending {
      let now = clock()
      if item.nextAttemptAt > now {
        summary.stopped = true
        break
      }
      do {
        try await transport.send(item)
        await store.delete(id: item.id)
        summary.sent += 1
      } catch {
        let apiError = error as? APIError ?? .server(status: 0, message: nil)
        item.lastError = apiError.userMessage
        if Self.isTransient(apiError) {
          item.attempts += 1
          var wait = Self.backoff(attempts: item.attempts)
          if case let .rateLimited(retryAfter?) = apiError { wait = TimeInterval(retryAfter) }
          item.nextAttemptAt = now.addingTimeInterval(wait)
          await store.update(item)
          summary.stopped = true
          break
        } else {
          item.state = .failed
          await store.update(item)
          summary.failed += 1
        }
      }
    }
    return summary
  }

  func retry(id: UUID) async {
    guard var item = await store.all().first(where: { $0.id == id }) else { return }
    item.state = .pending
    item.attempts = 0
    item.nextAttemptAt = clock()
    item.lastError = nil
    await store.update(item)
  }

  func discard(id: UUID) async {
    await store.delete(id: id)
  }

  func status() async -> Status {
    let items = await store.all()
    return Status(
      pending: items.filter { $0.state == .pending }.count,
      failed: items.filter { $0.state == .failed }.count
    )
  }

  func failedItems() async -> [OutboxSnapshot] {
    await store.all().filter { $0.state == .failed }
  }

  /// Account changed or signed out: nothing queued may leak to another user.
  func wipe() async {
    await store.deleteAll()
  }
}

/// Test and preview store.
actor InMemoryOutboxStore: OutboxStore {
  private var items: [OutboxSnapshot] = []
  private var nextSeq = 1

  func all() -> [OutboxSnapshot] { items.sorted { $0.seq < $1.seq } }

  func insert(_ item: OutboxSnapshot) -> OutboxSnapshot {
    var copy = item
    copy.seq = nextSeq
    nextSeq += 1
    items.append(copy)
    return copy
  }

  func update(_ item: OutboxSnapshot) {
    if let i = items.firstIndex(where: { $0.id == item.id }) { items[i] = item }
  }

  func delete(id: UUID) { items.removeAll { $0.id == id } }

  func deleteAll() { items.removeAll() }
}

/// Sends outbox items through the API client.
struct APIOutboxTransport: OutboxTransport {
  let api: APIClient

  func send(_ item: OutboxSnapshot) async throws {
    _ = try await api.sendRaw(
      method: item.method, path: item.path, body: item.body,
      idempotencyKey: item.idempotencyKey
    )
  }
}
