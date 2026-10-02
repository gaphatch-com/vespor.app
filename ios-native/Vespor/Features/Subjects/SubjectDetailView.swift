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

  init(model: SubjectsModel, subjectId: String) {
    self.model = model
    self.subjectId = subjectId
    _sessions = State(initialValue: CachedResource(path: "api/attendance", query: ["subjectId": subjectId]))
  }

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: VesporSpace.xxl) {
        if let subject = model.subject(subjectId) {
          overview(subject)
          if subject.threshold != nil { whatIf(subject) }
          NavigationLink {
            SubjectMarksScreen(subjectId: subjectId)
          } label: {
            Card {
              HStack {
                Label("Marks and grade", systemImage: "graduationcap")
                  .vesporFont(.body, weight: .bold)
                  .foregroundStyle(VesporColor.ink)
                Spacer()
                Image(systemName: "chevron.right").foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
              }
            }
          }
          .buttonStyle(PressScale())
          history
        } else {
          LoadingView(label: "Loading subject")
        }
      }
      .padding(.horizontal, VesporSpace.gutter)
      .padding(.vertical, VesporSpace.lg)
    }
    .background(VesporColor.bg)
    .navigationTitle(model.subject(subjectId)?.subjectName ?? "Subject")
    .navigationBarTitleDisplayMode(.inline)
    .refreshable { await reload() }
    .task { await reload() }
    .sheet(item: $marking) { record in
      MarkSheet(record: record, subjectName: model.subject(subjectId)?.subjectName ?? "") { choice in
        marking = nil
        Task { await model.mark(record, as: choice, in: sessions, using: app) }
      }
      .presentationDetents([.medium, .large])
    }
  }

  private func reload() async {
    async let summary: Void = model.load(using: app)
    await sessions.load(api: app.api, cache: app.cache)
    await summary
  }

  // MARK: Overview

  private func overview(_ subject: SubjectAttendance) -> some View {
    Card {
      VStack(spacing: VesporSpace.lg) {
        RingStat(
          progress: subject.percentage.map { $0 / 100 },
          value: BunkWhatIf.percentText(subject.percentage),
          caption: "attendance",
          state: subject.state,
          size: 150
        )
        Label(subject.state.label, systemImage: subject.state.systemImage)
          .vesporFont(.body, weight: .bold)
          .foregroundStyle(subject.state.textColor)
        Text(subject.margin)
          .vesporFont(.body)
          .foregroundStyle(VesporColor.ink)
          .multilineTextAlignment(.center)

        HStack(spacing: VesporSpace.md) {
          stat(value: "\(subject.attended)/\(subject.total)", label: "classes attended")
          if let threshold = subject.threshold {
            stat(value: BunkWhatIf.percentText(threshold), label: "required")
          }
          if subject.state == .critical, let must = subject.mustAttend {
            stat(value: "\(must)", label: must == 1 ? "class to recover" : "classes to recover")
          } else if let spare = subject.canBunk, subject.threshold != nil {
            stat(value: "\(spare)", label: spare == 1 ? "class to spare" : "classes to spare")
          }
        }
        if subject.carriedTotal > 0 {
          Text("Includes \(subject.carriedAttended) of \(subject.carriedTotal) classes from before you joined Vespor.")
            .vesporFont(.caption)
            .foregroundStyle(VesporColor.inkMuted)
            .multilineTextAlignment(.center)
        }
      }
      .frame(maxWidth: .infinity)
    }
  }

  private func stat(value: String, label: String) -> some View {
    VStack(spacing: 2) {
      Text(value).vesporFont(.heading).monospacedDigit().foregroundStyle(VesporColor.ink)
      Text(label).vesporFont(.caption).foregroundStyle(VesporColor.inkMuted).multilineTextAlignment(.center)
    }
    .frame(maxWidth: .infinity)
    .accessibilityElement(children: .combine)
  }

  // MARK: What if

  private func whatIf(_ subject: SubjectAttendance) -> some View {
    let projected = BunkWhatIf.project(subject, skips: skips)
    return VStack(alignment: .leading, spacing: VesporSpace.md) {
      SectionHeader(title: "What if I skip?")
      Card {
        VStack(alignment: .leading, spacing: VesporSpace.md) {
          Stepper(value: $skips, in: 1...30) {
            Text("Skip \(skips) more \(skips == 1 ? "class" : "classes")")
              .vesporFont(.body, weight: .bold)
              .foregroundStyle(VesporColor.ink)
          }
          HStack(spacing: VesporSpace.md) {
            Image(systemName: projected.state.systemImage)
              .foregroundStyle(projected.state == .caution ? VesporColor.onButter : projected.state.color)
              .frame(width: 32, height: 32)
              .background(
                projected.state == .caution ? VesporColor.butter : projected.state.color.opacity(0.15),
                in: Circle()
              )
              .accessibilityHidden(true)
            Text(BunkWhatIf.sentence(skips: skips, projected: projected))
              .vesporFont(.callout)
              .foregroundStyle(VesporColor.ink)
          }
          .accessibilityElement(children: .combine)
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
          Card {
            Text("No classes held yet this term. They show up here as they happen.")
              .vesporFont(.callout)
              .foregroundStyle(VesporColor.inkMuted)
          }
        } else {
          Card {
            VStack(spacing: 0) {
              ForEach(past) { record in
                if record.hasStarted() {
                  Button { marking = record } label: { SessionRow(record: record) }
                    .buttonStyle(.plain)
                } else {
                  SessionRow(record: record, upcoming: true)
                }
                if record.id != past.last?.id { Divider().overlay(VesporColor.line) }
              }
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
          Text("\(start)–\(end)").vesporFont(.caption).monospacedDigit().foregroundStyle(VesporColor.inkMuted)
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
