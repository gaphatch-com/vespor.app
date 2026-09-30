import Foundation
import ClerkKit

/// Thin async HTTP client for the Vespor backend. Every authenticated request
/// carries the current Clerk session token as `Authorization: Bearer <jwt>` —
/// the same token the Next.js middleware verifies for the web app, so all the
/// server-side auth rules apply unchanged.
struct APIClient {
  static let shared = APIClient()

  private let base = Config.apiBaseURL
  private let session: URLSession = {
    let config = URLSessionConfiguration.default
    config.timeoutIntervalForRequest = 10   // per-request: fast feedback
    config.timeoutIntervalForResource = 300 // total: uploads up to 50 MB need minutes
    config.waitsForConnectivity = true      // wait for network instead of failing instantly

    // 10 MB disk-backed HTTP cache — respects the Cache-Control headers the
    // Vespor API sets (max-age=30, stale-while-revalidate=60). Repeat GETs
    // within the cache window are served from disk (0 network).
    config.urlCache = URLCache(
      memoryCapacity: 4 * 1024 * 1024,   // 4 MB in-memory
      diskCapacity: 10 * 1024 * 1024,    // 10 MB on disk
      directory: nil
    )
    config.requestCachePolicy = .useProtocolCachePolicy
    return URLSession(configuration: config)
  }()
  private let tokenCache = TokenCache()

  /// In-memory store of decoded responses — hit BEFORE the network, so views
  /// show cached data instantly while a background refresh is in flight.
  private let memoryCache = MemoryCache()

  // MARK: Public verbs

  func get<T: Decodable>(_ path: String, query: [String: String] = [:]) async throws -> T {
    try await send(path, method: "GET", query: query, body: Optional<Empty>.none)
  }

  @discardableResult
  func post<Body: Encodable, T: Decodable>(_ path: String, body: Body) async throws -> T {
    let result: T = try await send(path, method: "POST", body: body)
    memoryCache.remove(prefix: cacheKey(path, query: [:]))
    return result
  }

  @discardableResult
  func patch<Body: Encodable, T: Decodable>(_ path: String, body: Body) async throws -> T {
    let result: T = try await send(path, method: "PATCH", body: body)
    memoryCache.remove(prefix: cacheKey(path, query: [:]))
    return result
  }

  @discardableResult
  func put<Body: Encodable, T: Decodable>(_ path: String, body: Body) async throws -> T {
    let result: T = try await send(path, method: "PUT", body: body)
    memoryCache.remove(prefix: cacheKey(path, query: [:]))
    return result
  }

  func delete(_ path: String) async throws {
    let _: Empty = try await send(path, method: "DELETE", body: Optional<Empty>.none)
    memoryCache.remove(prefix: cacheKey(path, query: [:]))
  }

  /// Multipart upload (files route, community, AI extras). `fields` map to the
  /// route's expected form field names; Zod `.strict()` applies on the server,
  /// so send exactly the documented fields.
  @discardableResult
  func upload<T: Decodable>(
    _ path: String,
    fileField: String,
    fileURL: URL,
    mimeType: String,
    fields: [String: String] = [:]
  ) async throws -> T {
    let key = cacheKey(path, query: [:])
    let result: T = try await sendMultipart(
      path: path,
      fileField: fileField,
      fileURL: fileURL,
      mimeType: mimeType,
      fields: fields,
      key: key
    )
    memoryCache.remove(prefix: key)
    return result
  }

  // MARK: Core

  private func send<Body: Encodable, T: Decodable>(
    _ path: String,
    method: String,
    query: [String: String] = [:],
    body: Body?
  ) async throws -> T {
    let key = cacheKey(path, query: query)

    // Fast path: return cached data instantly for GET reads. The URLSession
    // HTTP cache layer + API Cache-Control headers handle actual freshness.
    if method == "GET", let cached: T = memoryCache.get(key) {
      return cached
    }

    guard var components = URLComponents(
      url: base.appendingPathComponent(path),
      resolvingAgainstBaseURL: false
    ) else {
      throw APIError.badURL
    }
    if !query.isEmpty {
      components.queryItems = query.map { URLQueryItem(name: $0.key, value: $0.value) }
    }
    guard let url = components.url else { throw APIError.badURL }

    var request = URLRequest(url: url)
    request.httpMethod = method
    request.setValue("application/json", forHTTPHeaderField: "Accept")

    if let token = try await tokenCache.token() {
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }

    if let body {
      request.setValue("application/json", forHTTPHeaderField: "Content-Type")
      request.httpBody = try Self.encoder.encode(body)
    }

    do {
      let (data, response) = try await session.data(for: request)
      return try Self.handle(data: data, response: response, method: method, key: key)
    } catch let error as APIError {
      // One retry on 401: the cached JWT may have crossed its ~60 s lifetime.
      if case let .server(status, _, _, _) = error, status == 401 {
        guard let token = try await tokenCache.refresh() else { throw error }
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        let (data, response) = try await session.data(for: request)
        return try Self.handle(data: data, response: response, method: method, key: key)
      }
      throw error
    }
  }

  private func sendMultipart<T: Decodable>(
    path: String,
    fileField: String,
    fileURL: URL,
    mimeType: String,
    fields: [String: String],
    key: String
  ) async throws -> T {
    let url = base.appendingPathComponent(path)
    var request = URLRequest(url: url)
    request.httpMethod = "POST"
    request.setValue("application/json", forHTTPHeaderField: "Accept")

    if let token = try await tokenCache.token() {
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }

    // The whole file is buffered in memory (uploads can be large — 200 MB
    // server cap, the app caps itself lower in the UI layer). Streaming via a
    // URLSession upload task is the future fix; for now the dedicated upload
    // session's resource timeout below keeps slow mobile uploads alive.
    let boundary = "vespor-\(UUID().uuidString)"
    request.setValue("multipart/form-data; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")

    var body = Data()
    func append(_ string: String) {
      body.append(Data(string.utf8))
    }
    // Sanitize: a value or filename containing CR/LF (or the boundary) could
    // terminate the current part and smuggle extra parts into the request.
    func sanitize(_ value: String) -> String {
      value
        .replacingOccurrences(of: "\r\n", with: " ")
        .replacingOccurrences(of: "\r", with: " ")
        .replacingOccurrences(of: "\n", with: " ")
        .replacingOccurrences(of: boundary, with: " ")
    }
    for (name, value) in fields {
      append("--\(boundary)\r\n")
      append("Content-Disposition: form-data; name=\"\(sanitize(name))\"\r\n\r\n")
      append("\(sanitize(value))\r\n")
    }
    append("--\(boundary)\r\n")
    let filename = sanitize(fileURL.lastPathComponent)
      .replacingOccurrences(of: "\"", with: "_")
    append("Content-Disposition: form-data; name=\"\(sanitize(fileField))\"; filename=\"\(filename)\"\r\n")
    append("Content-Type: \(sanitize(mimeType))\r\n\r\n")
    let fileData = try Data(contentsOf: fileURL)
    body.append(fileData)
    append("\r\n--\(boundary)--\r\n")
    request.httpBody = body

    let (data, response) = try await session.data(for: request)
    return try Self.handle(data: data, response: response, method: "POST", key: key)
  }

  private static func handle<T: Decodable>(
    data: Data,
    response: URLResponse,
    method: String,
    key: String
  ) throws -> T {
    guard let http = response as? HTTPURLResponse else { throw APIError.noResponse }

    guard (200..<300).contains(http.statusCode) else {
      throw APIError.server(
        status: http.statusCode,
        message: Self.errorMessage(from: data),
        retryAfterSeconds: Self.retryAfter(from: http),
        planLimited: Self.planLimited(from: data)
      )
    }

    if T.self == Empty.self { return Empty() as! T }
    if data.isEmpty { throw APIError.emptyBody }

    do {
      let decoded = try Self.decoder.decode(T.self, from: data)
      if method == "GET" {
        APIClient.shared.memoryCache.set(key, value: decoded, ttl: 30)
      }
      return decoded
    } catch {
      throw APIError.decoding(error)
    }
  }

  private func cacheKey(_ path: String, query: [String: String]) -> String {
    let qs = query.sorted { $0.key < $1.key }.map { "\($0.key)=\($0.value)" }.joined(separator: "&")
    let pathKey = qs.isEmpty ? path : "\(path)?\(qs)"
    // Scope caches per account — a shared device must never serve one user's
    // notes/attendance to the next sign-in.
    return "\(tokenCache.lastUserId ?? "anon")|\(pathKey)"
  }

  /// Wipe both caches — call on sign-out and whenever the signed-in user id
  /// changes. Without this, user A's 30 s-cached GETs are served to user B
  /// who signs in right after on the same device.
  func resetCaches() {
    memoryCache.removeAll()
    session.configuration.urlCache?.removeAllCachedResponses()
  }

  private static func errorMessage(from data: Data) -> String? {
    struct ErrorBody: Decodable { let error: String? }
    return (try? JSONDecoder().decode(ErrorBody.self, from: data))?.error
  }

  private static func retryAfter(from response: HTTPURLResponse) -> Int? {
    guard let raw = response.value(forHTTPHeaderField: "Retry-After"),
          let seconds = Int(raw) else { return nil }
    return seconds
  }

  private static func planLimited(from data: Data) -> Bool {
    struct PlanErrorBody: Decodable { let code: String? }
    return (try? JSONDecoder().decode(PlanErrorBody.self, from: data))?.code == "PLAN_LIMIT"
  }

  // MARK: Coders

  static let decoder: JSONDecoder = {
    let d = JSONDecoder()
    d.dateDecodingStrategy = .custom { decoder in
      let raw = try decoder.singleValueContainer().decode(String.self)
      if let date = iso8601Fractional.date(from: raw) ?? iso8601Plain.date(from: raw) {
        return date
      }
      // API dates are sometimes IST-local day strings (e.g. term dates) —
      // keep them as strings by falling back? No: decode failure is a hard
      // error, so treat plain dates via the full-date formatter too.
      if let date = iso8601DateOnly.date(from: raw) {
        return date
      }
      throw DecodingError.dataCorrupted(
        .init(codingPath: decoder.codingPath, debugDescription: "Unrecognized date: \(raw)")
      )
    }
    return d
  }()

  static let encoder: JSONEncoder = {
    let e = JSONEncoder()
    e.dateEncodingStrategy = .iso8601
    return e
  }()

  private static let iso8601Fractional: ISO8601DateFormatter = {
    let f = ISO8601DateFormatter()
    f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    return f
  }()

  private static let iso8601Plain: ISO8601DateFormatter = {
    let f = ISO8601DateFormatter()
    f.formatOptions = [.withInternetDateTime]
    return f
  }()

  private static let iso8601DateOnly: ISO8601DateFormatter = {
    let f = ISO8601DateFormatter()
    f.formatOptions = [.withFullDate]
    return f
  }()
}

// MARK: - In-memory response cache

/// Stores decoded API responses keyed by path+query. The HTTP layer (URLCache)
/// handles freshness, but this gives an INSTANT paint — the view gets cached
/// data synchronously while the network round-trip completes. TTL is short
/// (30 s) so the data never drifts far.
private final class MemoryCache {
  private var store: [String: (data: Any, expiresAt: Date)] = [:]
  private let lock = NSLock()

  func get<T: Decodable>(_ key: String) -> T? {
    lock.lock()
    defer { lock.unlock() }
    guard let entry = store[key], Date() < entry.expiresAt else {
      store[key] = nil
      return nil
    }
    return entry.data as? T
  }

  func set<T: Decodable>(_ key: String, value: T, ttl: TimeInterval) {
    lock.lock()
    defer { lock.unlock() }
    store[key] = (value, Date().addingTimeInterval(ttl))
  }

  func remove(prefix: String) {
    lock.lock()
    defer { lock.unlock() }
    for key in store.keys where key.hasPrefix(prefix) {
      store[key] = nil
    }
  }

  func removeAll() {
    lock.lock()
    defer { lock.unlock() }
    store.removeAll()
  }
}

// MARK: - Token cache

/// Caches the Clerk session JWT so rapid-fire API calls don't each trigger a
/// `getToken()` round-trip. Clerk.shared is main-actor-bound, so cache misses
/// hop to the main actor only when a fresh token is actually needed.
private final class TokenCache {
  private var cached: String?
  private var expiresAt = Date.distantPast
  /// Snapshot of the signed-in user's id, captured with each token fetch —
  /// cache keys are scoped by it so accounts never share cached responses.
  private(set) var lastUserId: String?

  func token() async throws -> String? {
    #if DEBUG
    // Dev sign-in bypass: the local backend (`npm run dev:local`) treats every
    // request as the dev user, so no Clerk token is sent.
    if Config.devSkipAuth {
      cached = nil
      lastUserId = "dev"
      return nil
    }
    #endif
    guard Config.clerkConfigured else {
      cached = nil
      lastUserId = nil
      return nil
    }
    // Fresh for ~45 s of the ~60 s JWT lifetime — conservative enough that we
    // won't serve a nearly-expired token the backend rejects.
    if let cached, Date() < expiresAt {
      return cached
    }
    return try await refresh()
  }

  func refresh() async throws -> String? {
    let (fresh, userId) = try await fetchToken()
    cached = fresh
    lastUserId = userId
    expiresAt = Date().addingTimeInterval(45)
    return fresh
  }

  @MainActor
  private func fetchToken() async throws -> (token: String?, userId: String?) {
    guard let session = Clerk.shared.session else { return (nil, nil) }
    let token = try await session.getToken()
    return (token, Clerk.shared.user?.id)
  }
}

/// Placeholder for empty request/response bodies.
struct Empty: Codable {}
