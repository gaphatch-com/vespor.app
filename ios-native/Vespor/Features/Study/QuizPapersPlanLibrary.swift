import SwiftUI

// MARK: - Make a quiz

struct MakeQuizView: View {
  let model: StudyModel
  @Binding var path: [StudyRoute]
  @Environment(AppModel.self) private var app
  @State private var source = ""
  @State private var subjectId: String?
  @State private var count = 5
  @State private var loading = false
  @State private var error: String?

  private var ready: Bool { source.trimmingCharacters(in: .whitespacesAndNewlines).count >= 40 }

  var body: some View {
    Form {
      Group {
        Section {
          SourceTextField(text: $source)
            .listRowInsets(EdgeInsets(top: VesporSpace.md, leading: VesporSpace.md, bottom: VesporSpace.md, trailing: VesporSpace.md))
        } header: {
          Text("Quiz me on")
        } footer: {
          if !source.isEmpty && !ready { Text("A little more text makes a better quiz (at least a short paragraph).") }
        }
        Section {
          Picker("Subject", selection: $subjectId) {
            Text("None").tag(String?.none)
            ForEach(model.subjectList) { Text($0.name).tag(String?.some($0.id)) }
          }
          Stepper("\(count) questions", value: $count, in: 3...15)
        }
        Section {
          PillButton(title: "Make quiz", systemImage: "sparkles", isLoading: loading, fullWidth: true) { Task { await run() } }
            .disabled(!ready || !app.isOnline || !model.canGenerate)
            .listRowBackground(Color.clear)
            .listRowInsets(EdgeInsets())
          if let error {
            Text(error).vesporFont(.callout).foregroundStyle(VesporColor.critical).listRowBackground(Color.clear)
          } else if let reason = model.blockedReason {
            Text(reason).vesporFont(.callout).foregroundStyle(VesporColor.critical).listRowBackground(Color.clear)
          } else if let usage = model.usage.value {
            Text(usage.summary).vesporFont(.caption).foregroundStyle(VesporColor.inkMuted).listRowBackground(Color.clear)
          }
        }
      }
      .listRowBackground(VesporColor.surface)
    }
    .scrollContentBackground(.hidden)
    .background(VesporColor.bg)
    .navigationTitle("Quiz")
    .navigationBarTitleDisplayMode(.inline)
  }

  private func run() async {
    loading = true
    error = nil
    defer { loading = false }
    struct Body: Encodable { let sourceText: String; let questionCount: Int; let subjectId: String? }
    struct Created: Decodable { let sessionId: String }
    do {
      let created: Created = try await app.api.send(
        "POST", "api/ai/quiz/generate", body: Body(sourceText: source, questionCount: count, subjectId: subjectId)
      )
      await model.refreshAfterGenerating(using: app)
      if path.last == .makeQuiz { path[path.count - 1] = .quiz(created.sessionId) }
    } catch {
      app.handle(error)
      self.error = AIErrorText.message(error)
    }
  }
}

// MARK: - Take a quiz

struct QuizView: View {
  let quizId: String
  let model: StudyModel
  @Environment(AppModel.self) private var app
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var quiz: QuizSession?
  @State private var index = 0
  @State private var choices: [String: Int] = [:]
  @State private var submitting = false
  @State private var error: String?

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: VesporSpace.xl) {
        if let quiz {
          if quiz.questions.isEmpty {
            EmptyState(title: "No questions", message: "This quiz came back empty. Go back and make another.")
          } else if quiz.completed {
            results(quiz)
          } else {
            question(quiz)
          }
        } else if let error {
          Banner(tone: .danger, message: error, actionTitle: "Try again") { Task { await load() } }
        } else {
          LoadingView(label: "Loading quiz")
        }
      }
      .padding(VesporSpace.gutter)
    }
    .background(VesporColor.bg)
    .navigationTitle("Quiz")
    .navigationBarTitleDisplayMode(.inline)
    .task { if quiz == nil { await load() } }
    .sensoryFeedback(.selection, trigger: choices.count)
  }

  private func load() async {
    error = nil
    do { quiz = try await app.api.get("api/quiz/\(quizId)") } catch {
      app.handle(error)
      self.error = (error as? APIError)?.userMessage ?? APIError.offline.userMessage
    }
  }

  @ViewBuilder private func question(_ quiz: QuizSession) -> some View {
    let q = quiz.questions[index]
    ProgressView(value: Double(index + 1), total: Double(quiz.questions.count)).tint(VesporColor.accent)
    Text("Question \(index + 1) of \(quiz.questions.count)").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
    Text(q.question).vesporFont(.heading).foregroundStyle(VesporColor.ink)
      .id(q.id)
      .transition(reduceMotion ? .opacity : .move(edge: .trailing).combined(with: .opacity))
    VStack(spacing: VesporSpace.sm) {
      ForEach(Array(q.options.enumerated()), id: \.offset) { i, option in
        let picked = choices[q.id] == i
        Button { choices[q.id] = i } label: {
          HStack(spacing: VesporSpace.md) {
            Text(String(UnicodeScalar(65 + i)!))
              .vesporFont(.callout, weight: .heavy)
              .frame(width: 30, height: 30)
              .background(VesporColor.raised, in: Circle())
            Text(option).vesporFont(.body).multilineTextAlignment(.leading)
            Spacer(minLength: 0)
            if picked { Image(systemName: "checkmark.circle.fill").accessibilityHidden(true) }
          }
          .foregroundStyle(VesporColor.ink)
          .padding(VesporSpace.md)
          .frame(minHeight: 52)
          .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
          .overlay(RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous).strokeBorder(picked ? VesporColor.ink : .clear, lineWidth: 2))
        }
        .buttonStyle(PressScale())
        .accessibilityAddTraits(picked ? .isSelected : [])
      }
    }
    HStack(spacing: VesporSpace.md) {
      if index > 0 {
        PillButton(title: "Back", style: .secondary) { withAnimation { index -= 1 } }
      }
      if index < quiz.questions.count - 1 {
        PillButton(title: "Next", fullWidth: true) { withAnimation { index += 1 } }
          .disabled(choices[q.id] == nil)
      } else {
        PillButton(title: "Finish", systemImage: "checkmark", isLoading: submitting, fullWidth: true) { Task { await submit() } }
          .disabled(choices.count < quiz.questions.count || !app.isOnline)
      }
    }
    if let error { Text(error).vesporFont(.callout).foregroundStyle(VesporColor.critical) }
  }

  @ViewBuilder private func results(_ quiz: QuizSession) -> some View {
    let score = quiz.score ?? 0
    let ratio = quiz.total == 0 ? 0 : Double(score) / Double(quiz.total)
    VStack(spacing: VesporSpace.md) {
      Text("\(score) of \(quiz.total)").vesporFont(.display).foregroundStyle(VesporColor.ink)
      Text(ratio >= 0.8 ? "Excellent. You know this." : ratio >= 0.6 ? "Good. A couple to look at again." : "Worth another pass. Read the explanations below.")
        .vesporFont(.body).foregroundStyle(VesporColor.inkMuted).multilineTextAlignment(.center)
    }
    .frame(maxWidth: .infinity)
    ForEach(Array(quiz.questions.enumerated()), id: \.element.id) { i, q in
      Card {
        VStack(alignment: .leading, spacing: VesporSpace.sm) {
          Label(q.isCorrect == true ? "Correct" : "Not quite", systemImage: q.isCorrect == true ? "checkmark.circle.fill" : "xmark.circle.fill")
            .vesporFont(.callout, weight: .bold)
            .foregroundStyle(q.isCorrect == true ? VesporColor.safe : VesporColor.critical)
          Text("\(i + 1). \(q.question)").vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
          if let correct = q.correctIndex, q.options.indices.contains(correct) {
            Text("Answer: \(q.options[correct])").vesporFont(.callout).foregroundStyle(VesporColor.ink)
          }
          if q.isCorrect != true, let picked = q.selectedIndex, q.options.indices.contains(picked) {
            Text("You picked: \(q.options[picked])").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
          if let explanation = q.explanation, !explanation.isEmpty {
            Text(explanation).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
        }
      }
    }
  }

  private func submit() async {
    guard let quiz else { return }
    submitting = true
    error = nil
    defer { submitting = false }
    struct Answer: Encodable { let questionId: String; let selectedIndex: Int }
    struct Body: Encodable { let answers: [Answer] }
    struct Result: Decodable { let score: Int; let total: Int }
    do {
      let _: Result = try await app.api.send(
        "POST", "api/quiz/\(quiz.id)/submit",
        body: Body(answers: quiz.questions.compactMap { q in choices[q.id].map { Answer(questionId: q.id, selectedIndex: $0) } })
      )
      let graded: QuizSession = try await app.api.get("api/quiz/\(quiz.id)")
      withAnimation(VesporMotion.fill) { self.quiz = graded }
    } catch {
      app.handle(error)
      self.error = (error as? APIError)?.userMessage ?? APIError.offline.userMessage
    }
  }
}

// MARK: - Past papers

struct PastPapersView: View {
  let model: StudyModel
  @Binding var path: [StudyRoute]
  @Environment(AppModel.self) private var app
  @State private var subjectId: String?
  @State private var syllabus = ""
  @State private var count = 10
  @State private var loading = false
  @State private var error: String?

  var body: some View {
    Form {
      Group {
        Section {
          Picker("Subject", selection: $subjectId) {
            Text("Choose a subject").tag(String?.none)
            ForEach(model.subjectList) { Text($0.name).tag(String?.some($0.id)) }
          }
          TextField("Syllabus or topics (optional)", text: $syllabus, axis: .vertical).lineLimit(2...6)
          Stepper("\(count) questions", value: $count, in: 5...30, step: 5)
          PillButton(title: "Predict questions", systemImage: "sparkles", isLoading: loading, fullWidth: true) { Task { await run() } }
            .disabled(subjectId == nil || !app.isOnline || !model.canGenerate)
            .listRowBackground(Color.clear)
            .listRowInsets(EdgeInsets(top: VesporSpace.sm, leading: 0, bottom: VesporSpace.sm, trailing: 0))
          if let error = error ?? model.blockedReason { Text(error).vesporFont(.callout).foregroundStyle(VesporColor.critical) }
        } header: {
          Text("Likely exam questions")
        } footer: {
          Text("Written in the style of your subject's past papers, with the topics that come up most.")
        }
        Section("Your papers") {
          if let papers = model.papers.value, !papers.isEmpty {
            ForEach(papers) { paper in
              Button { path.append(.paper(paper.id)) } label: {
                HStack {
                  VStack(alignment: .leading, spacing: 2) {
                    Text(paper.title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
                    Text("\(paper.questionCount) questions · \(paper.createdAt.formatted(.dateTime.day().month(.abbreviated)))")
                      .vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
                  }
                  Spacer()
                  Image(systemName: "chevron.right").foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
                }
              }
            }
          } else if model.papers.value == nil, let error = model.papers.error {
            Text(error.userMessage).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          } else {
            Text("Nothing yet.").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
        }
      }
      .listRowBackground(VesporColor.surface)
    }
    .scrollContentBackground(.hidden)
    .background(VesporColor.bg)
    .navigationTitle("Past papers")
    .navigationBarTitleDisplayMode(.inline)
  }

  private func run() async {
    guard let subjectId else { return }
    loading = true
    error = nil
    defer { loading = false }
    struct Body: Encodable { let subjectId: String; let syllabus: String?; let count: Int }
    struct Created: Decodable { let paperId: String }
    let text = syllabus.trimmingCharacters(in: .whitespacesAndNewlines)
    do {
      let created: Created = try await app.api.send(
        "POST", "api/pyq/generate", body: Body(subjectId: subjectId, syllabus: text.isEmpty ? nil : text, count: count)
      )
      await model.refreshAfterGenerating(using: app)
      if path.last == .papers { path.append(.paper(created.paperId)) }
    } catch {
      app.handle(error)
      self.error = AIErrorText.message(error)
    }
  }
}

struct PaperView: View {
  let paperId: String
  @Environment(AppModel.self) private var app
  @State private var paper: CachedResource<PyqPaperDetail>

  init(paperId: String) {
    self.paperId = paperId
    _paper = State(initialValue: CachedResource(path: "api/pyq/papers/\(paperId)"))
  }

  var body: some View {
    List {
      if let p = paper.value {
        ForEach(Array(p.questions.enumerated()), id: \.element.id) { i, q in
          VStack(alignment: .leading, spacing: VesporSpace.sm) {
            Text("\(i + 1). \(q.question)").vesporFont(.body).foregroundStyle(VesporColor.ink)
            HStack(spacing: VesporSpace.sm) {
              if let topic = q.topic, !topic.isEmpty { Chip(text: topic) }
              if q.predicted { Chip(text: "Predicted", systemImage: "sparkles") }
              if q.frequency > 1 { Chip(text: "Asked \(q.frequency)×") }
            }
          }
          .padding(.vertical, VesporSpace.xs)
          .listRowBackground(VesporColor.surface)
        }
      } else if let error = paper.error {
        Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
          Task { await paper.load(api: app.api, cache: app.cache) }
        }
        .listRowBackground(Color.clear)
      } else {
        LoadingView(label: "Loading paper").listRowBackground(Color.clear)
      }
    }
    .listStyle(.insetGrouped)
    .scrollContentBackground(.hidden)
    .background(VesporColor.bg)
    .navigationTitle(paper.value?.title ?? "Paper")
    .navigationBarTitleDisplayMode(.inline)
    .task { await paper.load(api: app.api, cache: app.cache) }
  }
}

// MARK: - Exam study plan (Pro)

struct StudyPlanView: View {
  let model: StudyModel
  @Environment(AppModel.self) private var app
  @State private var picked: [String: Date] = [:]
  @State private var hours = 3
  @State private var loading = false
  @State private var error: String?
  @State private var done: String?
  @State private var showPro = false

  private var isPro: Bool { model.usage.value?.pro ?? false }
  private static let window = 28

  var body: some View {
    Form {
      Group {
        if !isPro {
          Section {
            Button { showPro = true } label: {
              Label("Exam study plans are part of Student Pro.", systemImage: "sparkles")
                .vesporFont(.callout, weight: .bold)
                .foregroundStyle(VesporColor.ink)
            }
            .listRowBackground(VesporColor.surface)
          }
        }
        Section {
          if model.subjectList.isEmpty {
            Text("Add your subjects in the Subjects tab first.").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
          ForEach(model.subjectList) { subject in
            let on = picked[subject.id] != nil
            Toggle(subject.name, isOn: Binding(
              get: { on },
              set: { picked[subject.id] = $0 ? Calendar.current.date(byAdding: .day, value: 14, to: .now) : nil }
            ))
            if let date = picked[subject.id] {
              DatePicker(
                "Exam", selection: Binding(get: { date }, set: { picked[subject.id] = $0 }),
                in: Date.now...(Calendar.current.date(byAdding: .day, value: Self.window, to: .now) ?? .now),
                displayedComponents: .date
              )
              .padding(.leading, VesporSpace.lg)
            }
          }
        } header: {
          Text("Which exams?")
        } footer: {
          Text("Exams in the next four weeks.")
        }
        Section {
          Stepper("\(hours) hours a day", value: $hours, in: 1...12)
        }
        Section {
          PillButton(title: "Make my plan", systemImage: "calendar.badge.plus", isLoading: loading, fullWidth: true) {
            if isPro { Task { await run() } } else { showPro = true }
          }
          .disabled(picked.isEmpty || !app.isOnline)
          .listRowBackground(Color.clear)
          .listRowInsets(EdgeInsets())
          if let error { Text(error).vesporFont(.callout).foregroundStyle(VesporColor.critical).listRowBackground(Color.clear) }
          if let done {
            Label(done, systemImage: "checkmark.circle.fill")
              .vesporFont(.callout, weight: .bold)
              .foregroundStyle(VesporColor.safe)
              .listRowBackground(Color.clear)
          }
        }
      }
      .listRowBackground(VesporColor.surface)
    }
    .scrollContentBackground(.hidden)
    .background(VesporColor.bg)
    .navigationTitle("Exam study plan")
    .navigationBarTitleDisplayMode(.inline)
    .sheet(isPresented: $showPro) { ProSheet().presentationDetents([.medium, .large]) }
  }

  private func run() async {
    loading = true
    error = nil
    done = nil
    defer { loading = false }
    struct Exam: Encodable { let subjectId: String; let date: String }
    struct Body: Encodable { let subjectIds: [String]; let examDates: [Exam]; let hoursPerDay: Int }
    struct Result: Decodable { let blocks: [ScheduleBlock]; let dropped: Int }
    let exams = picked.map { Exam(subjectId: $0.key, date: DayKey.key(of: $0.value, calendar: .current)) }
    do {
      let result: Result = try await app.api.send(
        "POST", "api/ai/study-plan", body: Body(subjectIds: Array(picked.keys), examDates: exams, hoursPerDay: hours)
      )
      done = "\(result.blocks.count) study blocks added to your Plan." + (result.dropped > 0 ? " \(result.dropped) didn't fit around your classes." : "")
      await model.refreshAfterGenerating(using: app)
    } catch {
      app.handle(error)
      if (error as? APIError) == .proRequired { showPro = true }
      self.error = AIErrorText.message(error)
    }
  }
}

// MARK: - Community library

struct LibraryView: View {
  @Environment(AppModel.self) private var app
  @Environment(\.openURL) private var openURL
  @State private var query = ""
  @State private var stream: String?
  @State private var list: CommunityList?
  @State private var loading = false
  @State private var error: String?
  @State private var opening: String?
  @State private var openError: String?

  private let streams = [("ENGINEERING", "Engineering"), ("MEDICAL", "Medical"), ("OTHER", "Other")]

  var body: some View {
    List {
      Section {
        ScrollView(.horizontal, showsIndicators: false) {
          HStack(spacing: VesporSpace.sm) {
            filter(nil, "All")
            ForEach(streams, id: \.0) { filter($0.0, $0.1) }
          }
        }
        .listRowBackground(Color.clear)
        .listRowInsets(EdgeInsets())
      }
      if let list {
        if list.files.isEmpty {
          EmptyState(title: "Nothing here yet", message: query.isEmpty ? "Shared notes and papers will show up here." : "No files match \u{201C}\(query)\u{201D}.")
            .listRowBackground(Color.clear)
        }
        ForEach(list.files) { file in
          Button { Task { await open(file) } } label: { row(file) }
            .listRowBackground(VesporColor.surface)
        }
      } else if let error {
        Banner(tone: .danger, message: error, actionTitle: "Try again") { Task { await load() } }
          .listRowBackground(Color.clear)
      } else {
        LoadingView(label: "Loading the library").listRowBackground(Color.clear)
      }
    }
    .listStyle(.insetGrouped)
    .scrollContentBackground(.hidden)
    .background(VesporColor.bg)
    .navigationTitle("Library")
    .navigationBarTitleDisplayMode(.inline)
    .searchable(text: $query, prompt: "Search titles")
    .task(id: "\(query)|\(stream ?? "")") {
      try? await Task.sleep(for: .milliseconds(query.isEmpty ? 0 : 300))
      guard !Task.isCancelled else { return }
      await load()
    }
    .refreshable { await load() }
    .alert("Couldn't open the file", isPresented: Binding(get: { openError != nil }, set: { if !$0 { openError = nil } })) {
      Button("OK") {}
    } message: {
      Text(openError ?? "")
    }
  }

  private func filter(_ value: String?, _ label: String) -> some View {
    Button { stream = value } label: {
      Chip(text: label, tone: stream == value ? .selected : .neutral).frame(minHeight: 44)
    }
    .accessibilityAddTraits(stream == value ? .isSelected : [])
  }

  private func row(_ file: CommunityFile) -> some View {
    HStack(spacing: VesporSpace.md) {
      Image(systemName: file.mimeType == "application/pdf" ? "doc.richtext" : file.mimeType.hasPrefix("image/") ? "photo" : "doc")
        .font(.title2).foregroundStyle(VesporColor.inkMuted).frame(width: 40).accessibilityHidden(true)
      VStack(alignment: .leading, spacing: 2) {
        HStack(spacing: VesporSpace.xs) {
          Text(file.title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink).multilineTextAlignment(.leading)
          if file.verified {
            Image(systemName: "checkmark.seal.fill").foregroundStyle(VesporColor.safe).accessibilityLabel("Verified")
          }
        }
        Text([file.kindLabel, file.sizeText, file.university, "\(file.downloads) downloads"].compactMap { $0 }.joined(separator: " · "))
          .vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
        Text("Shared by \(file.mine ? "you" : file.uploader)").vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
      }
      Spacer(minLength: 0)
      if opening == file.id { ProgressView() } else {
        Image(systemName: "arrow.down.circle").foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
      }
    }
    .padding(.vertical, VesporSpace.xs)
    .accessibilityElement(children: .combine)
    .accessibilityHint("Opens the file")
  }

  private func load() async {
    loading = true
    defer { loading = false }
    var params: [String: String] = [:]
    if !query.isEmpty { params["q"] = query }
    if let stream { params["stream"] = stream }
    do {
      list = try await app.api.get("api/community", query: params)
      error = nil
    } catch {
      // A newer search replaced this one; it isn't a failure.
      if (error as? APIError) == .cancelled { return }
      app.handle(error)
      if list == nil { self.error = (error as? APIError)?.userMessage ?? APIError.offline.userMessage }
    }
  }

  private func open(_ file: CommunityFile) async {
    opening = file.id
    defer { opening = nil }
    struct Link: Decodable { let url: URL }
    do {
      let link: Link = try await app.api.get("api/community/\(file.id)/download")
      openURL(link.url)
    } catch {
      openError = (error as? APIError)?.userMessage ?? APIError.offline.userMessage
    }
  }
}
