import SwiftUI

/// One subject: big ring, the numbers behind it, a "what if I skip" stepper,
/// and the session history, where any class can be marked or re-marked.
struct SubjectDetailView: View {
  let model: SubjectsModel
  let subjectId: String

  @Environment(AppModel.self) private var app
  @State private var sessions: CachedResource<SessionRecordList>
  @State private var skips = 1
  @State private var marking: SessionRecord?
  @State private var editing = false
  @State private var related = TodayCardsModel()
  @State private var confirmDelete = false
  @State private var deleteError: String?
  @Environment(\.dismiss) private var dismiss

  init(model: SubjectsModel, subjectId: String) {
    self.model = model
    self.subjectId = subjectId
    _sessions = State(initialValue: CachedResource(path: "api/attendance", query: ["subjectId": subjectId]))
  }

  var body: some View {
    Page {
      Group {
        if let subject = model.subject(subjectId) {
          overview(subject)
          if subject.threshold != nil, subject.total > 0 { whatIf(subject) }
          NavigationLink { SubjectMarksScreen(subjectId: subjectId) } label: {
            NavRow(title: "Marks and grade", systemImage: "graduationcap")
          }
          .buttonStyle(PressScale())
          thisSubject
          history
        } else if model.summary.value != nil {
          EmptyState(title: "Subject not found", message: "It may have been deleted.")
        } else if let error = model.summary.error {
          Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
            Task { await reload() }
          }
        } else {
          LoadingView(label: "Loading subject")
        }
      }
    }
    .navigationTitle(model.subject(subjectId)?.subjectName ?? "Subject")
    .navigationBarTitleDisplayMode(.inline)
    .refreshable { await reload() }
    .toolbar {
      if model.subject(subjectId) != nil {
        ToolbarItem(placement: .primaryAction) {
          Menu {
            Button("Edit subject", systemImage: "pencil") { editing = true }
            Button("Delete subject", systemImage: "trash", role: .destructive) { confirmDelete = true }
              .disabled(!app.isOnline)
          } label: {
            Label("More", systemImage: "ellipsis.circle")
          }
        }
      }
    }
    .sheet(isPresented: $editing) {
      SubjectEditor(subject: model.subject(subjectId)) { await reload() }
    }
    .confirmationDialog("Delete this subject?", isPresented: $confirmDelete, titleVisibility: .visible) {
      Button("Delete subject", role: .destructive) { Task { await delete() } }
    } message: {
      Text("Its classes, attendance and marks are deleted too. This can't be undone.")
    }
    .alert("Couldn't delete", isPresented: Binding(get: { deleteError != nil }, set: { if !$0 { deleteError = nil } })) {
      Button("OK") {}
    } message: {
      Text(deleteError ?? "")
    }
    .task { await reload() }
    .sheet(item: $marking) { record in
      MarkSheet(record: record, subjectName: model.subject(subjectId)?.subjectName ?? "") { choice in
        marking = nil
        Task { await model.mark(record, as: choice, in: sessions, using: app) }
      }
      .presentationDetents([.medium, .large])
    }
  }

  private func delete() async {
    struct Empty: Codable {}
    do {
      let _: Empty = try await app.api.send("DELETE", "api/subjects/\(subjectId)", body: Empty())
      dismiss()
      await model.load(using: app)
      app.remindersChanged()
    } catch {
      app.handle(error)
      deleteError = (error as? APIError)?.userMessage ?? APIError.offline.userMessage
    }
  }

  private func reload() async {
    async let summary: Void = model.load(using: app)
    await sessions.load(api: app.api, cache: app.cache)
    await summary
    await related.load(using: app)
  }

  // MARK: Overview

  private func overview(_ subject: SubjectAttendance) -> some View {
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      VStack(alignment: .leading, spacing: VesporSpace.xs) {
        Text(BunkWhatIf.percentText(subject.percentage))
          .vesporFont(.number).foregroundStyle(VesporColor.ink)
          .contentTransition(.numericText())
        StateLabel(state: subject.state, text: subject.margin)
      }
      AttendanceBar(percentage: subject.percentage, required: subject.threshold, state: subject.state, height: 16)
      Text(facts(subject)).vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
    }
    .accessibilityElement(children: .combine)
  }

  private func facts(_ subject: SubjectAttendance) -> String {
    var text = subject.total == 0
      ? "No classes counted yet."
      : "You attended \(subject.attended) of \(subject.total) \(subject.total == 1 ? "class" : "classes")."
    if let threshold = subject.threshold { text += " Your college needs \(BunkWhatIf.percentText(threshold))." }
    if subject.carriedTotal > 0 {
      text += " That includes \(subject.carriedAttended) of \(subject.carriedTotal) from before Vespor."
    }
    return text
  }

  // MARK: What if

  private func whatIf(_ subject: SubjectAttendance) -> some View {
    let projected = BunkWhatIf.project(subject, skips: skips)
    return VStack(alignment: .leading, spacing: VesporSpace.lg) {
      Stepper(value: $skips, in: 1...30) {
        Text("If I skip \(skips) more").vesporFont(.heading).foregroundStyle(VesporColor.ink)
      }
      AttendanceBar(
        percentage: subject.percentage, required: subject.threshold, state: projected.state,
        projected: projected.percentage
      )
      StateLabel(state: projected.state, text: BunkWhatIf.sentence(skips: skips, projected: projected))
    }
    .padding(VesporSpace.xl)
    .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
    .sensoryFeedback(.selection, trigger: skips)
  }

  // MARK: This subject

  /// When it meets, its next exam, and what is still to hand in.
  @ViewBuilder private var thisSubject: some View {
    let today = DayKey.today()
    let slots = Timetable.byWeekday((related.slots.value ?? []).filter {
      $0.subjectId == subjectId && ($0.effectiveTo.map { DayKey.string(from: $0) >= today } ?? true)
    }).flatMap { entry in entry.slots }
    let exams = Exams.upcoming((related.dates.assessments.value ?? []).filter { $0.subjectId == subjectId }, today: today)
    let tasks = TaskList.sorted((related.tasks.value ?? []).filter { $0.subjectId == subjectId && !$0.completed })
    if !slots.isEmpty || !exams.isEmpty || !tasks.isEmpty {
      VStack(alignment: .leading, spacing: VesporSpace.lg) {
        SectionHeader(title: "Coming up")
        ForEach(exams) { ExamRow(exam: $0, subject: nil) }
        ForEach(tasks) { task in
          Label {
            VStack(alignment: .leading, spacing: 2) {
              Text(task.title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
              if let due = task.dueAt {
                Text("\(task.isOverdue() ? "Was due" : "Due") \(due.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated)))")
                  .vesporFont(.callout).foregroundStyle(task.isOverdue() ? VesporColor.critical : VesporColor.inkMuted)
              }
            }
          } icon: { Image(systemName: "checklist").foregroundStyle(VesporColor.inkMuted) }
        }
        if !slots.isEmpty {
          Label {
            Text(slots.map { "\($0.day.short) \($0.startTime)\($0.room.map { " in \($0)" } ?? "")" }.joined(separator: ", "))
              .vesporFont(.body).foregroundStyle(VesporColor.ink)
          } icon: { Image(systemName: "clock").foregroundStyle(VesporColor.inkMuted) }
        }
      }
    }
  }

  // MARK: History

  @ViewBuilder private var history: some View {
    VStack(alignment: .leading, spacing: VesporSpace.md) {
      SectionHeader(title: "Classes", trailing: "Tap to mark")
      if let list = sessions.value {
        let today = DayKey.today()
        let past = list.records.filter { $0.dayKey <= today }
        if past.isEmpty {
          Text("No classes held yet this term. They show up here as they happen.")
            .vesporFont(.body)
            .foregroundStyle(VesporColor.inkMuted)
        } else {
          TickStrip(records: past.filter { $0.hasStarted() })
          Rows(data: past, spacing: 0) { record in
            if record.hasStarted() {
              Button { marking = record } label: { SessionRow(record: record) }
                .buttonStyle(.plain)
            } else {
              SessionRow(record: record, upcoming: true)
            }
          }
        }
      } else if let error = sessions.error {
        Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
          Task { await sessions.load(api: app.api, cache: app.cache) }
        }
      } else {
        LoadingView(label: "Loading classes")
      }
    }
  }
}

/// The term at a glance: one mark per class, oldest first. Height carries the
/// meaning as well as colour, so an absence is a visible dip.
struct TickStrip: View {
  let records: [SessionRecord]

  var body: some View {
    let shown = records.sorted { ($0.dayKey, $0.startTime ?? "") < ($1.dayKey, $1.startTime ?? "") }.suffix(40)
    HStack(alignment: .bottom, spacing: 3) {
      ForEach(Array(shown)) { record in
        let style = style(record)
        RoundedRectangle(cornerRadius: 2)
          .fill(style.color)
          .frame(maxWidth: 12)
          .frame(height: style.height)
      }
    }
    .frame(height: 32, alignment: .bottom)
    .accessibilityHidden(true) // every class is in the list below
  }

  private func style(_ record: SessionRecord) -> (color: Color, height: CGFloat) {
    if record.sessionStatus == .cancelled { return (VesporColor.line, 6) }
    switch record.status {
    case .absent: return (VesporColor.critical, 12)
    case .present, .late, .excused: return (VesporColor.safe, 32)
    case nil: return (VesporColor.controlBorder, 6)
    }
  }
}

/// One held (or cancelled, or unmarked) class in the history.
struct SessionRow: View {
  let record: SessionRecord
  var upcoming = false

  var body: some View {
    let status = upcoming
      ? (text: "Later today", systemImage: "clock", tone: Chip.Tone.neutral)
      : record.statusLabel
    HStack(spacing: VesporSpace.md) {
      VStack(alignment: .leading, spacing: 2) {
        Text(Self.dayText(record.dayKey))
          .vesporFont(.body, weight: .bold)
          .foregroundStyle(VesporColor.ink)
        if let start = record.startTime, let end = record.endTime {
          Text("\(start) to \(end)").vesporFont(.caption).monospacedDigit().foregroundStyle(VesporColor.inkMuted)
        }
      }
      Spacer(minLength: VesporSpace.sm)
      Chip(text: status.text, systemImage: status.systemImage, tone: status.tone)
    }
    .padding(.vertical, VesporSpace.md)
    .frame(minHeight: 44)
    .contentShape(Rectangle())
    .accessibilityElement(children: .combine)
    .accessibilityHint(upcoming ? "" : "Opens marking options")
  }

  /// "Mon 28 Sep" from a stored calendar day.
  static func dayText(_ day: String) -> String {
    guard let date = DayKey.stored(day) else { return day }
    var style = Date.FormatStyle.dateTime.weekday(.abbreviated).day().month(.abbreviated)
    style.timeZone = TimeZone(identifier: "UTC")!
    return date.formatted(style)
  }
}

/// Mark one class: present, late, absent, excused, cancelled, or clear.
struct MarkSheet: View {
  let record: SessionRecord
  let subjectName: String
  let onChoose: (MarkChoice) -> Void

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: VesporSpace.sm) {
          ForEach(MarkChoice.allCases) { choice in
            ChoiceCard(
              title: choice.title,
              systemImage: icon(choice),
              isSelected: isCurrent(choice)
            ) { onChoose(choice) }
          }
        }
        .padding(VesporSpace.gutter)
      }
      .background(VesporColor.bg)
      .navigationTitle("\(subjectName), \(SessionRow.dayText(record.dayKey))")
      .navigationBarTitleDisplayMode(.inline)
    }
  }

  private func icon(_ choice: MarkChoice) -> String {
    if let mark = choice.mark { return mark.systemImage }
    return choice == .cancelled ? "slash.circle" : "arrow.uturn.backward"
  }

  private func isCurrent(_ choice: MarkChoice) -> Bool {
    switch choice {
    case .cancelled: return record.sessionStatus == .cancelled
    case .clear: return false
    default: return record.sessionStatus != .cancelled && record.status == choice.mark
    }
  }
}
