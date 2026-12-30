import Foundation

/// Supplies the bearer token for API calls. `forceRefresh` is set on the single
/// retry after a 401, when the cached session JWT has probably expired.
protocol TokenProvider: Sendable {
  func token(forceRefresh: Bool) async throws -> String?
}

/// The result of a conditional GET.
enum Conditional<T> {
  case fresh(T, etag: String?)
  case notModified
}

/// Async JSON client for the Vespor API. Stateless apart from its injected
/// dependencies, so tests swap the session and the token provider.
final class APIClient: @unchecked Sendable {
  let baseURL: URL
  private let tokenProvider: TokenProvider
  private let session: URLSession
  /// Runs before each cached read. The app sends its queued writes here, so a
  /// refresh never brings back the state from before them.
  var beforeRead: (@Sendable () async -> Void)?

  init(baseURL: URL, tokenProvider: TokenProvider, session: URLSession = .shared) {
    self.baseURL = baseURL
    self.tokenProvider = tokenProvider
    self.session = session
  }

  /// ISO 8601 with or without fractional seconds (the API sends them).
  static let decoder: JSONDecoder = {
    let decoder = JSONDecoder()
    let fractional = ISO8601DateFormatter()
    fractional.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    let plain = ISO8601DateFormatter()
    decoder.dateDecodingStrategy = .custom { d in
      let raw = try d.singleValueContainer().decode(String.self)
      if let date = fractional.date(from: raw) ?? plain.date(from: raw) { return date }
      throw DecodingError.dataCorrupted(
        .init(codingPath: d.codingPath, debugDescription: "Bad date \(raw)")
      )
    }
    return decoder
  }()

  static let encoder: JSONEncoder = {
    let encoder = JSONEncoder()
    encoder.dateEncodingStrategy = .iso8601
    return encoder
  }()

  // MARK: Verbs

  func get<T: Decodable>(_ path: String, query: [String: String] = [:]) async throws -> T {
    let (data, _) = try await perform(makeRequest("GET", path, query: query))
    return try decode(data)
  }

  /// GET with an ETag. Returns `.notModified` on 304 so callers keep what they have.
  func getConditional<T: Decodable>(_ path: String, etag: String?) async throws -> Conditional<T> {
    switch try await getConditionalRaw(path, etag: etag) {
    case let .fresh(data, newTag): return .fresh(try decode(data), etag: newTag)
    case .notModified: return .notModified
    }
  }

  /// Conditional GET returning the raw bytes, for callers that also cache them.
  func getConditionalRaw(
    _ path: String, query: [String: String] = [:], etag: String?
  ) async throws -> Conditional<Data> {
    await beforeRead?()
    var request = try makeRequest("GET", path, query: query)
    if let etag { request.setValue(etag, forHTTPHeaderField: "If-None-Match") }
    do {
      let (data, response) = try await perform(request)
      return .fresh(data, etag: response.value(forHTTPHeaderField: "ETag"))
    } catch APIError.notModified {
      return .notModified
    }
  }

  func send<Body: Encodable, T: Decodable>(
    _ method: String,
    _ path: String,
    body: Body,
    idempotencyKey: String? = nil
  ) async throws -> T {
    var request = try makeRequest(method, path)
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.httpBody = try Self.encoder.encode(body)
    if let idempotencyKey { request.setValue(idempotencyKey, forHTTPHeaderField: "Idempotency-Key") }
    let (data, _) = try await perform(request)
    return try decode(data)
  }

  /// Send pre-encoded JSON and return the raw response bytes (outbox replay).
  @discardableResult
  func sendRaw(method: String, path: String, body: Data, idempotencyKey: String?) async throws -> Data {
    var request = try makeRequest(method, path)
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.httpBody = body
    if let idempotencyKey { request.setValue(idempotencyKey, forHTTPHeaderField: "Idempotency-Key") }
    return try await perform(request).0
  }

  // MARK: Plumbing

  private func makeRequest(_ method: String, _ path: String, query: [String: String] = [:]) throws -> URLRequest {
    guard var components = URLComponents(
      url: baseURL.appendingPathComponent(path), resolvingAgainstBaseURL: false
    ) else { throw APIError.server(status: 0, message: nil) }
    if !query.isEmpty {
      components.queryItems = query.sorted { $0.key < $1.key }.map { URLQueryItem(name: $0.key, value: $0.value) }
    }
    guard let url = components.url else { throw APIError.server(status: 0, message: nil) }
    // The server sends `Cache-Control: max-age=30` for browsers. The app keeps
    // its own response cache, and a URLCache hit right after a write would
    // show the student their old data, so every request goes to the network.
    var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData)
    // Reads give up after 20 s instead of URLSession's 60 s, so a stalled
    // request (a cold server, a weak signal) doesn't hold pull-to-refresh
    // spinning; the cached copy stays up. Writes keep the default: AI
    // generation legitimately takes longer, and the outbox retries anyway.
    if method == "GET" { request.timeoutInterval = 20 }
    request.httpMethod = method
    request.setValue("application/json", forHTTPHeaderField: "Accept")
    return request
  }

  private func perform(_ request: URLRequest) async throws -> (Data, HTTPURLResponse) {
    do {
      return try await attempt(request, forceRefresh: false)
    } catch APIError.unauthorized {
      // One retry with a fresh token: the cached session JWT lives ~60 s.
      return try await attempt(request, forceRefresh: true)
    }
  }

  private func attempt(_ original: URLRequest, forceRefresh: Bool) async throws -> (Data, HTTPURLResponse) {
    var request = original
    if let token = try await tokenProvider.token(forceRefresh: forceRefresh) {
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }
    let data: Data
    let response: URLResponse
    do {
      (data, response) = try await session.data(for: request)
    } catch let error as URLError {
      throw APIError.from(error)
    }
    guard let http = response as? HTTPURLResponse else { throw APIError.server(status: 0, message: nil) }
    if http.statusCode == 304 { throw APIError.notModified }
    guard (200..<300).contains(http.statusCode) else {
      throw APIError.from(
        status: http.statusCode,
        body: data,
        retryAfter: http.value(forHTTPHeaderField: "Retry-After")
      )
    }
    return (data, http)
  }

  private func decode<T: Decodable>(_ data: Data) throws -> T {
    do {
      return try Self.decoder.decode(T.self, from: data)
    } catch {
      throw APIError.decoding
    }
  }
}
