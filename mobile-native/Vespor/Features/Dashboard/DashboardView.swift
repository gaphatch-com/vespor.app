import SwiftUI

struct DashboardView: View {
  @Environment(DataStore.self) private var store

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(alignment: .leading, spacing: 18) {
          greeting
          switch store.dashboardState {
          case .loading:
            ProgressView().tint(.vesporPrimary).frame(maxWidth: .infinity).padding(.top, 40)
          case let .failed(message):
            ErrorStateView(message: message) { Task { await store.prefetchAll() } }
          case .loaded:
            stats
            dueSoonSection
            subjectsSection
          }
        }
        .padding(16)
      }
      .vesporBackground()
      .navigationTitle("Home")
      .navigationBarTitleDisplayMode(.large)
      // Silent background refresh on appear; cached data already renders.
      .task {
        await store.refreshUser()
        await store.refreshSubjects()
        await store.refreshTasks()
      }
      .refreshable { await store.prefetchAll() }
    }
  }

  private var greeting: some View {
    HStack(spacing: 12) {
      VStack(alignment: .leading, spacing: 3) {
        Text("Hi, \(store.user?.displayName ?? "there") 👋")
          .font(.vesporTitle)
          .foregroundStyle(Color.vesporForeground)
        HStack(spacing: 6) {
          if let stream = store.user?.studentProfile?.stream,
             let s = StudentStream(rawValue: stream) {
            Chip(text: s.label, tint: .vesporPrimary)
          }
          Chip(text: store.user?.isPro == true ? "Student Pro" : "Free",
               tint: store.user?.isPro == true ? .vesporSecondary : .vesporMutedForeground)
        }
      }
      Spacer()
    }
  }

  private var stats: some View {
    HStack(spacing: Metric.gap) {
      StatCard(value: "\(store.subjects?.count ?? 0)", label: "Subjects", systemImage: "books.vertical.fill")
      StatCard(value: "\(store.openTasks.count)", label: "Open tasks", systemImage: "checklist", tint: .vesporSecondary)
    }
  }

  @ViewBuilder
  private var dueSoonSection: some View {
    if !store.dueSoon.isEmpty {
      VStack(alignment: .leading, spacing: Metric.gap) {
        SectionHeader(title: "Due soon")
        ForEach(store.dueSoon.map { $0 }) { task in
          TaskRow(task: task) { }
            .allowsHitTesting(false)
        }
      }
    }
  }

  @ViewBuilder
  private var subjectsSection: some View {
    let subjects = store.subjects ?? []
    if !subjects.isEmpty {
      VStack(alignment: .leading, spacing: Metric.gap) {
        SectionHeader(title: "Your subjects")
        ForEach(subjects.prefix(5).map { $0 }) { subject in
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

