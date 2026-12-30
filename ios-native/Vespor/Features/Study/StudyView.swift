import Observation
import SwiftUI

/// The Study tab's shared state: AI allowance, decks, due cards, papers and
/// the subject list the tools pick from.
@MainActor
@Observable
final class StudyModel {
  let usage = CachedResource<AIUsage>(path: "api/ai/usage")
  let decks = CachedResource<[Deck]>(path: "api/flashcards")
  let due = CachedResource<[DueCard]>(path: "api/flashcards/review")
  let papers = CachedResource<[PyqPaper]>(path: "api/pyq/papers")
  let subjects = CachedResource<[SubjectRef]>(path: "api/subjects")

  func load(using app: AppModel) async {
    async let a: Void = usage.load(api: app.api, cache: app.cache)
    async let b: Void = decks.load(api: app.api, cache: app.cache)
    async let c: Void = due.load(api: app.api, cache: app.cache)
    async let d: Void = papers.load(api: app.api, cache: app.cache)
    async let e: Void = subjects.load(api: app.api, cache: app.cache)
    _ = await (a, b, c, d, e)
    if let error = decks.error { app.handle(error) }
  }

  /// After a generation: the allowance and the list it added to.
  func refreshAfterGenerating(using app: AppModel) async {
    async let a: Void = usage.load(api: app.api, cache: app.cache)
    async let b: Void = decks.load(api: app.api, cache: app.cache)
    async let c: Void = papers.load(api: app.api, cache: app.cache)
    _ = await (a, b, c)
  }

  var subjectList: [SubjectRef] { subjects.value ?? [] }
  var canGenerate: Bool { blockedReason == nil }

  /// AI is switched off on the server for now; its tools appear when it says
  /// they work, never before.
  var aiAvailable: Bool { usage.value?.aiReady == true && usage.refreshError != .notConfigured }

  /// Why nothing can be generated right now, or nil when it can.
  var blockedReason: String? {
    guard let usage = usage.value else { return nil }
    if !usage.aiReady { return AIErrorText.message(APIError.notConfigured) }
    if !usage.pro, usage.remaining == 0 { return AIErrorText.message(APIError.rateLimited(retryAfter: nil)) }
    return nil
  }
}

/// Routes inside the Study tab.
enum StudyRoute: Hashable {
  case notes, exams, newDeck, explain, makeCards, makeQuiz, papers, studyPlan, library
  case deck(String)
  case review
  case quiz(String)
  case paper(String)
}

/// The Study tab opens on the next card to answer; everything else is a way
/// to make or find more.
struct StudyView: View {
  @Environment(AppModel.self) private var app
  @State private var model = StudyModel()
  @State private var plan = PlanModel()
  @State private var path: [StudyRoute] = DebugStart.studyPath
  @State private var showFocus = false

  var body: some View {
    NavigationStack(path: $path) {
      Page {
        WorkspaceHeading(title: "Study")
        if model.decks.isStale, model.decks.value != nil { StaleBanner(error: model.decks.refreshError) }
        review
        decks
        if model.aiAvailable { tools }
        more
      }
      .toolbar(.hidden, for: .navigationBar)
      .refreshable { await load() }
      .task { await load() }
      .onChange(of: app.syncStatus.pending) { old, new in
        if old > 0, new == 0 { Task { await model.due.load(api: app.api, cache: app.cache) } }
      }
      .navigationDestination(for: StudyRoute.self) { route in
        destination(route).toolbar(.visible, for: .navigationBar)
      }
      .sheet(isPresented: $showFocus, onDismiss: { Task { await load() } }) { FocusSheet() }
    }
  }

  private func load() async {
    async let s: Void = plan.sessions.load(api: app.api, cache: app.cache)
    await model.load(using: app)
    await s
  }

  @ViewBuilder private func destination(_ route: StudyRoute) -> some View {
    switch route {
    case .notes: NotesView()
    case .exams: ExamsView()
    case .newDeck: NewDeckView(model: model, path: $path)
    case .explain: ExplainView(model: model)
    case .makeCards: MakeFlashcardsView(model: model, path: $path)
    case .makeQuiz: MakeQuizView(model: model, path: $path)
    case .papers: PastPapersView(model: model, path: $path)
    case .studyPlan: StudyPlanView(model: model)
    case .library: LibraryView()
    case let .deck(id): DeckView(deckId: id, model: model, path: $path)
    case .review: ReviewView(source: .due, model: model)
    case let .quiz(id): QuizView(quizId: id, model: model)
    case let .paper(id): PaperView(paperId: id)
    }
  }

  // MARK: Review

  @ViewBuilder private var review: some View {
    if let due = model.due.value, let first = due.first {
      Button { path.append(.review) } label: {
        VStack(alignment: .leading, spacing: VesporSpace.lg) {
          Text(first.deckTitle ?? "Review").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          Text(first.front)
            .vesporFont(.title)
            .foregroundStyle(VesporColor.ink)
            .multilineTextAlignment(.leading)
            .lineLimit(4)
            .frame(maxWidth: .infinity, minHeight: 72, alignment: .topLeading)
          HStack(spacing: VesporSpace.sm) {
            Image(systemName: "play.fill").imageScale(.small)
            Text("Review \(due.count) \(due.count == 1 ? "card" : "cards")").vesporFont(.body, weight: .bold)
          }
          .foregroundStyle(VesporColor.bg)
          .padding(.horizontal, VesporSpace.xl)
          .frame(minHeight: 48)
          .background(VesporColor.ink, in: Capsule())
        }
        .padding(VesporSpace.xl)
        .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
        .background(alignment: .bottom) { stack(due.count) }
      }
      .buttonStyle(PressScale())
      .padding(.bottom, due.count > 2 ? 16 : due.count > 1 ? 8 : 0)
      .accessibilityElement(children: .ignore)
      .accessibilityLabel("Review \(due.count) \(due.count == 1 ? "card" : "cards"). First: \(first.front)")
      .accessibilityAddTraits(.isButton)
    } else if model.due.value != nil, model.decks.value?.isEmpty == false {
      VStack(alignment: .leading, spacing: VesporSpace.xs) {
        Text("Nothing to review").vesporFont(.title).foregroundStyle(VesporColor.ink)
        Text("Cards come back here just before you'd forget them.").vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
      }
    }
  }

  /// The cards underneath: one edge for two cards, two for more.
  private func stack(_ count: Int) -> some View {
    ZStack(alignment: .bottom) {
      if count > 2 {
        RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous).fill(VesporColor.line)
          .frame(height: 60).padding(.horizontal, 28).offset(y: 16)
      }
      if count > 1 {
        RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous).fill(VesporColor.raised)
          .frame(height: 60).padding(.horizontal, 14).offset(y: 8)
      }
    }
  }

  // MARK: Decks

  private var decks: some View {
    VStack(alignment: .leading, spacing: VesporSpace.xs) {
      HStack {
        SectionHeader(title: "Decks")
        Button { path.append(.newDeck) } label: {
          Label("New deck", systemImage: "plus").vesporFont(.callout, weight: .bold).frame(minHeight: 44)
        }
        .foregroundStyle(VesporColor.ink)
      }
      if let decks = model.decks.value {
        if decks.isEmpty {
          Text("Write a few questions and answers. Vespor brings each one back when it's worth seeing again.")
            .vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
        }
        Rows(data: decks, spacing: VesporSpace.md) { deck in
          Button { path.append(.deck(deck.id)) } label: {
            NavRow(
              title: deck.title, systemImage: "rectangle.stack",
              value: "\(deck.cardCount) \(deck.cardCount == 1 ? "card" : "cards")"
            )
          }
          .buttonStyle(PressScale())
        }
      } else if let error = model.decks.error {
        Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
          Task { await load() }
        }
      } else {
        LoadingView(label: "Loading decks")
      }
    }
  }

  // MARK: Tools

  private struct Tool: Identifiable {
    let route: StudyRoute
    let title: String
    let detail: String
    let icon: String
    var id: String { title }
  }

  private var tools: some View {
    VStack(alignment: .leading, spacing: VesporSpace.xs) {
      SectionHeader(title: "Make with AI")
      if let usage = model.usage.value {
        Text(usage.summary).vesporFont(.callout)
          .foregroundStyle(usage.remaining == 0 ? VesporColor.critical : VesporColor.inkMuted)
      }
      Rows(data: [
        Tool(route: .explain, title: "Explain a topic", detail: "In simple words, or in depth", icon: "lightbulb"),
        Tool(route: .makeCards, title: "Flashcards from notes", detail: "Paste, photograph or scan a page", icon: "rectangle.stack.badge.plus"),
        Tool(route: .makeQuiz, title: "Quiz me", detail: "Questions from your notes", icon: "checklist"),
        Tool(route: .papers, title: "Likely exam questions", detail: "In the style of past papers", icon: "doc.text.magnifyingglass"),
        Tool(route: .studyPlan, title: "Exam study plan", detail: "Day by day, in your Plan tab", icon: "calendar.badge.clock"),
      ], spacing: VesporSpace.md) { tool in
        Button { path.append(tool.route) } label: {
          NavRow(title: tool.title, systemImage: tool.icon, detail: tool.detail)
        }
        .buttonStyle(PressScale())
      }
    }
  }

  private var more: some View {
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      SectionHeader(title: "More")
      Button { path.append(.notes) } label: {
        NavRow(title: "Notes", systemImage: "note.text", detail: "By subject, kept on this phone too")
      }
      .buttonStyle(PressScale())
      Button { path.append(.exams) } label: {
        NavRow(title: "Exams", systemImage: "graduationcap", detail: "Dates, rooms and days left")
      }
      .buttonStyle(PressScale())
      Button { showFocus = true } label: {
        NavRow(title: "Focus timer", systemImage: "timer", detail: focusDetail)
      }
      .buttonStyle(PressScale())
      Button { path.append(.library) } label: {
        NavRow(title: "Community library", systemImage: "books.vertical", detail: "Notes and papers shared by students")
      }
      .buttonStyle(PressScale())
    }
  }

  private var focusDetail: String {
    let week = StudyStats.minutesInWeek(of: .now, in: plan.sessions.value ?? [], calendar: StudyStats.calendar)
    return week == 0 ? "Study without your phone pulling at you" : "\(StudyStats.text(week)) this week"
  }
}

// MARK: - Shared pieces

/// Words for a failed AI call, by cause.
enum AIErrorText {
  static func message(_ error: Error) -> String {
    guard let api = error as? APIError else { return APIError.offline.userMessage }
    switch api {
    // The daily allowance; a burst limit says how long to wait instead.
    case .rateLimited(retryAfter: nil): return "You've used today's AI generations. They come back tomorrow, or go unlimited with Student Pro."
    case .notConfigured: return "AI isn't available right now. Try again later."
    case .proRequired: return "This is part of Student Pro."
    case .offline: return "Making this needs a connection."
    default: return api.userMessage
    }
  }
}

/// Student Pro, before payments are connected: what it adds, honestly.
struct ProSheet: View {
  @Environment(\.dismiss) private var dismiss

  var body: some View {
    NavigationStack {
      VStack(spacing: VesporSpace.xl) {
        Text("Student Pro").vesporFont(.title).foregroundStyle(VesporColor.ink)
        VStack(alignment: .leading, spacing: VesporSpace.md) {
          ForEach(["Unlimited AI flashcards, quizzes and explanations", "Exam study plans in your Plan tab", "Share notes to the community library", "More storage for files"], id: \.self) { line in
            Label(line, systemImage: "checkmark.circle.fill")
              .vesporFont(.body)
              .foregroundStyle(VesporColor.ink)
              .symbolRenderingMode(.multicolor)
          }
        }
        Text("₹99 a month.")
          .vesporFont(.callout)
          .foregroundStyle(VesporColor.inkMuted)
          .multilineTextAlignment(.center)
        PillButton(title: "OK", fullWidth: true) { dismiss() }
      }
      .padding(VesporSpace.gutter)
      .frame(maxHeight: .infinity, alignment: .top)
      .background(VesporColor.bg)
    }
  }
}
