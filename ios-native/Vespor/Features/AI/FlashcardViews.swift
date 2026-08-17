import SwiftUI

/// Flashcards — generate from source text, review deck by deck. The review is
/// a simple flip-through (the server's SRS tracks difficulty on the web; the
/// iOS v1 review is linear).
struct FlashcardsView: View {
  @State private var decks: [FlashcardDeck] = []
  @State private var showGenerate = false
  @State private var errorMessage: String?

  var body: some View {
    ScrollView {
      VStack(spacing: 12) {
        if let errorMessage {
          ErrorBanner(message: errorMessage) {
            Task { await load() }
          }
        }
        if decks.isEmpty {
          Text("No decks yet. Generate one from your notes.")
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporMutedForeground)
            .padding(.top, 24)
        }
        ForEach(decks) { deck in
          NavigationLink {
            FlashcardReviewView(deckId: deck.id)
          } label: {
            HStack {
              VStack(alignment: .leading, spacing: 2) {
                Text(deck.title)
                  .font(.vesporHeadline)
                  .foregroundStyle(Color.vesporForeground)
                Text(deck.createdAt.formatted(date: .abbreviated, time: .omitted))
                  .font(.vesporLabelMono(10))
                  .foregroundStyle(Color.vesporMutedForeground)
              }
              Spacer()
              Text("\(deck.cardCount ?? 0) cards")
                .font(.vesporLabelMono(10))
                .foregroundStyle(Color.vesporPrimary)
              Image(systemName: "chevron.right")
                .font(.system(size: 12))
                .foregroundStyle(Color.vesporMutedForeground)
            }
            .padding(14)
            .background(Color.vesporCard)
            .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
            .overlay(
              RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
                .stroke(Color.vesporBorder, lineWidth: 1)
            )
          }
          .buttonStyle(.plain)
        }
      }
      .padding(16)
    }
    .vesporBackground()
    .navigationTitle("Flashcards")
    .toolbar {
      ToolbarItem(placement: .topBarTrailing) {
        Button {
          showGenerate = true
        } label: {
          Image(systemName: "plus")
        }
        .tint(.vesporPrimary)
      }
    }
    .sheet(isPresented: $showGenerate) {
      NavigationStack {
        SourceTextForm(title: "Generate flashcards", buttonLabel: "Generate", showCardCount: true) { text, count, subjectId in
          struct DeckIdResponse: Decodable { let deckId: String }
          let _: DeckIdResponse = try await APIClient.shared.post(
            "api/ai/flashcards/generate",
            body: AiGenerate(
              sourceText: text,
              deckTitle: nil,
              cardCount: count,
              subjectId: subjectId
            )
          )
        }
      }
      .onDisappear {
        Task { await load() }
      }
    }
    .task { await load() }
  }

  private func load() async {
    do {
      decks = try await APIClient.shared.get("api/flashcards")
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

// MARK: - Review

struct FlashcardReviewView: View {
  let deckId: String
  @State private var deck: FlashcardDeckDetail?
  @State private var index = 0
  @State private var flipped = false
  @State private var errorMessage: String?

  var body: some View {
    VStack {
      if let deck, !deck.flashcards.isEmpty {
        let card = deck.flashcards[index]
        VStack(spacing: 16) {
          HStack {
            Text("\(index + 1) of \(deck.flashcards.count)")
              .font(.vesporLabelMono())
              .foregroundStyle(Color.vesporMutedForeground)
            Spacer()
            Button("Restart") { index = 0; flipped = false }
              .font(.vesporCaption)
              .foregroundStyle(Color.vesporPrimary)
          }

          Button {
            withAnimation(.spring(duration: 0.35)) { flipped.toggle() }
          } label: {
            ZStack {
              VesporCard {
                Text(flipped ? card.back : card.front)
                  .font(flipped ? .vesporBody : .vesporTitle)
                  .foregroundStyle(Color.vesporForeground)
                  .multilineTextAlignment(.center)
                  .frame(maxWidth: .infinity, minHeight: 200, alignment: .center)
              }
            }
          }
          .buttonStyle(.plain)

          Text("Tap to flip")
            .font(.vesporLabelMono(9))
            .foregroundStyle(Color.vesporMutedForeground)

          HStack(spacing: 12) {
            if index > 0 {
              Button {
                flipped = false
                index -= 1
              } label: {
                Label("Back", systemImage: "chevron.left")
                  .font(.vesporHeadline)
                  .frame(maxWidth: .infinity)
                  .padding(.vertical, 6)
                  .foregroundStyle(Color.vesporForeground)
              }
              .buttonStyle(.bordered)
              .tint(.vesporSecondary)
            }
            if index < deck.flashcards.count - 1 {
              Button {
                flipped = false
                index += 1
              } label: {
                Label("Next", systemImage: "chevron.right")
                  .font(.vesporHeadline)
                  .frame(maxWidth: .infinity)
                  .padding(.vertical, 6)
                  .foregroundStyle(Color.vesporPrimaryForeground)
              }
              .buttonStyle(.borderedProminent)
              .tint(.vesporPrimary)
            }
          }
        }
        .padding(16)
      } else if let errorMessage {
        ErrorBanner(message: errorMessage) {
          Task { await load() }
        }
        .padding(16)
      } else {
        ProgressView().tint(.vesporPrimary)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .vesporBackground()
    .navigationTitle(deck?.title ?? "Deck")
    .navigationBarTitleDisplayMode(.inline)
    .task { await load() }
  }

  private func load() async {
    do {
      deck = try await APIClient.shared.get("api/flashcards/\(deckId)")
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}
