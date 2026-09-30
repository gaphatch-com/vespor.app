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
      ComingSoonView(
        title: "Plan",
        heading: "Your week, planned",
        message: "Timetable, study blocks and a focus timer are coming in the next update."
      )
      .tabItem { Label("Plan", systemImage: "calendar") }
      .tag(AppTab.plan)
      ComingSoonView(
        title: "Subjects",
        heading: "Every subject in one place",
        message: "Attendance, marks, notes and files for each subject are coming in the next update."
      )
      .tabItem { Label("Subjects", systemImage: "books.vertical") }
      .tag(AppTab.subjects)
      ComingSoonView(
        title: "Study",
        heading: "Study smarter",
        message: "Flashcards, quizzes, past papers and your study plan are coming soon."
      )
      .tabItem { Label("Study", systemImage: "sparkles") }
      .tag(AppTab.study)
      MeView()
        .tabItem { Label("Me", systemImage: "person.crop.circle") }
        .tag(AppTab.me)
    }
  }
}

/// A tab that is not built yet: an honest empty state, not a dead end.
struct ComingSoonView: View {
  let title: String
  let heading: String
  let message: String

  var body: some View {
    NavigationStack {
      ScrollView {
        EmptyState(pose: .thinking, title: heading, message: message)
          .padding(.top, VesporSpace.xxl)
      }
      .background(VesporColor.bg)
      .navigationTitle(title)
    }
  }
}
