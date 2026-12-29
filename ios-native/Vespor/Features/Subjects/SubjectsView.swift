import SwiftUI

/// Subjects tab: every subject with its attendance ring and margin in words.
struct SubjectsView: View {
  @Environment(AppModel.self) private var app
  @State private var model = SubjectsModel()
  @State private var path: [String] = []
  @State private var marks = MarksModel()
  @State private var adding = false

  var body: some View {
    NavigationStack(path: $path) {
      Page {
        HStack(alignment: .top, spacing: VesporSpace.sm) {
          WorkspaceHeading(title: "Subjects")
          SearchButton()
            .foregroundStyle(VesporColor.ink)
            .background(VesporColor.raised, in: Circle())
          Button { adding = true } label: {
            Image(systemName: "plus").frame(width: 44, height: 44)
              .foregroundStyle(VesporColor.ink)
              .background(VesporColor.raised, in: Circle())
          }
          .accessibilityLabel("Add subject")
        }
        if model.summary.isStale, model.summary.value != nil { StaleBanner(error: model.summary.refreshError) }
        content
      }
      .toolbar(.hidden, for: .navigationBar)
      .sheet(isPresented: $adding) {
        SubjectEditor(subject: nil) { await reload() }
      }
      .onChange(of: app.syncStatus.pending) { old, new in
        if old > 0, new == 0 { Task { await reload() } }
      }
      .refreshable { await reload() }
      .task {
        Task { await marks.load(using: app) }
        await model.load(using: app)
        openRequestedSubject()
      }
      .onChange(of: app.openSubjectId) { _, _ in openRequestedSubject() }
      .navigationDestination(for: String.self) { id in
        SubjectDetailView(model: model, subjectId: id)
      }
    }
  }

  @ViewBuilder private var content: some View {
    if let subjects = model.summary.value {
      if subjects.isEmpty {
        EmptyState(
          title: "No subjects yet",
          message: "Add the subjects you're taking to track attendance and marks.",
          actionTitle: "Add a subject"
        ) { adding = true }
        .padding(.top, VesporSpace.xxl)
      } else {
        NavigationLink { MarksListView() } label: { MarksSummary(overview: marks.overview.value) }
          .buttonStyle(PressScale())
        VStack(alignment: .leading, spacing: VesporSpace.xs) {
          SectionHeader(title: headline(subjects))
          Rows(data: ranked(subjects)) { subject in
            NavigationLink(value: subject.id) {
              AttendanceLine(
                name: subject.subjectName, percentage: subject.percentage, required: subject.threshold,
                state: subject.state, sentence: subject.margin
              )
            }
            .buttonStyle(PressScale())
          }
        }
      }
    } else if let error = model.summary.error {
      Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
        Task { await model.load(using: app) }
      }
    } else {
      LoadingView(label: "Loading your subjects")
    }
  }

  private func reload() async {
    async let m: Void = marks.load(using: app)
    await model.load(using: app)
    await m
  }

  /// The subjects that need the student come first.
  private func ranked(_ subjects: [SubjectAttendance]) -> [SubjectAttendance] {
    let order: [Attendance.State: Int] = [.critical: 0, .caution: 1, .safe: 2, .neutral: 3]
    return subjects.enumerated()
      .sorted { (order[$0.element.state] ?? 3, $0.offset) < (order[$1.element.state] ?? 3, $1.offset) }
      .map(\.element)
  }

  private func headline(_ subjects: [SubjectAttendance]) -> String {
    let low = subjects.filter { $0.state == .critical }.count
    if low > 0 { return "\(low) of \(subjects.count) below the limit" }
    let close = subjects.filter { $0.state == .caution }.count
    return close > 0 ? "\(close) of \(subjects.count) close to the limit" : "Attendance"
  }

  private func openRequestedSubject() {
    guard let id = app.openSubjectId, model.summary.value != nil else { return }
    app.openSubjectId = nil
    path = [id]
  }
}

