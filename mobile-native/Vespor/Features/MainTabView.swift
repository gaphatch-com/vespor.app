import SwiftUI

struct MainTabView: View {
  // Single source of truth for the signed-in session's data. Owned here so it
  // lives for the whole signed-in session and resets on sign-out, and injected
  // into the environment so every tab reads from the same cache.
  @State private var store = DataStore()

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
