import Foundation

/// Every way a request can fail, mapped from the server's error contract
/// (docs/api/v1-contract.md). Screens switch on these instead of status codes.
enum APIError: Error, Equatable {
  case unauthorized
  /// Signed in, but the launch gate is still closed for this account.
  case launchGate
  /// A Student Pro feature.
  case proRequired
  case rateLimited(retryAfter: Int?)
  /// An optional server-side service is not set up yet.
  case notConfigured
  case offline
  case server(status: Int, message: String?)
  case decoding
  /// A conditional GET whose ETag still matches (callers usually never see it).
  case notModified
  /// The request was abandoned (a pull-to-refresh let go, a screen left).
  /// Nothing failed, so screens keep what they show instead of an error.
  case cancelled

  static func from(status: Int, body: Data, retryAfter: String?) -> APIError {
    struct Body: Decodable { let error: String? }
    let error = (try? JSONDecoder().decode(Body.self, from: body))?.error
    switch (status, error) {
    case (401, _): return .unauthorized
    case (403, "launch_gate"): return .launchGate
    // Switched off on the server for now (AI, sharing files).
    case (403, "not_in_beta"): return .notConfigured
    case (403, "pro_required"): return .proRequired
    case (429, _): return .rateLimited(retryAfter: retryAfter.flatMap(Int.init))
    case (503, _): return .notConfigured
    default: return .server(status: status, message: error)
    }
  }

  static func from(_ error: URLError) -> APIError {
    switch error.code {
    case .cancelled:
      return .cancelled
    case .notConnectedToInternet, .networkConnectionLost, .timedOut,
         .cannotConnectToHost, .cannotFindHost, .dataNotAllowed,
         .internationalRoamingOff:
      return .offline
    default:
      return .server(status: 0, message: nil)
    }
  }

  /// Short, human, never "Error: …" (docs/design/DESIGN.md).
  var userMessage: String {
    switch self {
    case .unauthorized: return "You've been signed out. Sign in again to continue."
    case .launchGate: return "Vespor isn't open to everyone yet."
    case .proRequired: return "This is part of Student Pro."
    case let .rateLimited(retryAfter):
      if let retryAfter { return "Too many requests. Try again in \(retryAfter) s." }
      return "Too many requests. Try again in a moment."
    case .notConfigured: return "This isn't available yet."
    case .offline: return "You're offline. We'll catch up when you're back."
    case let .server(_, message):
      return message ?? "Something went wrong on our side. Try again."
    case .decoding: return "Couldn't read the server's reply. Try again."
    case .notModified: return "Already up to date."
    case .cancelled: return "Cancelled."
    }
  }
}
