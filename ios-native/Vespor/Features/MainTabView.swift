import SwiftUI

/// Root tab shell — Today · Subjects · AI · Library · Profile.
/// Feature tabs get their real views as phases land; placeholders until then.
struct MainTabView: View {
  var body: some View {
    TabView {
      TodayView()
        .tabItem { Label("Today", systemImage: "sun.max") }
      SubjectsView()
        .tabItem { Label("Subjects", systemImage: "books.vertical") }
      AiHomeView()
        .tabItem { Label("AI", systemImage: "sparkles") }
      LibraryView()
        .tabItem { Label("Library", systemImage: "building.columns") }
      ProfileView()
        .tabItem { Label("Profile", systemImage: "person.crop.circle") }
    }
    .tint(.vesporPrimary)
  }
}
