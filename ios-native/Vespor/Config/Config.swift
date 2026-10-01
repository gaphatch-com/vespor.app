import Foundation

/// Values injected from build settings through Info.plist (see project.yml).
enum Config {
  static let apiBaseURL: URL = {
    let raw = infoString("VesporAPIBaseURL") ?? "https://vespor.app"
    return URL(string: raw) ?? URL(string: "https://vespor.app")!
  }()

  /// Clerk publishable key (not a secret). Empty keeps auth behind the setup
  /// screen instead of crashing.
  static let clerkPublishableKey: String = infoString("VesporClerkPublishableKey") ?? ""

  static var clerkConfigured: Bool { clerkPublishableKey.hasPrefix("pk_") }

  /// DEBUG builds only: skip Clerk sign-in and talk to the local backend
  /// started with `npm run dev:local`, which treats every request as one fixed
  /// dev user. Always false in Release, whatever the build setting says.
  static var devSkipAuth: Bool {
    #if DEBUG
    return infoString("VesporDevSkipAuth")?.uppercased() == "YES"
    #else
    return false
    #endif
  }

  private static func infoString(_ key: String) -> String? {
    guard let value = Bundle.main.object(forInfoDictionaryKey: key) as? String else { return nil }
    let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
    return trimmed.isEmpty ? nil : trimmed
  }
}
