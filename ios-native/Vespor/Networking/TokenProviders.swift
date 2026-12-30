import ClerkKit
import Foundation

/// Bearer tokens from the signed-in Clerk session. Kept behind the
/// `TokenProvider` protocol so the auth vendor can be swapped (native apps
/// spec §10: the Android Clerk SDK is young; iOS mirrors the seam).
struct ClerkTokenProvider: TokenProvider {
  func token(forceRefresh: Bool) async throws -> String? {
    try await Self.fetch(skipCache: forceRefresh)
  }

  /// `skipCache` on the retry after a 401: the cached JWT was rejected, so
  /// handing the same one back would fail again.
  @MainActor
  private static func fetch(skipCache: Bool) async throws -> String? {
    guard let session = Clerk.shared.session else { return nil }
    return try await session.getToken(.init(skipCache: skipCache))
  }
}

#if DEBUG
/// Local development: the backend started with `npm run dev:local` treats
/// every request as the dev user, so no token is sent.
struct DevTokenProvider: TokenProvider {
  func token(forceRefresh: Bool) async throws -> String? { nil }
}
#endif
