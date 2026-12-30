import Foundation
import Observation

/// A GET the app can show offline: the last good response comes from the
/// response cache immediately, then the network replaces it. When the network
/// fails and something is cached, the cached value stays up and `isStale`
/// says so; `error` is set only when there is nothing to show.
@MainActor
@Observable
final class CachedResource<T: Codable> {
  let path: String
  let query: [String: String]

  private(set) var value: T?
  private(set) var isStale = false
  private(set) var isLoading = false
  private(set) var error: APIError?
  /// Why the last refresh failed while older data stays on screen.
  private(set) var refreshError: APIError?
  /// Counts local edits, so a response that was already on its way when the
  /// student changed something does not undo the change on screen.
  @ObservationIgnored private var edits = 0

  init(path: String, query: [String: String] = [:]) {
    self.path = path
    self.query = query
  }

  /// The cache key: path plus a stable query string.
  var key: String {
    guard !query.isEmpty else { return path }
    return path + "?" + query.sorted { $0.key < $1.key }.map { "\($0.key)=\($0.value)" }.joined(separator: "&")
  }

  func load(api: APIClient, cache: ResponseCache) async {
    isLoading = true
    defer { isLoading = false }

    let cached = await cache.get(key)
    if value == nil, let cached, let decoded = try? APIClient.decoder.decode(T.self, from: cached.data) {
      value = decoded
    }
    let editsAtStart = edits

    do {
      switch try await api.getConditionalRaw(path, query: query, etag: value == nil ? nil : cached?.etag) {
      case let .fresh(data, etag):
        guard let decoded = try? APIClient.decoder.decode(T.self, from: data) else {
          throw APIError.decoding
        }
        guard edits == editsAtStart else { return }
        value = decoded
        await cache.put(key, data: data, etag: etag)
      case .notModified:
        break
      }
      isStale = false
      error = nil
      refreshError = nil
    } catch {
      let apiError = error as? APIError ?? .server(status: 0, message: nil)
      // Abandoned, not failed: keep whatever is on screen as it was.
      if apiError == .cancelled || error is CancellationError { return }
      if value == nil {
        self.error = apiError
      } else {
        isStale = true
        refreshError = apiError
      }
    }
  }

  /// A local edit: shown at once and written through to the cache, so it
  /// survives a relaunch before the outbox has synced.
  func replace(_ newValue: T, cache: ResponseCache) async {
    edits += 1
    value = newValue
    if let data = try? APIClient.encoder.encode(newValue) {
      await cache.put(key, data: data, etag: nil)
    }
  }
}
