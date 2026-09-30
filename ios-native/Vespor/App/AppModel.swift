import Foundation
import Observation

/// App-wide state and dependencies, created once at launch and passed down
/// through the SwiftUI environment (no DI framework — native spec §3).
@MainActor
@Observable
final class AppModel {
  let api: APIClient
  var selectedTab: AppTab = .today
  /// Set when any request comes back `launch_gate`; the root swaps to the
  /// "not open yet" screen instead of showing a broken app.
  var launchGateClosed = false

  init(api: APIClient) {
    self.api = api
  }

  static func live() -> AppModel {
    #if DEBUG
    if Config.devSkipAuth {
      return AppModel(api: APIClient(baseURL: Config.apiBaseURL, tokenProvider: DevTokenProvider()))
    }
    #endif
    return AppModel(api: APIClient(baseURL: Config.apiBaseURL, tokenProvider: ClerkTokenProvider()))
  }

  /// Route errors that change the whole app, not just one screen.
  func handle(_ error: Error) {
    if (error as? APIError) == .launchGate { launchGateClosed = true }
  }

  func open(_ link: DeepLink) {
    selectedTab = link.tab
  }
}
