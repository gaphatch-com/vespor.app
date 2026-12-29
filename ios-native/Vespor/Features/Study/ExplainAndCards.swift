import SwiftUI

// MARK: - Explain

struct ExplainView: View {
  let model: StudyModel
  @Environment(AppModel.self) private var app
  @State private var topic = ""
  @State private var advanced = false
  @State private var loading = false
  @State private var result: Explanation?
  @State private var error: String?
  @FocusState private var focused: Bool

  private var trimmed: String { topic.trimmingCharacters(in: .whitespacesAndNewlines) }

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: VesporSpace.xl) {
        VStack(alignment: .leading, spacing: VesporSpace.sm) {
          Text("What should I explain?").vesporFont(.heading).foregroundStyle(VesporColor.ink)
          TextField("For example, AVL tree rotations", text: $topic, axis: .vertical)
            .vesporFont(.body)
            .lineLimit(1...4)
            .focused($focused)
            .submitLabel(.go)
            .onSubmit { if !trimmed.isEmpty && app.isOnline && model.canGenerate { Task { await run() } } }
            .padding(VesporSpace.md)
            .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous).strokeBorder(VesporColor.controlBorder, lineWidth: 1))
          Picker("Level", selection: $advanced) {
            Text("Simple").tag(false)
            Text("In depth").tag(true)
          }
          .pickerStyle(.segmented)
          PillButton(title: "Explain", systemImage: "sparkles", isLoading: loading, fullWidth: true) { Task { await run() } }
            .disabled(trimmed.isEmpty || !app.isOnline || !model.canGenerate)
          if let reason = model.blockedReason {
            Text(reason).vesporFont(.callout).foregroundStyle(VesporColor.critical)
          }
        }
        if let error { Banner(tone: .danger, message: error) }
        if loading && result == nil { ThinkingCard(text: "Working out a simple way to say it") }
        if let result { ExplanationCard(explanation: result) }
      }
      .padding(VesporSpace.gutter)
    }
    .background(VesporColor.bg)
    .navigationTitle("Explain")
    .navigationBarTitleDisplayMode(.inline)
    .onAppear { if result == nil { focused = true } }
  }

  private func run() async {
    focused = false
    loading = true
    error = nil
    defer { loading = false }
    struct Body: Encodable { let topic: String; let level: String }
    do {
      let response: ExplainResponse = try await app.api.send(
        "POST", "api/ai/explain", body: Body(topic: trimmed, level: advanced ? "advanced" : "beginner")
      )
      withAnimation(VesporMotion.fill) { result = response.explanation }
      await model.refreshAfterGenerating(using: app)
    } catch {
      app.handle(error)
      self.error = AIErrorText.message(error)
    }
  }
}

private struct ExplanationCard: View {
  let explanation: Explanation

  var body: some View {
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      Text(explanation.title).vesporFont(.title).foregroundStyle(VesporColor.ink)
      Text(explanation.summary)
        .vesporFont(.body, weight: .bold)
        .foregroundStyle(VesporColor.ink)
        .padding(VesporSpace.xl)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
      ForEach(explanation.sections, id: \.self) { section in
        VStack(alignment: .leading, spacing: VesporSpace.xs) {
          Text(section.heading).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink).accessibilityAddTraits(.isHeader)
          Text(section.body).vesporFont(.body).foregroundStyle(VesporColor.ink)
        }
      }
      if !explanation.analogy.isEmpty {
        Card {
          Label { Text(explanation.analogy).vesporFont(.body) } icon: { Image(systemName: "lightbulb.fill").foregroundStyle(VesporColor.accent) }
            .foregroundStyle(VesporColor.ink)
        }
      }
      if !explanation.keyTerms.isEmpty {
        VStack(alignment: .leading, spacing: VesporSpace.sm) {
          Text("Key terms").vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
          ForEach(explanation.keyTerms, id: \.self) { term in
            (Text(term.term).bold() + Text(" — \(term.definition)"))
              .vesporFont(.callout)
              .foregroundStyle(VesporColor.ink)
          }
        }
      }
    }
    .transition(.opacity.combined(with: .move(edge: .bottom)))
  }
}

/// A calm "working on it" card while the AI runs.
struct ThinkingCard: View {
  let text: String

  var body: some View {
    HStack(spacing: VesporSpace.md) {
      ProgressView().tint(VesporColor.inkMuted)
      Text(text).vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
      Spacer(minLength: 0)
    }
    .padding(VesporSpace.lg)
    .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
    .accessibilityElement(children: .combine)
  }
}

// MARK: - Make flashcards

struct MakeFlashcardsView: View {
  let model: StudyModel
  @Binding var path: [StudyRoute]
  @Environment(AppModel.self) private var app
  @State private var source = ""
  @State private var title = ""
  @State private var subjectId: String?
  @State private var count = 10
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
          Text("Your notes")
        } footer: {
          if !source.isEmpty && !ready { Text("A little more text makes better cards (at least a short paragraph).") }
        }
        Section {
          TextField("Deck name (optional)", text: $title)
          Picker("Subject", selection: $subjectId) {
            Text("None").tag(String?.none)
            ForEach(model.subjectList) { Text($0.name).tag(String?.some($0.id)) }
          }
          Stepper("\(count) cards", value: $count, in: 5...30, step: 5)
        }
        Section {
          PillButton(title: "Make flashcards", systemImage: "sparkles", isLoading: loading, fullWidth: true) {
            Task { await run() }
          }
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
    .navigationTitle("Flashcards")
    .navigationBarTitleDisplayMode(.inline)
  }

  private func run() async {
    loading = true
    error = nil
    defer { loading = false }
    struct Body: Encodable {
      let sourceText: String
      let deckTitle: String?
      let cardCount: Int
      let subjectId: String?
    }
    struct Created: Decodable { let deckId: String }
    let name = title.trimmingCharacters(in: .whitespacesAndNewlines)
    do {
      let created: Created = try await app.api.send(
        "POST", "api/ai/flashcards/generate",
        body: Body(sourceText: source, deckTitle: name.isEmpty ? nil : name, cardCount: count, subjectId: subjectId)
      )
      await model.refreshAfterGenerating(using: app)
      // Still here: open the deck. Went back meanwhile: it is in their list.
      if path.last == .makeCards { path[path.count - 1] = .deck(created.deckId) }
    } catch {
      app.handle(error)
      self.error = AIErrorText.message(error)
    }
  }
}

// MARK: - Deck

struct DeckView: View {
  let deckId: String
  let model: StudyModel
  @Binding var path: [StudyRoute]
  @Environment(AppModel.self) private var app
  @State private var deck: CachedResource<DeckDetail>
  @State private var reviewing = false
  @State private var confirmDelete = false

  init(deckId: String, model: StudyModel, path: Binding<[StudyRoute]>) {
    self.deckId = deckId
    self.model = model
    _path = path
    _deck = State(initialValue: CachedResource(path: "api/flashcards/\(deckId)"))
  }

  var body: some View {
    List {
      if let d = deck.value {
        Section {
          PillButton(title: d.flashcards.count == 1 ? "Practise 1 card" : "Practise \(d.flashcards.count) cards", systemImage: "play.fill", fullWidth: true) { reviewing = true }
            .disabled(d.flashcards.isEmpty)
            .listRowBackground(Color.clear)
            .listRowInsets(EdgeInsets())
        }
        Section {
          ForEach(d.flashcards) { card in
            VStack(alignment: .leading, spacing: VesporSpace.xs) {
              Text(card.front).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
              Text(card.back).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
            }
            .padding(.vertical, VesporSpace.xs)
            .accessibilityElement(children: .combine)
          }
        }
        .listRowBackground(Color.clear)
        .listRowSeparatorTint(VesporColor.line)
      } else if let error = deck.error {
        Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
          Task { await deck.load(api: app.api, cache: app.cache) }
        }
        .listRowBackground(Color.clear)
      } else {
        LoadingView(label: "Loading deck").listRowBackground(Color.clear)
      }
    }
    .listStyle(.plain)
    .scrollContentBackground(.hidden)
    .background(VesporColor.bg)
    .navigationTitle(deck.value?.title ?? "Deck")
    .navigationBarTitleDisplayMode(.inline)
    .toolbar {
      ToolbarItem(placement: .primaryAction) {
        Menu {
          Button("Delete deck", systemImage: "trash", role: .destructive) { confirmDelete = true }
        } label: { Image(systemName: "ellipsis.circle") }
          .accessibilityLabel("More")
      }
    }
    .confirmationDialog("Delete this deck?", isPresented: $confirmDelete, titleVisibility: .visible) {
      Button("Delete deck", role: .destructive) { Task { await delete() } }
    } message: {
      Text("Its cards and review history go too.")
    }
    .task { await deck.load(api: app.api, cache: app.cache) }
    .fullScreenCover(isPresented: $reviewing) {
      NavigationStack {
        ReviewView(
          source: .cards((deck.value?.flashcards ?? []).map {
            ReviewCard(id: $0.id, front: $0.front, back: $0.back, deckTitle: deck.value?.title)
          }),
          model: model
        )
        .toolbar {
          ToolbarItem(placement: .cancellationAction) { Button("Close") { reviewing = false } }
        }
      }
    }
  }

  private func delete() async {
    struct Empty: Codable {}
    if var decks = model.decks.value {
      decks.removeAll { $0.id == deckId }
      await model.decks.replace(decks, cache: app.cache)
    }
    if path.last == .deck(deckId) { path.removeLast() }
    await app.enqueue(method: "DELETE", path: "api/flashcards/\(deckId)", body: Empty())
  }
}

// MARK: - Review

struct ReviewView: View {
  enum Source {
    case due
    case cards([ReviewCard])
  }

  let source: Source
  let model: StudyModel
  @Environment(AppModel.self) private var app
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var queue: ReviewQueue?
  @State private var flipped = false
  @State private var failure: APIError?

  var body: some View {
    VStack(spacing: VesporSpace.xl) {
      if let queue {
        if let card = queue.current {
          ProgressView(value: queue.progress)
            .tint(VesporColor.accent)
            .accessibilityLabel("\(Int(queue.progress * 100)) percent done")
          Text("\(queue.remaining) left").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          FlipCard(front: card.front, back: card.back, deck: card.deckTitle, flipped: $flipped)
            .id(card.id)
            .transition(reduceMotion ? .opacity : .asymmetric(insertion: .move(edge: .trailing).combined(with: .opacity), removal: .move(edge: .leading).combined(with: .opacity)))
          if flipped {
            HStack(spacing: VesporSpace.sm) {
              ForEach(RecallGrade.allCases, id: \.self) { grade in
                Button { answer(grade, card: card) } label: {
                  Text(grade.label)
                    .vesporFont(.callout, weight: .bold)
                    .frame(maxWidth: .infinity, minHeight: 48)
                    .foregroundStyle(foreground(grade))
                    .background(background(grade), in: Capsule())
                }
                .buttonStyle(PressScale())
              }
            }
            .transition(.opacity)
          } else {
            PillButton(title: "Show answer", fullWidth: true) { withAnimation(reduceMotion ? nil : .spring(response: 0.45, dampingFraction: 0.8)) { flipped = true } }
          }
        } else {
          Spacer()
          EmptyState(
            title: queue.reviewed == 0 ? "Nothing to review" : "All done",
            message: queue.reviewed == 0
              ? "You're up to date. New cards show up here when they're due."
              : "You remembered \(queue.remembered) of \(queue.reviewed) answers. Cards come back when it's time to see them again."
          )
          Spacer()
        }
      } else if let failure {
        Banner(tone: failure == .offline ? .warning : .danger, message: failure.userMessage, actionTitle: "Try again") {
          Task { await start() }
        }
      } else {
        LoadingView(label: "Getting your cards")
      }
    }
    .padding(VesporSpace.gutter)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    .background(VesporColor.bg)
    .navigationTitle("Review")
    .navigationBarTitleDisplayMode(.inline)
    .sensoryFeedback(.selection, trigger: queue?.reviewed ?? 0)
    .task { await start() }
  }

  private func start() async {
    guard queue == nil else { return }
    switch source {
    case let .cards(cards):
      queue = ReviewQueue(cards.shuffled())
    case .due:
      failure = nil
      await model.due.load(api: app.api, cache: app.cache)
      // "Nothing to review" would be wrong when the list never arrived.
      guard let due = model.due.value else {
        failure = model.due.error
        return
      }
      queue = ReviewQueue(due.map {
        ReviewCard(id: $0.id, front: $0.front, back: $0.back, deckTitle: $0.deckTitle)
      })
    }
  }

  private func foreground(_ grade: RecallGrade) -> Color {
    switch grade {
    case .again: return VesporColor.critical
    case .hard: return VesporColor.caution
    case .good: return VesporColor.ink
    case .easy: return VesporColor.safe
    }
  }

  private func background(_ grade: RecallGrade) -> Color {
    switch grade {
    case .again: return VesporColor.criticalTint
    case .hard: return VesporColor.cautionTint
    case .good: return VesporColor.raised
    case .easy: return VesporColor.safeTint
    }
  }

  private func answer(_ grade: RecallGrade, card: ReviewCard) {
    struct Body: Encodable { let grade: Int }
    let value = withAnimation(reduceMotion ? nil : .spring(response: 0.4, dampingFraction: 0.85)) { () -> Int in
      flipped = false
      return queue?.grade(grade) ?? grade.rawValue
    }
    Task {
      // Off the due list at once, so leaving halfway (or offline) keeps count.
      if grade != .again, let due = model.due.value, due.contains(where: { $0.id == card.id }) {
        await model.due.replace(due.filter { $0.id != card.id }, cache: app.cache)
      }
      await app.enqueue(method: "POST", path: "api/flashcards/\(card.id)/review", body: Body(grade: value))
      if queue?.isDone == true { await model.due.load(api: app.api, cache: app.cache) }
    }
  }
}

/// A card that turns over in 3D to show the answer.
struct FlipCard: View {
  let front: String
  let back: String
  let deck: String?
  @Binding var flipped: Bool

  var body: some View {
    ZStack {
      face(label: "Question", text: front, tint: VesporColor.surface, labelColor: VesporColor.inkMuted)
        .opacity(flipped ? 0 : 1)
      face(label: "Answer", text: back, tint: VesporColor.raised, labelColor: VesporColor.ink)
        .rotation3DEffect(.degrees(180), axis: (x: 0, y: 1, z: 0))
        .opacity(flipped ? 1 : 0)
    }
    .rotation3DEffect(.degrees(flipped ? 180 : 0), axis: (x: 0, y: 1, z: 0), perspective: 0.5)
    .frame(maxWidth: .infinity, minHeight: 340)
    .contentShape(Rectangle())
    .onTapGesture { withAnimation(.spring(response: 0.45, dampingFraction: 0.8)) { flipped.toggle() } }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(flipped ? "Answer: \(back)" : "Question: \(front)")
    .accessibilityHint(flipped ? "" : "Double-tap to show the answer")
    .accessibilityAddTraits(.isButton)
  }

  private func face(label: String, text: String, tint: Color, labelColor: Color) -> some View {
    VStack(spacing: VesporSpace.md) {
      Text(label).vesporFont(.callout).foregroundStyle(labelColor)
      Text(text).vesporFont(.title).foregroundStyle(VesporColor.ink).multilineTextAlignment(.center)
      if let deck { Text(deck).vesporFont(.caption).foregroundStyle(VesporColor.inkMuted) }
    }
    .padding(VesporSpace.xl)
    .frame(maxWidth: .infinity, minHeight: 340)
    .background(tint, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
  }
}
