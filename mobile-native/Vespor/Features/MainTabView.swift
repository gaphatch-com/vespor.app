import SwiftUI
import Observation

/// Loads and caches the signed-in user's profile for screens that need it
/// (dashboard greeting, settings). Injected into the environment.
@MainActor
@Observable
final class SessionStore {
  var user: CurrentUser?
  var loadFailed = false

  func loadIfNeeded() async {
    guard user == nil else { return }
    await reload()
  }

  func reload() async {
    do {
      user = try await APIClient.shared.get("/api/user/me")
      loadFailed = false
    } catch {
      loadFailed = true
    }
  }
}

struct MainTabView: View {
  @State private var session = SessionStore()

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
    .environment(session)
    .task { await session.loadIfNeeded() }
  }
}
