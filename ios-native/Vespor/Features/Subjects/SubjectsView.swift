import SwiftUI

/// Subjects tab: every subject with its attendance ring and margin in words.
struct SubjectsView: View {
  @Environment(AppModel.self) private var app
  @State private var model = SubjectsModel()
  @State private var path: [String] = []
  @State private var marks = MarksModel()
  @State private var adding = false
  @Environment(\.dynamicTypeSize) private var dynamicTypeSize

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
        Task { await model.loadTimetable(using: app) }
        await model.load(using: app)
        openRequestedSubject()
        if let name = DebugStart.value("Subject"), path.isEmpty,
           let match = model.summary.value?.first(where: { $0.subjectName == name }) { path = [match.id] }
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
        TermSummary(subjects: subjects, overview: marks.overview.value)
        let low = subjects.filter { $0.state == .critical }
        let rest = ranked(subjects.filter { $0.state != .critical })
        if !low.isEmpty {
          VStack(alignment: .leading, spacing: VesporSpace.md) {
            SectionHeader(title: "Don't miss these")
            ForEach(low) { subject in
              NavigationLink(value: subject.id) { SubjectAlertCard(subject: subject, nextClass: model.nextClass(subject.id)) }
                .buttonStyle(PressScale())
            }
          }
        }
        if !rest.isEmpty {
          VStack(alignment: .leading, spacing: VesporSpace.md) {
            SectionHeader(title: low.isEmpty ? "Your subjects" : "Other subjects")
            // Two across, until very large text needs the whole width.
            LazyVGrid(
              columns: Array(
                repeating: GridItem(.flexible(), spacing: VesporSpace.md, alignment: .top),
                count: dynamicTypeSize.isAccessibilitySize ? 1 : 2
              ),
              spacing: VesporSpace.md
            ) {
              ForEach(rest) { subject in
                NavigationLink(value: subject.id) {
                  SubjectTile(
                    subject: subject, nextClass: model.nextClass(subject.id),
                    grade: marks.subject(subject.id)?.result?.gradeLetter
                  )
                }
                .buttonStyle(PressScale())
              }
            }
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
    async let t: Void = model.loadTimetable(using: app)
    await model.load(using: app)
    _ = await (m, t)
  }

  /// Fewest classes to spare first: the closer to the limit, the higher up.
  private func ranked(_ subjects: [SubjectAttendance]) -> [SubjectAttendance] {
    subjects.enumerated().sorted {
      ($0.element.state == .neutral ? .max : $0.element.canBunk ?? .max, $0.offset)
        < ($1.element.state == .neutral ? .max : $1.element.canBunk ?? .max, $1.offset)
    }
    .map(\.element)
  }

  private func openRequestedSubject() {
    guard let id = app.openSubjectId, model.summary.value != nil else { return }
    app.openSubjectId = nil
    path = [id]
  }
}

