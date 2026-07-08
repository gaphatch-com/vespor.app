import Foundation
import ClerkKit

/// Thin async HTTP client for the Scholr backend. Every authenticated request
/// carries the current Clerk session token as `Authorization: Bearer <jwt>` —
/// the same token the Next.js middleware verifies for the web app, so all the
/// server-side auth + RLS rules apply unchanged.
struct APIClient {
  static let shared = APIClient()

  private let base = Config.apiBaseURL
  private let session: URLSession = {
    let config = URLSessionConfiguration.default
    config.timeoutIntervalForRequest = 10   // per-request: fast feedback
    config.timeoutIntervalForResource = 30  // total (with retries): hard cap
    config.waitsForConnectivity = true      // wait for network instead of failing instantly
    return URLSession(configuration: config)
  }()
  private let tokenCache = TokenCache()

  // MARK: Public verbs

  func get<T: Decodable>(_ path: String, query: [String: String] = [:]) async throws -> T {
    try await send(path, method: "GET", query: query, body: Optional<Empty>.none)
  }

  @discardableResult
  func post<Body: Encodable, T: Decodable>(_ path: String, body: Body) async throws -> T {
    try await send(path, method: "POST", body: body)
  }

  @discardableResult
  func patch<Body: Encodable, T: Decodable>(_ path: String, body: Body) async throws -> T {
    try await send(path, method: "PATCH", body: body)
  }

  @discardableResult
  func put<Body: Encodable, T: Decodable>(_ path: String, body: Body) async throws -> T {
    try await send(path, method: "PUT", body: body)
  }

  func delete(_ path: String) async throws {
    let _: Empty = try await send(path, method: "DELETE", body: Optional<Empty>.none)
  }

  // MARK: Core

  private func send<Body: Encodable, T: Decodable>(
    _ path: String,
    method: String,
    query: [String: String] = [:],
    body: Body?
  ) async throws -> T {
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

    let (data, response) = try await session.data(for: request)
    guard let http = response as? HTTPURLResponse else { throw APIError.noResponse }

    guard (200..<300).contains(http.statusCode) else {
      throw APIError.server(status: http.statusCode, message: Self.errorMessage(from: data))
    }

    // Endpoints that return no body (or where the caller ignores it).
    if T.self == Empty.self { return Empty() as! T }
    if data.isEmpty { throw APIError.emptyBody }

    do {
      return try Self.decoder.decode(T.self, from: data)
    } catch {
      throw APIError.decoding(error)
    }
  }

  private static func errorMessage(from data: Data) -> String? {
    struct ErrorBody: Decodable { let error: String? }
    return (try? JSONDecoder().decode(ErrorBody.self, from: data))?.error
  }

  // MARK: Coders

  static let decoder: JSONDecoder = {
    let d = JSONDecoder()
    d.dateDecodingStrategy = .custom { decoder in
      let raw = try decoder.singleValueContainer().decode(String.self)
      if let date = iso8601Fractional.date(from: raw) ?? iso8601Plain.date(from: raw) {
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
}

// MARK: - Token cache

/// Caches the Clerk session JWT so rapid-fire API calls (e.g. Dashboard loading
/// subjects + tasks in parallel) don't each trigger a `getToken()` round-trip.
/// Clerk.shared is main-actor-bound, so cache misses hop to the main actor
/// only when a fresh token is actually needed.
private final class TokenCache {
  private var cached: String?
  private var expiresAt = Date.distantPast

  func token() async throws -> String? {
    guard Config.clerkConfigured else {
      cached = nil
      return nil
    }
    // Return cached token while it's still fresh (75 % of the typical JWT
    // lifetime, which is ~60 s — so ~45 s).  Conservative enough that we won't
    // serve a nearly-expired token that the backend rejects.
    if let cached, Date() < expiresAt {
      return cached
    }
    // Cache miss — hop to the main actor to get a fresh token from Clerk.
    let fresh = try await fetchToken()
    cached = fresh
    expiresAt = Date().addingTimeInterval(45)
    return fresh
  }

  @MainActor
  private func fetchToken() async throws -> String? {
    guard let session = Clerk.shared.session else { return nil }
    return try await session.getToken()
  }
}

/// Placeholder for empty request/response bodies.
struct Empty: Codable {}

enum APIError: LocalizedError {
  case badURL
  case noResponse
  case emptyBody
  case server(status: Int, message: String?)
  case decoding(Error)

  var errorDescription: String? {
    switch self {
    case .badURL: return "Couldn't build the request URL."
    case .noResponse: return "No response from the server."
    case .emptyBody: return "The server returned an empty response."
    case let .server(status, message):
      if let message { return message }
      if status == 401 { return "You're signed out. Please sign in again." }
      if status == 503 { return "The service isn't configured yet." }
      return "Request failed (\(status))."
    case let .decoding(error):
      return "Couldn't read the server response. \(error.localizedDescription)"
    }
  }
}
