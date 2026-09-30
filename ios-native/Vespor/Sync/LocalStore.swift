import Foundation
import SwiftData

/// A queued write, persisted so it survives the app being killed.
@Model
final class OutboxRecord {
  @Attribute(.unique) var id: UUID
  var seq: Int
  var createdAt: Date
  var method: String
  var path: String
  var body: Data
  var idempotencyKey: String
  var stateRaw: String
  var attempts: Int
  var nextAttemptAt: Date
  var lastError: String?

  init(_ s: OutboxSnapshot) {
    id = s.id
    seq = s.seq
    createdAt = s.createdAt
    method = s.method
    path = s.path
    body = s.body
    idempotencyKey = s.idempotencyKey
    stateRaw = s.state.rawValue
    attempts = s.attempts
    nextAttemptAt = s.nextAttemptAt
    lastError = s.lastError
  }

  var snapshot: OutboxSnapshot {
    OutboxSnapshot(
      id: id, seq: seq, createdAt: createdAt, method: method, path: path, body: body,
      idempotencyKey: idempotencyKey, state: .init(rawValue: stateRaw) ?? .pending,
      attempts: attempts, nextAttemptAt: nextAttemptAt, lastError: lastError
    )
  }
}

/// A GET response kept for offline reading.
@Model
final class CachedResponse {
  @Attribute(.unique) var path: String
  var data: Data
  var etag: String?
  var fetchedAt: Date

  init(path: String, data: Data, etag: String?, fetchedAt: Date) {
    self.path = path
    self.data = data
    self.etag = etag
    self.fetchedAt = fetchedAt
  }
}

enum LocalStore {
  static func makeContainer(inMemory: Bool = false) throws -> ModelContainer {
    // SwiftData stores under Application Support, which does not exist on a
    // fresh install; creating it first avoids a noisy store "recovery".
    if !inMemory, let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first {
      try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    }
    let schema = Schema([OutboxRecord.self, CachedResponse.self])
    return try ModelContainer(
      for: schema,
      configurations: ModelConfiguration(schema: schema, isStoredInMemoryOnly: inMemory)
    )
  }
}

@ModelActor
actor SwiftDataOutboxStore: OutboxStore {
  func all() -> [OutboxSnapshot] {
    let fetch = FetchDescriptor<OutboxRecord>(sortBy: [SortDescriptor(\.seq)])
    return ((try? modelContext.fetch(fetch)) ?? []).map(\.snapshot)
  }

  func insert(_ item: OutboxSnapshot) -> OutboxSnapshot {
    var copy = item
    copy.seq = (all().last?.seq ?? 0) + 1
    modelContext.insert(OutboxRecord(copy))
    try? modelContext.save()
    return copy
  }

  func update(_ item: OutboxSnapshot) {
    guard let record = record(item.id) else { return }
    record.stateRaw = item.state.rawValue
    record.attempts = item.attempts
    record.nextAttemptAt = item.nextAttemptAt
    record.lastError = item.lastError
    try? modelContext.save()
  }

  func delete(id: UUID) {
    if let record = record(id) {
      modelContext.delete(record)
      try? modelContext.save()
    }
  }

  func deleteAll() {
    try? modelContext.delete(model: OutboxRecord.self)
    try? modelContext.save()
  }

  private func record(_ id: UUID) -> OutboxRecord? {
    var fetch = FetchDescriptor<OutboxRecord>(predicate: #Predicate { $0.id == id })
    fetch.fetchLimit = 1
    return try? modelContext.fetch(fetch).first
  }
}

/// Last good response per path, so screens open instantly and work offline.
@ModelActor
actor ResponseCache {
  struct Entry: Sendable {
    let data: Data
    let etag: String?
    let fetchedAt: Date
  }

  func get(_ path: String) -> Entry? {
    guard let row = row(path) else { return nil }
    return Entry(data: row.data, etag: row.etag, fetchedAt: row.fetchedAt)
  }

  func put(_ path: String, data: Data, etag: String?) {
    if let row = row(path) {
      row.data = data
      row.etag = etag
      row.fetchedAt = .now
    } else {
      modelContext.insert(CachedResponse(path: path, data: data, etag: etag, fetchedAt: .now))
    }
    try? modelContext.save()
  }

  func wipe() {
    try? modelContext.delete(model: CachedResponse.self)
    try? modelContext.save()
  }

  private func row(_ path: String) -> CachedResponse? {
    var fetch = FetchDescriptor<CachedResponse>(predicate: #Predicate { $0.path == path })
    fetch.fetchLimit = 1
    return try? modelContext.fetch(fetch).first
  }
}
