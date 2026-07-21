import SwiftUI
import UIKit

struct MainTabView: View {
  // Single source of truth for the signed-in session's data. Owned here so it
  // lives for the whole signed-in session and resets on sign-out, and injected
  // into the environment so every tab reads from the same cache.
  @State private var store = DataStore()

  // The tab bar is the one surface `.tint()` in VesporApp can't fully theme:
  // tint colors the *selected* item, but the bar's own background and the
  // unselected items still come from UIKit's system chrome. Left alone, that
  // renders as neutral system gray-black against our warm #12100D canvas —
  // visibly cooler than every other surface. Mirror Android's
  // `NavigationBar(containerColor = colors.card)` so all three clients read
  // the same. Configured in init() because UITabBar appearance is UIKit-side.
  init() {
    let appearance = UITabBarAppearance()
    // Opaque, not the default blur: the blur samples the scrolling content
    // underneath and shifts hue as you scroll. v2 is dark-locked, so a flat
    // card fill stays consistent.
    appearance.configureWithOpaqueBackground()
    appearance.backgroundColor = UIColor(Color.vesporCard)
    appearance.shadowColor = UIColor(Color.vesporBorder)

    let items = appearance.stackedLayoutAppearance
    items.normal.iconColor = UIColor(Color.vesporMutedForeground)
    items.normal.titleTextAttributes = [
      .foregroundColor: UIColor(Color.vesporMutedForeground)
    ]
    items.selected.iconColor = UIColor(Color.vesporPrimary)
    items.selected.titleTextAttributes = [
      .foregroundColor: UIColor(Color.vesporPrimary)
    ]
    // Compact (landscape) and inline layouts inherit the same mapping, or the
    // bar reverts to system gray when the phone is rotated.
    appearance.inlineLayoutAppearance = items
    appearance.compactInlineLayoutAppearance = items

    UITabBar.appearance().standardAppearance = appearance
    // iOS 15+ draws scrollEdgeAppearance when content sits under the bar;
    // without it the bar goes transparent at rest and the warm fill is lost.
    UITabBar.appearance().scrollEdgeAppearance = appearance
  }

  var body: some View {
    TabView {
      DashboardView()
        .tabItem { Label("Home", systemImage: "house.fill") }

      SubjectsView()
        .tabItem { Label("Subjects", systemImage: "books.vertical.fill") }

      AttendanceOverviewView()
        .tabItem { Label("Attendance", systemImage: "chart.pie.fill") }

      TasksView()
        .tabItem { Label("Tasks", systemImage: "checklist") }

      SettingsView()
        .tabItem { Label("Settings", systemImage: "gearshape.fill") }
    }
    .environment(store)
    // Prefetch user + subjects + tasks + notes + attendance in parallel on
    // sign-in, so every tab is populated before it's first opened.
    .task { await store.prefetchAll() }
  }
}
