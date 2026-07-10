import SwiftUI
import Observation

@MainActor
@Observable
final class DashboardViewModel {
  var subjects: [Subject] = []
  var tasks: [TaskItem] = []
  var state: LoadState<Bool> = .loading

  func load() async {
    // Fast path: if we already have data, skip the spinner on tab switches —
    // just refresh silently in the background.
    let hasData = !subjects.isEmpty || !tasks.isEmpty
    if !hasData { state = .loading }
    do {
      async let s: [Subject] = APIClient.shared.get("/api/subjects")
      async let t: [TaskItem] = APIClient.shared.get("/api/tasks")
      subjects = try await s
      tasks = try await t
      state = .loaded(true)
    } catch {
      if !hasData { state = .failed(error.localizedDescription) }
    }
  }

  var openTasks: [TaskItem] {
    tasks.filter { !$0.completed }
      .sorted { ($0.dueAt ?? .distantFuture) < ($1.dueAt ?? .distantFuture) }
  }

  var dueSoon: [TaskItem] { Array(openTasks.prefix(4)) }
}

struct DashboardView: View {
  @Environment(SessionStore.self) private var session
  @State private var vm = DashboardViewModel()

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(alignment: .leading, spacing: 18) {
          greeting
          switch vm.state {
          case .loading:
            ProgressView().tint(.scholrPrimary).frame(maxWidth: .infinity).padding(.top, 40)
          case let .failed(message):
            ErrorStateView(message: message) { Task { await vm.load() } }
          case .loaded:
            stats
            dueSoonSection
            subjectsSection
          }
        }
        .padding(16)
      }
      .scholrBackground()
      .navigationTitle("Home")
      .navigationBarTitleDisplayMode(.large)
      .task { await vm.load() }
      .refreshable {
        await vm.load()
        await session.reload()
      }
    }
  }

  private var greeting: some View {
    HStack(spacing: 12) {
      VStack(alignment: .leading, spacing: 3) {
        Text("Hi, \(session.user?.displayName ?? "there") 👋")
          .font(.scholrTitle)
          .foregroundStyle(Color.scholrForeground)
        HStack(spacing: 6) {
          if let stream = session.user?.studentProfile?.stream,
             let s = StudentStream(rawValue: stream) {
            Chip(text: s.label, tint: .scholrPrimary)
          }
          Chip(text: session.user?.isPro == true ? "Student Pro" : "Free",
               tint: session.user?.isPro == true ? .scholrSecondary : .scholrMutedForeground)
        }
      }
      Spacer()
    }
  }

  private var stats: some View {
    HStack(spacing: Metric.gap) {
      StatCard(value: "\(vm.subjects.count)", label: "Subjects", systemImage: "books.vertical.fill")
      StatCard(value: "\(vm.openTasks.count)", label: "Open tasks", systemImage: "checklist", tint: .scholrSecondary)
    }
  }

  @ViewBuilder
  private var dueSoonSection: some View {
    if !vm.dueSoon.isEmpty {
      VStack(alignment: .leading, spacing: Metric.gap) {
        SectionHeader(title: "Due soon")
        ForEach(vm.dueSoon) { task in
          TaskRow(task: task) { }
            .allowsHitTesting(false)
        }
      }
    }
  }

  @ViewBuilder
  private var subjectsSection: some View {
    if !vm.subjects.isEmpty {
      VStack(alignment: .leading, spacing: Metric.gap) {
        SectionHeader(title: "Your subjects")
        ForEach(vm.subjects.prefix(5)) { subject in
          NavigationLink(value: subject) { SubjectRow(subject: subject) }
            .buttonStyle(.plain)
        }
      }
      .navigationDestination(for: Subject.self) { SubjectDetailView(subject: $0) }
    } else {
      EmptyStateView(
        systemImage: "sparkles",
        title: "Let's set up your space",
        message: "Add your first subject from the Subjects tab to get started."
      )
    }
  }
}
