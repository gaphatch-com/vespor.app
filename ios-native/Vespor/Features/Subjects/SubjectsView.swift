import SwiftUI

/// Subjects tab: every subject with its attendance ring and margin in words.
struct SubjectsView: View {
  @Environment(AppModel.self) private var app
  @State private var model = SubjectsModel()
  @State private var path: [String] = []
  @State private var marks = MarksModel()

  var body: some View {
    NavigationStack(path: $path) {
      ScrollView {
        VStack(alignment: .leading, spacing: VesporSpace.lg) {
          WorkspaceHeading(title: "Subjects", subtitle: "Attendance, marks and CGPA")
          if model.summary.isStale, model.summary.value != nil {
            Banner(tone: .warning, message: "You're offline. Showing your last update.")
          }
          content
        }
        .padding(.horizontal, VesporSpace.gutter)
        .padding(.vertical, VesporSpace.lg)
      }
      .background(VesporColor.bg)
      .navigationBarTitleDisplayMode(.inline)
      .toolbar { ToolbarItem(placement: .primaryAction) { SearchButton() } }
      .refreshable {
        async let m: Void = marks.load(using: app)
        await model.load(using: app)
        await m
      }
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
          pose: .thinking,
          title: "No subjects yet",
          message: "Subjects you add during setup show up here with their attendance."
        )
        .padding(.top, VesporSpace.xxl)
      } else {
        NavigationLink {
          MarksListView()
        } label: {
          MarksSummaryCard(overview: marks.overview.value)
        }
        .buttonStyle(PressScale())
        SectionHeader(title: "Attendance", trailing: "\(subjects.count) subjects")
        ForEach(subjects.filter { $0.state == .critical }
          + subjects.filter { $0.state == .caution }
          + subjects.filter { $0.state != .critical && $0.state != .caution }) { subject in
          NavigationLink(value: subject.id) {
            SubjectCard(subject: subject)
          }
          .buttonStyle(PressScale())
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

  private func openRequestedSubject() {
    guard let id = app.openSubjectId, model.summary.value != nil else { return }
    app.openSubjectId = nil
    path = [id]
  }
}

/// One subject in the list: ring, name and the margin sentence.
struct SubjectCard: View {
  let subject: SubjectAttendance

  var body: some View {
    Card {
      HStack(spacing: VesporSpace.lg) {
        RingStat(
          progress: subject.percentage.map { $0 / 100 },
          value: BunkWhatIf.percentText(subject.percentage),
          caption: "",
          state: subject.state,
          size: 64
        )
        VStack(alignment: .leading, spacing: VesporSpace.xs) {
          Text(subject.subjectName)
            .vesporFont(.body, weight: .bold)
            .foregroundStyle(VesporColor.ink)
            .multilineTextAlignment(.leading)
          Label(subject.state.label, systemImage: subject.state.systemImage)
            .vesporFont(.caption, weight: .bold)
            .foregroundStyle(subject.state == .caution ? VesporColor.ink : subject.state.textColor)
          Text(subject.margin)
            .vesporFont(.callout)
            .foregroundStyle(VesporColor.inkMuted)
            .multilineTextAlignment(.leading)
        }
        Spacer(minLength: 0)
        Image(systemName: "chevron.right")
          .foregroundStyle(VesporColor.inkMuted)
          .accessibilityHidden(true)
      }
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(
      "\(subject.subjectName). \(BunkWhatIf.percentText(subject.percentage)) attendance. \(subject.state.label). \(subject.margin)"
    )
    .accessibilityAddTraits(.isButton)
  }
}

extension Attendance.State {
  /// For text: mint is too light to read as text, so safe uses mintDeep.
  var textColor: Color {
    switch self {
    case .safe: return VesporColor.mintDeep
    case .caution: return VesporColor.ink
    case .critical: return VesporColor.coral
    case .neutral: return VesporColor.inkMuted
    }
  }
}
