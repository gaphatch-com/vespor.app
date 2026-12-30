import SwiftUI

/// A deck the student writes: question, answer, next. The draft is kept until
/// it is saved, so an interruption costs nothing.
struct NewDeckView: View {
  let model: StudyModel
  @Binding var path: [StudyRoute]

  @Environment(AppModel.self) private var app
  @State private var draft = DeckDraft.load()
  @State private var saving = false
  @State private var error: String?
  @FocusState private var focus: Field?

  private enum Field: Hashable { case title, front(UUID), back(UUID) }

  var body: some View {
    ScrollViewReader { proxy in
      Page(spacing: VesporSpace.xl) {
        VesporTextField(label: "Deck name", text: $draft.title, placeholder: "e.g. Trees and graphs", capitalization: .sentences)
          .focused($focus, equals: .title)
        if !model.subjectList.isEmpty {
          HStack {
            Text("Subject").vesporFont(.callout, weight: .bold).foregroundStyle(VesporColor.ink)
            Spacer()
            Picker("Subject", selection: $draft.subjectId) {
              Text("None").tag(String?.none)
              ForEach(model.subjectList) { Text($0.name).tag(String?.some($0.id)) }
            }
            .tint(VesporColor.ink)
          }
          .frame(minHeight: 44)
        }
        ForEach($draft.cards) { $card in
          cardEditor($card).id(card.id)
        }
        PillButton(title: "Add another card", systemImage: "plus", style: .secondary, fullWidth: true) {
          let card = DeckDraft.Card()
          draft.cards.append(card)
          focus = .front(card.id)
          withAnimation { proxy.scrollTo(card.id, anchor: .center) }
        }
        .disabled(draft.cards.count >= DeckDraft.maxCards)
        if let error { Banner(tone: .danger, message: error) }
        if !app.isOnline {
          Text("Saving needs a connection. Your cards are kept here until then.")
            .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
        }
      }
    }
    .navigationTitle("New deck")
    .navigationBarTitleDisplayMode(.inline)
    .toolbar {
      ToolbarItem(placement: .confirmationAction) {
        if saving { ProgressView() } else {
          Button("Save") { Task { await save() } }.disabled(!draft.isValid || !app.isOnline)
        }
      }
    }
    .onChange(of: draft) { _, new in new.store() }
    .onAppear { if draft.title.isEmpty { focus = .title } }
  }

  private func cardEditor(_ card: Binding<DeckDraft.Card>) -> some View {
    VStack(alignment: .leading, spacing: 0) {
      HStack(alignment: .top) {
        TextField("Question", text: card.front, axis: .vertical)
          .vesporFont(.heading)
          .focused($focus, equals: .front(card.wrappedValue.id))
          .padding(.vertical, VesporSpace.md)
        if draft.cards.count > 1 {
          Button { draft.cards.removeAll { $0.id == card.wrappedValue.id } } label: {
            Image(systemName: "xmark").foregroundStyle(VesporColor.inkMuted).frame(width: 44, height: 44)
          }
          .accessibilityLabel("Remove this card")
        }
      }
      Rectangle().fill(VesporColor.line).frame(height: 1)
      TextField("Answer", text: card.back, axis: .vertical)
        .vesporFont(.body)
        .focused($focus, equals: .back(card.wrappedValue.id))
        .padding(.vertical, VesporSpace.md)
    }
    .foregroundStyle(VesporColor.ink)
    .padding(.horizontal, VesporSpace.lg)
    .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous))
  }

  private func save() async {
    saving = true
    error = nil
    defer { saving = false }
    struct Card: Encodable { let front: String; let back: String }
    struct Body: Encodable { let title: String; let subjectId: String?; let cards: [Card] }
    struct Created: Decodable { let deckId: String }
    do {
      let created: Created = try await app.api.send(
        "POST", "api/flashcards",
        body: Body(
          title: draft.title.trimmed, subjectId: draft.subjectId,
          cards: draft.complete.map { Card(front: $0.front.trimmed, back: $0.back.trimmed) }
        ),
        idempotencyKey: draft.key
      )
      DeckDraft.clear()
      await model.decks.load(api: app.api, cache: app.cache)
      if path.last == .newDeck { path[path.count - 1] = .deck(created.deckId) }
    } catch {
      app.handle(error)
      self.error = (error as? APIError)?.userMessage ?? APIError.offline.userMessage
    }
  }
}

struct DeckDraft: Codable, Equatable {
  struct Card: Codable, Equatable, Identifiable {
    var id = UUID()
    var front = ""
    var back = ""
    var isComplete: Bool { !front.trimmed.isEmpty && !back.trimmed.isEmpty }
    var isBlank: Bool { front.trimmed.isEmpty && back.trimmed.isEmpty }
  }

  static let maxCards = 100

  /// Sent with the save, so a retry can't make the deck twice.
  var key = UUID().uuidString
  var title = ""
  var subjectId: String?
  var cards = [Card()]

  var complete: [Card] { cards.filter(\.isComplete) }
  /// Blank cards are ignored; a half-written one has to be finished first.
  var isValid: Bool { !title.trimmed.isEmpty && !complete.isEmpty && cards.allSatisfy { $0.isComplete || $0.isBlank } }

  private static let storeKey = "vespor.deckDraft"

  static func load() -> DeckDraft {
    UserDefaults.standard.data(forKey: storeKey).flatMap { try? JSONDecoder().decode(DeckDraft.self, from: $0) } ?? DeckDraft()
  }

  func store() {
    if let data = try? JSONEncoder().encode(self) { UserDefaults.standard.set(data, forKey: Self.storeKey) }
  }

  static func clear() { UserDefaults.standard.removeObject(forKey: storeKey) }
}
