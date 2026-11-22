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
  var canGenerate: Bool { usage.value.map { $0.pro || ($0.remaining ?? 1) > 0 } ?? true }
}

/// Routes inside the Study tab.
enum StudyRoute: Hashable {
  case explain, makeCards, makeQuiz, papers, studyPlan, library
  case deck(String)
  case review
  case quiz(String)
  case paper(String)
}

struct StudyView: View {
  @Environment(AppModel.self) private var app
  @Environment(\.dynamicTypeSize) private var dynamicTypeSize
  @ScaledMetric(relativeTo: .title2) private var iconBox: CGFloat = 44
  @State private var model = StudyModel()
  @State private var path: [StudyRoute] = []

  var body: some View {
    NavigationStack(path: $path) {
      ScrollView {
        VStack(alignment: .leading, spacing: VesporSpace.xxl) {
          WorkspaceHeading(title: "Study", subtitle: "Review notes, practice and prepare")
          usageSummary
          if !app.isOnline {
            Banner(tone: .warning, message: "You're offline. Your decks and papers are here; making new ones needs a connection.")
          }
          reviewCard
          tools
          decksSection
          papersSection
          libraryCard
        }
        .padding(.horizontal, VesporSpace.gutter)
        .padding(.vertical, VesporSpace.lg)
      }
      .background(VesporColor.bg)
      .toolbar(path.isEmpty ? .hidden : .visible, for: .navigationBar)
      .refreshable { await model.load(using: app) }
      .task { await model.load(using: app) }
      .navigationDestination(for: StudyRoute.self) { route in
        switch route {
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
    }
  }

  // MARK: Sections

  @ViewBuilder private var usageSummary: some View {
    if let usage = model.usage.value {
      Card {
        VStack(alignment: .leading, spacing: VesporSpace.xs) {
          Label(usage.summary, systemImage: usage.pro ? "sparkles" : "bolt")
            .vesporFont(.callout, weight: .bold)
            .foregroundStyle(usage.remaining == 0 ? VesporColor.coral : VesporColor.ink)
          if !usage.aiReady {
            Text("AI generation is currently unavailable.")
              .vesporFont(.caption)
              .foregroundStyle(VesporColor.inkMuted)
          }
        }
      }
    }
  }

  @ViewBuilder private var reviewCard: some View {
    let count = model.due.value?.count ?? 0
    if count > 0 {
      Button { path.append(.review) } label: {
        // Side by side normally; stacked at accessibility sizes so the
        // words get the full width.
        let layout = dynamicTypeSize.isAccessibilitySize
          ? AnyLayout(VStackLayout(alignment: .leading, spacing: VesporSpace.sm))
          : AnyLayout(HStackLayout(spacing: VesporSpace.md))
        layout {
          Image(systemName: "rectangle.on.rectangle.angled")
            .font(.title2)
            .frame(width: iconBox, height: iconBox)
            .background(VesporColor.onButter.opacity(0.1), in: Circle())
            .accessibilityHidden(true)
          VStack(alignment: .leading, spacing: 2) {
            Text("\(count) \(count == 1 ? "card" : "cards") to review")
              .vesporFont(.body, weight: .bold)
            Text("A few minutes now keeps them from slipping.").vesporFont(.callout).opacity(0.8)
          }
          if !dynamicTypeSize.isAccessibilitySize {
            Spacer(minLength: 0)
            Image(systemName: "chevron.right").accessibilityHidden(true)
          }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .foregroundStyle(VesporColor.onButter)
        .padding(VesporSpace.lg)
        .background(VesporColor.butter, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
      }
      .buttonStyle(PressScale())
    }
  }

  private var tools: some View {
    VStack(alignment: .leading, spacing: VesporSpace.md) {
      SectionHeader(title: "Study tools")
      // Two across reads well until text is very large; then one per row so
      // the names don't break mid-word.
      LazyVGrid(
        columns: Array(repeating: GridItem(.flexible(), spacing: VesporSpace.md), count: dynamicTypeSize.isAccessibilitySize ? 1 : 2),
        spacing: VesporSpace.md
      ) {
        ToolTile(title: "Explain", detail: "A concept, simply", systemImage: "lightbulb", tint: VesporColor.butter) { path.append(.explain) }
        ToolTile(title: "Flashcards", detail: "From your notes", systemImage: "rectangle.stack", tint: VesporColor.mint) { path.append(.makeCards) }
        ToolTile(title: "Quiz", detail: "Test yourself", systemImage: "checklist", tint: VesporColor.sky) { path.append(.makeQuiz) }
        ToolTile(title: "Past papers", detail: "Likely questions", systemImage: "doc.text.magnifyingglass", tint: VesporColor.coralTint) { path.append(.papers) }
      }
      Button { path.append(.studyPlan) } label: {
        HStack(spacing: VesporSpace.md) {
          Image(systemName: "calendar.badge.clock").font(.title3).foregroundStyle(VesporColor.mintDeep).accessibilityHidden(true)
          VStack(alignment: .leading, spacing: 2) {
            HStack(spacing: VesporSpace.sm) {
              Text("Exam study plan").vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
              Chip(text: "Pro", tone: .butter)
            }
            Text("A day-by-day plan for exam week, in your Plan tab.").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
          Spacer(minLength: 0)
          Image(systemName: "chevron.right").foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
        }
        .padding(VesporSpace.lg)
        .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous).strokeBorder(VesporColor.line, lineWidth: 1))
      }
      .buttonStyle(PressScale())
    }
  }

  @ViewBuilder private var decksSection: some View {
    VStack(alignment: .leading, spacing: VesporSpace.md) {
      SectionHeader(title: "Your decks", trailing: model.decks.value.map { "\($0.count)" })
      if let decks = model.decks.value {
        if decks.isEmpty {
          Text("Make your first deck from a page of notes.").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
        }
        ForEach(decks) { deck in
          Button { path.append(.deck(deck.id)) } label: {
            Card {
              HStack {
                VStack(alignment: .leading, spacing: 2) {
                  Text(deck.title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink).multilineTextAlignment(.leading)
                  Text("\(deck.cardCount) cards · \(deck.createdAt.formatted(.dateTime.day().month(.abbreviated)))")
                    .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
                }
                Spacer()
                Image(systemName: "chevron.right").foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
              }
            }
          }
          .buttonStyle(PressScale())
        }
      } else if let error = model.decks.error {
        Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
          Task { await model.load(using: app) }
        }
      } else {
        LoadingView(label: "Loading decks")
      }
    }
  }

  @ViewBuilder private var papersSection: some View {
    if let papers = model.papers.value, !papers.isEmpty {
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        SectionHeader(title: "Your papers", trailing: "\(papers.count)")
        ForEach(papers.prefix(3)) { paper in
          Button { path.append(.paper(paper.id)) } label: {
            Card {
              HStack {
                VStack(alignment: .leading, spacing: 2) {
                  Text(paper.title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink).multilineTextAlignment(.leading)
                  Text("\(paper.questionCount) questions").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
                }
                Spacer()
                Image(systemName: "chevron.right").foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
              }
            }
          }
          .buttonStyle(PressScale())
        }
      }
    }
  }

  private var libraryCard: some View {
    Button { path.append(.library) } label: {
      HStack(spacing: VesporSpace.md) {
        Image(systemName: "books.vertical.fill").font(.title2).foregroundStyle(VesporColor.onMint)
          .frame(width: iconBox, height: iconBox).background(VesporColor.mint, in: Circle()).accessibilityHidden(true)
        VStack(alignment: .leading, spacing: 2) {
          Text("Community library").vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
          Text("Notes and papers shared by students.").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
        }
        Spacer(minLength: 0)
        Image(systemName: "chevron.right").foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
      }
      .padding(VesporSpace.lg)
      .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
      .overlay(RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous).strokeBorder(VesporColor.line, lineWidth: 1))
    }
    .buttonStyle(PressScale())
  }
}

private struct ToolTile: View {
  let title: String
  let detail: String
  let systemImage: String
  let tint: Color
  let action: () -> Void
  @ScaledMetric(relativeTo: .title3) private var box: CGFloat = 40

  var body: some View {
    Button(action: action) {
      VStack(alignment: .leading, spacing: VesporSpace.sm) {
        Image(systemName: systemImage)
          .font(.title3)
          .foregroundStyle(VesporColor.ink)
          .frame(width: box, height: box)
          .background(tint.opacity(0.45), in: RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous))
          .accessibilityHidden(true)
        Text(title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
        Text(detail).vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
      }
      .frame(maxWidth: .infinity, minHeight: 112, alignment: .leading)
      .padding(VesporSpace.lg)
      .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
      .overlay(RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous).strokeBorder(VesporColor.line, lineWidth: 1))
    }
    .buttonStyle(PressScale())
    .accessibilityElement(children: .combine)
  }
}

// MARK: - Shared pieces

/// Words for a failed AI call, by cause.
enum AIErrorText {
  static func message(_ error: Error) -> String {
    guard let api = error as? APIError else { return APIError.offline.userMessage }
    switch api {
    case .rateLimited: return "You've used today's AI generations. They come back tomorrow, or go unlimited with Student Pro."
    case .notConfigured: return "AI isn't switched on for this server yet."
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
        Mascot(pose: .celebrating, size: 96)
        Text("Student Pro").vesporFont(.title).foregroundStyle(VesporColor.ink)
        VStack(alignment: .leading, spacing: VesporSpace.md) {
          ForEach(["Unlimited AI flashcards, quizzes and explanations", "Exam study plans in your Plan tab", "Share notes to the community library", "More storage for files"], id: \.self) { line in
            Label(line, systemImage: "checkmark.circle.fill")
              .vesporFont(.body)
              .foregroundStyle(VesporColor.ink)
              .symbolRenderingMode(.multicolor)
          }
        }
        Text("₹99 a month. Upgrading opens soon; we'll tell you in the app when it does.")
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
