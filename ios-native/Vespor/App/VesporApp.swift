import ClerkKit
import SwiftUI

@main
struct VesporApp: App {
  @State private var model = AppModel.live()

  init() {
    // Guard until keys exist: only touch Clerk when a real key is present.
    if Config.clerkConfigured {
      Clerk.configure(publishableKey: Config.clerkPublishableKey)
    }
    Self.styleNavigationBars()
  }

  /// Navigation titles are UIKit-drawn, so they need Nunito set explicitly.
  private static func styleNavigationBars() {
    let appearance = UINavigationBar.appearance()
    appearance.largeTitleTextAttributes = [
      .font: VesporTypography.uiFont(.display, sizeCategory: .large),
      .foregroundColor: UIColor(VesporColor.ink),
    ]
    appearance.titleTextAttributes = [
      .font: VesporTypography.uiFont(.heading, sizeCategory: .large),
      .foregroundColor: UIColor(VesporColor.ink),
    ]
  }

  var body: some Scene {
    WindowGroup {
      RootView()
        .environment(model)
        .environment(Clerk.shared)
        .tint(VesporColor.mintDeep)
        .onOpenURL { url in
          if let link = DeepLink(url: url) { model.open(link) }
        }
    }
  }
}
