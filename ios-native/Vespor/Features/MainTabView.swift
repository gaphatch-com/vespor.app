import SwiftUI

/// The five tabs (native apps spec §4): Today, Plan, Subjects, Study, Me.
struct MainTabView: View {
  @Environment(AppModel.self) private var model

  var body: some View {
    @Bindable var model = model
    TabView(selection: $model.selectedTab) {
      TodayView()
        .tabItem { Label("Today", systemImage: "sun.max") }
        .tag(AppTab.today)
      PlanView()
        .tabItem { Label("Plan", systemImage: "calendar") }
      .tag(AppTab.plan)
      SubjectsView()
      .tabItem { Label("Subjects", systemImage: "books.vertical") }
      .tag(AppTab.subjects)
      StudyView()
        .tabItem { Label("Study", systemImage: "sparkles") }
      .tag(AppTab.study)
      MeView()
        .tabItem { Label("Me", systemImage: "person.crop.circle") }
        .tag(AppTab.me)
    }
  }
}
