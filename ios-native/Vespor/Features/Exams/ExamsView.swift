import Observation
import SwiftUI

/// Exams and days off, shared by the exam list, the month and Today.
@MainActor
@Observable
final class DatesModel {
  static let localPrefix = "local-"

  let assessments = CachedResource<[Assessment]>(path: "api/assessments")
  let holidays = CachedResource<[Holiday]>(path: "api/holidays")
  let subjects = CachedResource<[SubjectRef]>(path: "api/subjects")

  func load(using app: AppModel) async {
    async let a: Void = assessments.load(api: app.api, cache: app.cache)
    async let b: Void = holidays.load(api: app.api, cache: app.cache)
    async let c: Void = subjects.load(api: app.api, cache: app.cache)
    _ = await (a, b, c)
    if let error = assessments.error { app.handle(error) }
  }

  func subjectName(_ id: String?) -> String? { subjects.value?.first { $0.id == id }?.name }
  static func isLocal(_ id: String) -> Bool { id.hasPrefix(localPrefix) }

  struct ExamBody: Encodable {
    var subjectId: String?
    let title: String
    var type: String?
    var category: String?
    var maxMarks: Double?
    let when: String?
    let syllabus: String?

    func encode(to encoder: Encoder) throws {
      var c = encoder.container(keyedBy: CodingKeys.self)
      try c.encodeIfPresent(subjectId, forKey: .subjectId)
      try c.encode(title, forKey: .title)
      try c.encodeIfPresent(type, forKey: .type)
      try c.encodeIfPresent(category, forKey: .category)
      try c.encodeIfPresent(maxMarks, forKey: .maxMarks)
      try c.encode(when, forKey: .when)
      try c.encode(syllabus, forKey: .syllabus)
    }

    enum CodingKeys: String, CodingKey { case subjectId, title, type, category, maxMarks, when, syllabus }
  }

  func save(_ exam: Assessment, isNew: Bool, using app: AppModel) async {
    let when = exam.scheduledAt.map { $0.formatted(.iso8601) }
    var list = assessments.value ?? []
    if isNew {
      var local = exam
      local = Assessment(
        id: Self.localPrefix + UUID().uuidString, subjectId: exam.subjectId, title: exam.title, type: exam.type,
        category: exam.category, maxMarks: exam.maxMarks, marksObtained: nil, scheduledAt: exam.scheduledAt,
        dueAt: nil, syllabus: exam.syllabus
      )
      list.append(local)
      await assessments.replace(list, cache: app.cache)
      await app.enqueue(method: "POST", path: "api/assessments", body: ExamBody(
        subjectId: exam.subjectId, title: exam.title, type: exam.type, category: exam.category,
        maxMarks: exam.maxMarks, when: when, syllabus: exam.syllabus
      ))
      if app.syncStatus.pending == 0 { await assessments.load(api: app.api, cache: app.cache) }
    } else if let i = list.firstIndex(where: { $0.id == exam.id }), !Self.isLocal(exam.id) {
      list[i] = exam
      await assessments.replace(list, cache: app.cache)
      await app.enqueue(
        method: "PATCH", path: "api/assessments/\(exam.id)",
        body: ExamBody(title: exam.title, when: when, syllabus: exam.syllabus)
      )
    }
  }

  private struct Empty: Encodable {}

  func delete(_ exam: Assessment, using app: AppModel) async {
    guard !Self.isLocal(exam.id) else { return }
    await assessments.replace((assessments.value ?? []).filter { $0.id != exam.id }, cache: app.cache)
    await app.enqueue(method: "DELETE", path: "api/assessments/\(exam.id)", body: Empty())
  }

  func addHoliday(_ title: String, from: String, to: String, using app: AppModel) async {
    struct Body: Encodable { let title: String; let date: String; let until: String? }
    let days = (0...max(0, DayKey.days(from: from, to: to))).compactMap { DayKey.stored(DayKey.adding($0, to: from)) }
    let local = days.map { Holiday(id: Self.localPrefix + UUID().uuidString, title: title, date: $0) }
    await holidays.replace((holidays.value ?? []) + local, cache: app.cache)
    await app.enqueue(method: "POST", path: "api/holidays", body: Body(title: title, date: from, until: from == to ? nil : to))
    if app.syncStatus.pending == 0 { await holidays.load(api: app.api, cache: app.cache) }
    app.remindersChanged()
  }

  func remove(_ days: HolidayBreak, using app: AppModel) async {
    let ids = Set(days.days.map(\.id))
    await holidays.replace((holidays.value ?? []).filter { !ids.contains($0.id) }, cache: app.cache)
    for day in days.days where !Self.isLocal(day.id) {
      await app.enqueue(method: "DELETE", path: "api/holidays/\(day.id)", body: Empty())
    }
    app.remindersChanged()
  }
}

/// Upcoming exams with the days left, and past ones waiting for marks.
struct ExamsView: View {
  @Environment(AppModel.self) private var app
  @State private var model = DatesModel()
  @State private var editing: ExamTarget?
  @State private var showPast = false

  var body: some View {
    Page {
      if model.assessments.isStale, model.assessments.value != nil { StaleBanner(error: model.assessments.refreshError) }
      if let all = model.assessments.value {
        let today = DayKey.today()
        let upcoming = Exams.upcoming(all, today: today)
        let past = Exams.past(all, today: today)
        if upcoming.isEmpty {
          EmptyState(
            title: "No exams coming up", message: "Add one and Vespor counts down the days on Today.",
            actionTitle: "Add an exam"
          ) { editing = .new }
        } else {
          Rows(data: upcoming) { exam in
            Button { edit(exam) } label: { ExamRow(exam: exam, subject: model.subjectName(exam.subjectId)) }
              .buttonStyle(PressScale())
          }
        }
        if !past.isEmpty {
          VStack(alignment: .leading, spacing: VesporSpace.xs) {
            Button { withAnimation(VesporMotion.tap) { showPast.toggle() } } label: {
              HStack {
                SectionHeader(title: "Past", trailing: "\(past.count)")
                Image(systemName: "chevron.down").rotationEffect(.degrees(showPast ? 180 : 0)).accessibilityHidden(true)
              }
              .foregroundStyle(VesporColor.ink)
              .frame(minHeight: 44)
            }
            if showPast {
              Rows(data: past) { exam in
                Button { edit(exam) } label: { ExamRow(exam: exam, subject: model.subjectName(exam.subjectId)) }
                  .buttonStyle(PressScale())
              }
            }
          }
        }
      } else if let error = model.assessments.error {
        Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
          Task { await model.load(using: app) }
        }
      } else {
        LoadingView(label: "Loading exams")
      }
    }
    .navigationTitle("Exams")
    .navigationBarTitleDisplayMode(.inline)
    .toolbar {
      ToolbarItem(placement: .primaryAction) {
        Button { editing = .new } label: { Label("Add exam", systemImage: "plus") }
          .disabled(model.subjects.value?.isEmpty ?? true)
      }
    }
    .task { await model.load(using: app) }
    .refreshable { await model.load(using: app) }
    .examEditor($editing, model: model)
  }

  private func edit(_ exam: Assessment) {
    if !DatesModel.isLocal(exam.id) { editing = .edit(exam) }
  }
}

struct ExamRow: View {
  let exam: Assessment
  let subject: String?

  var body: some View {
    let day = exam.dayKey
    let left = day.map { DayKey.days(from: DayKey.today(), to: $0) }
    HStack(alignment: .firstTextBaseline, spacing: VesporSpace.md) {
      VStack(alignment: .leading, spacing: 2) {
        Text(subject ?? exam.title).vesporFont(.heading).foregroundStyle(VesporColor.ink)
        Text(detail).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
        if let note = exam.syllabus, !note.isEmpty {
          Text(note).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted).lineLimit(2)
        }
      }
      .multilineTextAlignment(.leading)
      Spacer(minLength: 0)
      if let day, let left {
        Text(Exams.countdown(to: day, from: DayKey.today()))
          .vesporFont(.heading).monospacedDigit()
          .foregroundStyle(left == 0 ? VesporColor.accent : left < 0 ? VesporColor.inkMuted : VesporColor.ink)
      }
    }
    .frame(minHeight: 44)
    .contentShape(Rectangle())
    .accessibilityElement(children: .combine)
  }

  private var detail: String {
    let when = exam.dayKey.map { [SessionRow.dayText($0), exam.startTime()].compactMap { $0 }.joined(separator: " at ") }
    return [subject == nil ? nil : exam.title, when].compactMap { $0 }.joined(separator: ", ")
  }
}

enum ExamTarget: Identifiable {
  case new
  case edit(Assessment)
  var id: String {
    if case let .edit(exam) = self { return exam.id }
    return "new"
  }
}

extension View {
  func examEditor(_ target: Binding<ExamTarget?>, model: DatesModel) -> some View {
    modifier(ExamEditorSheet(target: target, model: model))
  }
}

private struct ExamEditorSheet: ViewModifier {
  @Binding var target: ExamTarget?
  let model: DatesModel
  @Environment(AppModel.self) private var app

  func body(content: Content) -> some View {
    content.sheet(item: $target) { t in
      switch t {
      case .new:
        ExamEditor(exam: nil, subjects: model.subjects.value ?? [], onDelete: nil) { save($0, isNew: true) }
      case let .edit(exam):
        ExamEditor(exam: exam, subjects: model.subjects.value ?? [], onDelete: {
          target = nil
          Task { await model.delete(exam, using: app) }
        }) { save($0, isNew: false) }
      }
    }
  }

  private func save(_ exam: Assessment, isNew: Bool) {
    target = nil
    Task { await model.save(exam, isNew: isNew, using: app) }
  }
}

struct ExamEditor: View {
  let subjects: [SubjectRef]
  let onDelete: (() -> Void)?
  let onSave: (Assessment) -> Void

  private let original: Assessment?
  @State private var subjectId: String
  @State private var title: String
  @State private var type: String
  @State private var date: Date
  @State private var hasTime: Bool
  @State private var notes: String
  @State private var confirmDelete = false
  @Environment(\.dismiss) private var dismiss

  init(exam: Assessment?, subjects: [SubjectRef], onDelete: (() -> Void)?, onSave: @escaping (Assessment) -> Void) {
    original = exam
    self.subjects = subjects
    self.onDelete = onDelete
    self.onSave = onSave
    _subjectId = State(initialValue: exam?.subjectId ?? subjects.first?.id ?? "")
    _title = State(initialValue: exam?.title ?? "")
    _type = State(initialValue: exam?.type ?? "MIDTERM")
    _notes = State(initialValue: exam?.syllabus ?? "")
    let timed = exam?.scheduledAt.map(Assessment.hasTime) ?? true
    _hasTime = State(initialValue: timed)
    let week = Calendar.current.date(byAdding: .day, value: 7, to: .now) ?? .now
    let fallback = Calendar.current.date(bySettingHour: 10, minute: 0, second: 0, of: week) ?? week
    // A stored day is midnight UTC; show the same calendar day here.
    let start = exam?.scheduledAt.map { timed ? $0 : Self.local(DayKey.string(from: $0)) } ?? fallback
    _date = State(initialValue: start)
  }

  private static func local(_ day: String) -> Date { ClassTime.date(day: day, hm: "10:00", calendar: .current) ?? .now }

  var body: some View {
    NavigationStack {
      Form {
        Group {
          Section {
            if original == nil {
              Picker("Subject", selection: $subjectId) {
                ForEach(subjects) { Text($0.name).tag($0.id) }
              }
              Picker("Kind", selection: $type) {
                ForEach(Assessment.examTypes, id: \.self) { Text(Assessment.typeLabel($0)).tag($0) }
              }
            }
            TextField("Name, for example Mid-sem 2", text: $title)
          }
          Section {
            DatePicker("Date", selection: $date, displayedComponents: .date)
            Toggle("I know the time", isOn: $hasTime.animation())
            if hasTime { DatePicker("Starts", selection: $date, displayedComponents: .hourAndMinute) }
          }
          Section {
            TextField("Room, syllabus, what to bring", text: $notes, axis: .vertical).lineLimit(3...8)
          }
          if onDelete != nil {
            Section {
              Button("Delete exam", role: .destructive) { confirmDelete = true }.foregroundStyle(VesporColor.critical)
            }
          }
        }
        .listRowBackground(VesporColor.surface)
      }
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationTitle(original == nil ? "New exam" : "Edit exam")
      .navigationBarTitleDisplayMode(.inline)
      .confirmationDialog("Delete this exam?", isPresented: $confirmDelete, titleVisibility: .visible) {
        Button("Delete exam", role: .destructive) { onDelete?() }
      } message: {
        Text("Any marks entered for it go too.")
      }
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        ToolbarItem(placement: .confirmationAction) {
          Button(original == nil ? "Add" : "Save") { onSave(result) }.disabled(subjectId.isEmpty)
        }
      }
    }
  }

  private var result: Assessment {
    var exam = original ?? Assessment(
      id: "", subjectId: subjectId, title: "", type: type,
      category: type == "FINAL_EXAM" ? "EXTERNAL" : "INTERNAL", maxMarks: 100, marksObtained: nil
    )
    exam.title = title.trimmed.isEmpty ? Assessment.typeLabel(type) : title.trimmed
    exam.scheduledAt = hasTime ? date : DayKey.stored(DayKey.key(of: date, calendar: .current))
    exam.syllabus = notes.trimmed.nilIfEmpty
    return exam
  }
}

/// Name a day off, or a longer break.
struct HolidayEditor: View {
  let onSave: (String, String, String) -> Void
  @State private var title = ""
  @State private var from: Date
  @State private var to: Date
  @Environment(\.dismiss) private var dismiss

  init(day: String, onSave: @escaping (String, String, String) -> Void) {
    self.onSave = onSave
    let start = ClassTime.date(day: day, hm: "12:00", calendar: .current) ?? .now
    _from = State(initialValue: start)
    _to = State(initialValue: start)
  }

  var body: some View {
    let limit = Calendar.current.date(byAdding: .day, value: 89, to: from) ?? from
    NavigationStack {
      Form {
        Group {
          Section { TextField("Name, for example Diwali break", text: $title) }
          Section {
            DatePicker("First day", selection: $from, displayedComponents: .date)
            DatePicker("Last day", selection: $to, in: from...limit, displayedComponents: .date)
          } footer: {
            Text("Classes on these days don't count towards your attendance.")
          }
        }
        .listRowBackground(VesporColor.surface)
      }
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationTitle("New holiday")
      .navigationBarTitleDisplayMode(.inline)
      .onChange(of: from) { _, new in if to < new { to = new } }
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        ToolbarItem(placement: .confirmationAction) {
          Button("Add") {
            onSave(
              title.trimmed.isEmpty ? "Holiday" : title.trimmed,
              DayKey.key(of: from, calendar: .current), DayKey.key(of: max(from, to), calendar: .current)
            )
          }
          .disabled(title.count > 120)
        }
      }
    }
    .presentationDetents([.medium, .large])
  }
}
