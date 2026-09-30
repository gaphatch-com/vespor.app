import Foundation

/// App configuration, read from Info.plist (values injected from build settings
/// `API_BASE_URL` / `CLERK_PUBLISHABLE_KEY` — see project.yml).
///
/// Mirrors the web app's "guard until keys exist" convention: the app builds and
/// runs before Clerk is wired up, showing a setup screen instead of crashing.
enum Config {
  /// Base URL of the Vespor backend (the same Next.js API routes the web app uses).
  static let apiBaseURL: URL = {
    let raw = infoString("VesporAPIBaseURL") ?? "https://vespor.app"
    return URL(string: raw) ?? URL(string: "https://vespor.app")!
  }()

  /// Clerk publishable key. Empty until provided — auth stays gated behind the
  /// setup screen while empty.
  static let clerkPublishableKey: String = infoString("VesporClerkPublishableKey") ?? ""

  /// Whether Clerk has a usable key configured.
  static var clerkConfigured: Bool {
    let key = clerkPublishableKey.trimmingCharacters(in: .whitespacesAndNewlines)
    return key.hasPrefix("pk_")
  }

  /// DEBUG builds only: skip Clerk sign-in and talk to the local backend started
  /// with `npm run dev:local`, which treats every request as one fixed dev user.
  /// Always false in Release, whatever the build setting says.
  static var devSkipAuth: Bool {
    #if DEBUG
    return infoString("VesporDevSkipAuth")?.uppercased() == "YES"
    #else
    return false
    #endif
  }

  private static func infoString(_ key: String) -> String? {
    guard let value = Bundle.main.object(forInfoDictionaryKey: key) as? String else {
      return nil
    }
    let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
    return trimmed.isEmpty ? nil : trimmed
  }
}
