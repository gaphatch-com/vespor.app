import Observation
import SwiftUI

/// Marks and GPA: every subject's assessments, the student's published
/// results, and the CGPA they add up to. Writes go through the outbox and
/// the CGPA is recomputed locally until the server answers.
@MainActor
@Observable
final class MarksModel {
  static let localPrefix = "local-"

  let overview = CachedResource<MarksOverview>(path: "api/marks")
  let scales = CachedResource<[GradeScale]>(path: "api/grade-scales")

  func load(using app: AppModel) async {
    async let s: Void = scales.load(api: app.api, cache: app.cache)
    await overview.load(api: app.api, cache: app.cache)
    await s
    if let error = overview.error { app.handle(error) }
  }

  func subject(_ id: String) -> MarksOverview.SubjectMarks? {
    overview.value?.subjects.first { $0.id == id }
  }

  /// The scale grades are picked from: the one the subject was last graded
  /// on, else any other result's, else the 10-point scale.
  func scale(for subjectId: String) -> GradeScale? {
    let list = scales.value ?? []
    let used = subject(subjectId)?.result?.scaleId
      ?? overview.value?.subjects.compactMap(\.result?.scaleId).first
    return list.first { $0.id == used } ?? list.first { $0.key == GradeScale.defaultKey } ?? list.first
  }

  static func isLocal(_ id: String) -> Bool { id.hasPrefix(localPrefix) }

  private func update(_ subjectId: String, cache: ResponseCache, _ change: (inout MarksOverview.SubjectMarks) -> Void) async {
    guard var all = overview.value, let i = all.subjects.firstIndex(where: { $0.id == subjectId }) else { return }
    change(&all.subjects[i])
    await overview.replace(all.recomputed(), cache: cache)
  }

  func enterMarks(_ assessment: Assessment, marks: Double?, subjectId: String, using app: AppModel) async {
    guard !Self.isLocal(assessment.id) else { return }
    await update(subjectId, cache: app.cache) { s in
      if let i = s.assessments.firstIndex(where: { $0.id == assessment.id }) { s.assessments[i].marksObtained = marks }
    }
    struct Body: Encodable {
      let marksObtained: Double?
      func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(marksObtained, forKey: .marksObtained) // null clears
      }
      enum CodingKeys: String, CodingKey { case marksObtained }
    }
    await app.enqueue(method: "PATCH", path: "api/assessments/\(assessment.id)", body: Body(marksObtained: marks))
    await reloadIfSynced(using: app)
  }

  struct NewAssessment: Encodable {
    let subjectId: String
    let title: String
    let type: String
    let category: String
    let maxMarks: Double
    let marksObtained: Double?
    let when: String?
  }

  func add(_ new: NewAssessment, using app: AppModel) async {
    let local = Assessment(
      id: Self.localPrefix + UUID().uuidString, subjectId: new.subjectId, title: new.title, type: new.type,
      category: new.category, maxMarks: new.maxMarks, marksObtained: new.marksObtained,
      scheduledAt: nil, dueAt: new.when.flatMap(DayKey.stored)
    )
    await update(new.subjectId, cache: app.cache) { $0.assessments.append(local) }
    await app.enqueue(method: "POST", path: "api/assessments", body: new)
    await reloadIfSynced(using: app)
  }

  func setCredits(_ credits: Double?, subjectId: String, using app: AppModel) async {
    await update(subjectId, cache: app.cache) { $0.subject.creditHours = credits }
    struct Body: Encodable {
      let creditHours: Double?
      func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(creditHours, forKey: .creditHours)
      }
      enum CodingKeys: String, CodingKey { case creditHours }
    }
    await app.enqueue(method: "PUT", path: "api/subjects/\(subjectId)", body: Body(creditHours: credits))
  }

  /// Save (or clear, with nil) the published grade. Credits are frozen on the
  /// result when it is first entered, as the server does.
  func setGrade(_ entry: GradeScale.Entry?, scale: GradeScale?, subjectId: String, using app: AppModel) async {
    await update(subjectId, cache: app.cache) { s in
      guard let entry else { s.result = nil; return }
      s.result = MarksOverview.Result(
        id: s.result?.id ?? Self.localPrefix + subjectId, gradeLetter: entry.letter, gradeValue: entry.value,
        creditsSnapshot: s.result?.creditsSnapshot ?? s.subject.creditHours ?? 0,
        countsTowardGpa: s.result?.countsTowardGpa ?? true, scaleId: scale?.id
      )
    }
    struct Body: Encodable {
      let gradeLetter: String?
      let gradeValue: Double?
      let scaleId: String?
      func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(gradeLetter, forKey: .gradeLetter)
        try c.encode(gradeValue, forKey: .gradeValue)
        try c.encodeIfPresent(scaleId, forKey: .scaleId)
      }
      enum CodingKeys: String, CodingKey { case gradeLetter, gradeValue, scaleId }
    }
    await app.enqueue(
      method: "PUT", path: "api/subject-results/\(subjectId)",
      body: Body(gradeLetter: entry?.letter, gradeValue: entry?.value, scaleId: entry == nil ? nil : scale?.id)
    )
    await reloadIfSynced(using: app)
  }

  private func reloadIfSynced(using app: AppModel) async {
    if app.syncStatus.pending == 0 { await overview.load(api: app.api, cache: app.cache) }
  }
}

enum MarksFormat {
  static func percent(_ value: Double?) -> String {
    guard let value else { return "—" }
    return value.rounded() == value ? "\(Int(value))%" : String(format: "%.1f%%", value)
  }

  static func number(_ value: Double) -> String {
    value.rounded() == value ? "\(Int(value))" : String(format: "%.1f", value)
  }

  static func cgpa(_ value: Double?) -> String {
    guard let value else { return "—" }
    return String(format: "%.2f", value)
  }
}

// MARK: - Card on the Subjects list

/// "Marks and GPA" at the top of Subjects: the CGPA, or how to get one.
struct MarksSummaryCard: View {
  let overview: MarksOverview?

  var body: some View {
    Card {
      HStack(spacing: VesporSpace.lg) {
        Image(systemName: "graduationcap.fill")
          .font(.title2)
          .foregroundStyle(VesporColor.accent)
          .frame(width: 48, height: 48)
          .background(VesporColor.raised, in: Circle())
          .accessibilityHidden(true)
        VStack(alignment: .leading, spacing: 2) {
          Text("Marks and GPA").vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
          Text(detail).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted).multilineTextAlignment(.leading)
        }
        Spacer(minLength: 0)
        if let cgpa = overview?.cgpa {
          Text(MarksFormat.cgpa(cgpa)).vesporFont(.title).monospacedDigit().foregroundStyle(VesporColor.ink)
        }
        Image(systemName: "chevron.right").foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
      }
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("Marks and GPA. \(overview?.cgpa.map { "CGPA \(MarksFormat.cgpa($0)). " } ?? "")\(detail)")
    .accessibilityAddTraits(.isButton)
  }

  private var detail: String {
    guard let overview else { return "Your assessments and grades" }
    if overview.cgpa == nil { return "Add results to see your CGPA" }
    return "CGPA over \(MarksFormat.number(overview.gradedCredits)) graded credits"
  }
}

// MARK: - All subjects

struct MarksListView: View {
  @Environment(AppModel.self) private var app
  @State private var model = MarksModel()

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        if model.overview.isStale, model.overview.value != nil {
          Banner(tone: .warning, message: "You're offline. Changes will sync when you're back.")
        }
        if let overview = model.overview.value {
          Card {
            VStack(alignment: .leading, spacing: VesporSpace.xs) {
              Text(MarksFormat.cgpa(overview.cgpa)).vesporFont(.number).foregroundStyle(VesporColor.ink)
              Text(overview.cgpa == nil
                ? "No CGPA yet. Enter a subject's final grade to start it."
                : "CGPA over \(MarksFormat.number(overview.gradedCredits)) graded credits")
                .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
            }
          }
          ForEach(overview.subjects) { s in
            NavigationLink {
              SubjectMarksView(model: model, subjectId: s.id)
            } label: {
              MarksSubjectRow(marks: s)
            }
            .buttonStyle(PressScale())
          }
        } else if let error = model.overview.error {
          Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
            Task { await model.load(using: app) }
          }
        } else {
          LoadingView(label: "Loading marks")
        }
      }
      .padding(.horizontal, VesporSpace.gutter)
      .padding(.vertical, VesporSpace.lg)
    }
    .background(VesporColor.bg)
    .navigationTitle("Marks and GPA")
    .refreshable { await model.load(using: app) }
    .task { await model.load(using: app) }
    .onChange(of: app.syncStatus.pending) { old, new in
      if old > 0, new == 0 { Task { await model.load(using: app) } }
    }
  }
}

private struct MarksSubjectRow: View {
  let marks: MarksOverview.SubjectMarks

  var body: some View {
    Card {
      HStack(spacing: VesporSpace.md) {
        VStack(alignment: .leading, spacing: 2) {
          Text(marks.subject.name).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
            .multilineTextAlignment(.leading)
          Text(summary).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted).multilineTextAlignment(.leading)
        }
        Spacer(minLength: 0)
        if let letter = marks.result?.gradeLetter {
          Chip(text: letter)
        }
        Image(systemName: "chevron.right").foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
      }
    }
    .accessibilityElement(children: .combine)
  }

  private var summary: String {
    let graded = marks.assessments.filter { $0.marksObtained != nil }.count
    var parts = ["Internal \(MarksFormat.percent(marks.internal.percent))", "External \(MarksFormat.percent(marks.external.percent))"]
    if marks.assessments.isEmpty { parts = ["No assessments yet"] } else { parts.append("\(graded) of \(marks.assessments.count) graded") }
    return parts.joined(separator: " · ")
  }
}

// MARK: - One subject

struct SubjectMarksView: View {
  let model: MarksModel
  let subjectId: String

  @Environment(AppModel.self) private var app
  @State private var entering: Assessment?
  @State private var adding = false
  @State private var editingCredits = false

  var body: some View {
    List {
      if let s = model.subject(subjectId) {
        Section {
          LabeledContent("Internal", value: MarksFormat.percent(s.internal.percent))
          LabeledContent("External", value: MarksFormat.percent(s.external.percent))
          LabeledContent("Total", value: s.totalPercent.map(MarksFormat.percent) ?? "Needs both halves graded")
        } header: {
          SectionHeader(title: "Running marks")
        }
        .listRowBackground(VesporColor.surface)

        Section {
          if s.assessments.isEmpty {
            Text("No assessments yet. Add quizzes, assignments and exams as they happen.")
              .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
          ForEach(s.assessments) { a in
            let local = MarksModel.isLocal(a.id)
            Button { if !local { entering = a } } label: {
              HStack {
                VStack(alignment: .leading, spacing: 2) {
                  Text(a.title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
                  Text(local ? "Waiting to sync" : "\(Assessment.typeLabel(a.type)) · \(a.category.capitalized)")
                    .vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
                }
                Spacer()
                Text(a.marksObtained.map { "\(MarksFormat.number($0)) / \(MarksFormat.number(a.maxMarks))" } ?? "Not graded")
                  .vesporFont(.callout, weight: .bold).monospacedDigit()
                  .foregroundStyle(a.marksObtained == nil ? VesporColor.inkMuted : VesporColor.ink)
              }
              .frame(minHeight: 44)
            }
            .accessibilityHint(local ? "" : "Enter marks")
          }
          Button { adding = true } label: { Label("Add assessment", systemImage: "plus") }
            .frame(minHeight: 44)
        } header: {
          SectionHeader(title: "Assessments")
        }
        .listRowBackground(VesporColor.surface)

        Section {
          Button { editingCredits = true } label: {
            LabeledContent("Credits", value: s.subject.creditHours.map(MarksFormat.number) ?? "Not set")
          }
          .foregroundStyle(VesporColor.ink)
          gradePicker(s)
          if let suggestion = model.scale(for: subjectId)?.suggest(forPercent: s.basisPercent), s.result == nil {
            Text("From your marks so far, that's about \(suggestion.letter).")
              .vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
          }
        } header: {
          SectionHeader(title: "Final grade")
        } footer: {
          Text("Your CGPA uses the grade your college publishes, not the arithmetic of your marks.")
            .vesporFont(.caption)
        }
        .listRowBackground(VesporColor.surface)
      } else {
        LoadingView(label: "Loading marks").listRowBackground(Color.clear)
      }
    }
    .listStyle(.insetGrouped)
    .scrollContentBackground(.hidden)
    .background(VesporColor.bg)
    .navigationTitle(model.subject(subjectId)?.subject.name ?? "Marks")
    .navigationBarTitleDisplayMode(.inline)
    .task { if model.overview.value == nil { await model.load(using: app) } }
    .sheet(item: $entering) { a in
      MarksEntrySheet(assessment: a) { marks in
        entering = nil
        Task { await model.enterMarks(a, marks: marks, subjectId: subjectId, using: app) }
      }
      .presentationDetents([.medium])
    }
    .sheet(isPresented: $adding) {
      AssessmentEditor(subjectId: subjectId) { new in
        adding = false
        Task { await model.add(new, using: app) }
      }
    }
    .sheet(isPresented: $editingCredits) {
      CreditsSheet(credits: model.subject(subjectId)?.subject.creditHours) { credits in
        editingCredits = false
        Task { await model.setCredits(credits, subjectId: subjectId, using: app) }
      }
      .presentationDetents([.medium])
    }
  }

  @ViewBuilder private func gradePicker(_ s: MarksOverview.SubjectMarks) -> some View {
    let scale = model.scale(for: subjectId)
    let entries = (scale?.entries ?? []).sorted { $0.sort < $1.sort }
    Picker("Grade", selection: Binding(
      get: { s.result?.gradeLetter ?? "" },
      set: { letter in
        let entry = entries.first { $0.letter == letter }
        Task { await model.setGrade(entry, scale: scale, subjectId: subjectId, using: app) }
      }
    )) {
      Text("Not graded").tag("")
      ForEach(entries, id: \.letter) { Text("\($0.letter) (\(MarksFormat.number($0.value)))").tag($0.letter) }
    }
    .disabled(entries.isEmpty)
  }
}

// MARK: - Sheets

private struct MarksEntrySheet: View {
  let assessment: Assessment
  let onSave: (Double?) -> Void
  @State private var text: String
  @Environment(\.dismiss) private var dismiss

  init(assessment: Assessment, onSave: @escaping (Double?) -> Void) {
    self.assessment = assessment
    self.onSave = onSave
    _text = State(initialValue: assessment.marksObtained.map(MarksFormat.number) ?? "")
  }

  private var value: Double? { Double(text.replacingOccurrences(of: ",", with: ".")) }
  private var valid: Bool { text.isEmpty || (value.map { $0 >= 0 && $0 <= assessment.maxMarks } ?? false) }

  var body: some View {
    NavigationStack {
      Form {
        Group {
          Section {
            HStack {
              TextField("Marks", text: $text).keyboardType(.decimalPad)
              Text("out of \(MarksFormat.number(assessment.maxMarks))").foregroundStyle(VesporColor.inkMuted)
            }
            if !valid {
              Text("Enter a number from 0 to \(MarksFormat.number(assessment.maxMarks)).")
                .vesporFont(.caption).foregroundStyle(VesporColor.critical)
            }
          } footer: {
            Text("Leave it empty to mark it not graded.")
          }
        }
        .listRowBackground(VesporColor.surface)
      }
      .navigationTitle(assessment.title)
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        ToolbarItem(placement: .confirmationAction) {
          Button("Save") { onSave(text.isEmpty ? nil : value) }.disabled(!valid)
        }
      }
    }
  }
}

private struct CreditsSheet: View {
  let onSave: (Double?) -> Void
  @State private var text: String
  @Environment(\.dismiss) private var dismiss

  init(credits: Double?, onSave: @escaping (Double?) -> Void) {
    self.onSave = onSave
    _text = State(initialValue: credits.map(MarksFormat.number) ?? "")
  }

  private var value: Double? { Double(text.replacingOccurrences(of: ",", with: ".")) }
  private var valid: Bool { text.isEmpty || (value.map { $0 >= 0 && $0 <= 30 } ?? false) }

  var body: some View {
    NavigationStack {
      Form {
        Group {
          Section {
            TextField("Credits", text: $text).keyboardType(.decimalPad)
            if !valid {
              Text("Enter a number from 0 to 30.").vesporFont(.caption).foregroundStyle(VesporColor.critical)
            }
          } footer: {
            Text("Changing credits doesn't rewrite a grade already entered; that keeps the credits it had.")
          }
        }
        .listRowBackground(VesporColor.surface)
      }
      .navigationTitle("Credits")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        ToolbarItem(placement: .confirmationAction) {
          Button("Save") { onSave(text.isEmpty ? nil : value) }.disabled(!valid)
        }
      }
    }
  }
}

private struct AssessmentEditor: View {
  let subjectId: String
  let onSave: (MarksModel.NewAssessment) -> Void

  @State private var title = ""
  @State private var type = "QUIZ"
  @State private var category = "INTERNAL"
  @State private var maxText = "10"
  @State private var marksText = ""
  @State private var hasDate = false
  @State private var date = Date.now
  @Environment(\.dismiss) private var dismiss

  private var trimmed: String { title.trimmingCharacters(in: .whitespacesAndNewlines) }
  private var maxMarks: Double? { Double(maxText.replacingOccurrences(of: ",", with: ".")).flatMap { $0 > 0 ? $0 : nil } }
  private var marks: Double? { Double(marksText.replacingOccurrences(of: ",", with: ".")) }
  private var marksValid: Bool {
    marksText.isEmpty || (marks.map { m in m >= 0 && m <= (maxMarks ?? 0) } ?? false)
  }

  var body: some View {
    NavigationStack {
      Form {
        Group {
          Section {
            TextField("Title, for example Quiz 2", text: $title)
            Picker("Type", selection: $type) {
              ForEach(Assessment.types, id: \.self) { Text(Assessment.typeLabel($0)).tag($0) }
            }
            Picker("Counts toward", selection: $category) {
              Text("Internal").tag("INTERNAL")
              Text("External").tag("EXTERNAL")
            }
            .pickerStyle(.segmented)
          }
          Section {
            LabeledContent("Out of") { TextField("10", text: $maxText).keyboardType(.decimalPad).multilineTextAlignment(.trailing) }
            LabeledContent("Marks (optional)") {
              TextField("—", text: $marksText).keyboardType(.decimalPad).multilineTextAlignment(.trailing)
            }
            if !marksValid {
              Text("Marks have to be between 0 and the total.").vesporFont(.caption).foregroundStyle(VesporColor.critical)
            }
          }
          Section {
            Toggle("Date", isOn: $hasDate.animation())
            if hasDate { DatePicker("On", selection: $date, displayedComponents: .date) }
          }
        }
        .listRowBackground(VesporColor.surface)
      }
      .navigationTitle("New assessment")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        ToolbarItem(placement: .confirmationAction) {
          Button("Add") {
            guard let maxMarks else { return }
            onSave(.init(
              subjectId: subjectId, title: trimmed, type: type, category: category, maxMarks: maxMarks,
              marksObtained: marksText.isEmpty ? nil : marks,
              when: hasDate ? DayKey.key(of: date, calendar: .current) : nil
            ))
          }
          .disabled(trimmed.isEmpty || maxMarks == nil || !marksValid)
        }
      }
    }
  }
}

/// One subject's marks reached from its detail screen, with its own model.
struct SubjectMarksScreen: View {
  let subjectId: String
  @State private var model = MarksModel()

  var body: some View {
    SubjectMarksView(model: model, subjectId: subjectId)
  }
}
