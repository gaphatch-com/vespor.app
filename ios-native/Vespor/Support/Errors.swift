import Foundation

enum APIError: LocalizedError {
  case badURL
  case noResponse
  case emptyBody
  case server(status: Int, message: String?, retryAfterSeconds: Int?, planLimited: Bool)
  case decoding(Error)

  /// True when the server refused the action because the current plan doesn't
  /// include it (403 `PLAN_LIMIT`) — the UI should show upsell copy, not an
  /// error. Never infer entitlement from a failed fetch (BUG-059); mirror the
  /// plan from `/api/user/me` instead.
  var isPlanLimit: Bool {
    if case let .server(_, _, _, planLimited) = self { return planLimited }
    return false
  }

  /// Server-suggested cooldown for 429 responses (rate limiter sets
  /// Retry-After). The UI should surface this rather than retry blindly —
  /// the read tier allows 60/min, write 20/min, upload 10/min, ai 10/min.
  var retryAfterSeconds: Int? {
    if case let .server(_, _, retryAfter, _) = self { return retryAfter }
    return nil
  }

  var errorDescription: String? {
    switch self {
    case .badURL: return "Couldn't build the request URL."
    case .noResponse: return "No response from the server."
    case .emptyBody: return "The server returned an empty response."
    case let .server(status, message, retryAfter, planLimited):
      if let message { return message }
      if planLimited { return "This needs Student Pro." }
      if status == 401 { return "You're signed out. Please sign in again." }
      if status == 429 {
        if let retryAfter { return "Too many requests. Try again in \(retryAfter) s." }
        return "Too many requests. Slow down a moment."
      }
      if status == 503 { return "This feature isn't configured yet." }
      return "Request failed (\(status))."
    case let .decoding(error):
      return "Couldn't read the server response. \(error.localizedDescription)"
    }
  }
}
