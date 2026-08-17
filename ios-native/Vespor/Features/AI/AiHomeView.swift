import SwiftUI

/// AI hub — flashcards / quiz / explainer entry points + the daily generation
/// counter. FREE gets 3 AI generations/day across all features; the badge
/// reads /api/ai/usage and every generate screen pre-empts the 403.
struct AiHomeView: View {
  @State private var usage: AiUsage?
  @State private var decks: [FlashcardDeck] = []
  @State private var errorMessage: String?

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: 14) {
          if let usage {
            AiUsageBadge(usage: usage)
          }
          if let errorMessage {
            ErrorBanner(message: errorMessage) {
              Task { await load() }
            }
          }

          NavigationLink {
            FlashcardsView()
          } label: {
            AiToolCard(
              icon: "rectangle.stack",
              title: "Flashcards",
              blurb: "Turn notes into a deck, review with spaced repetition"
            )
          }
          .buttonStyle(.plain)

          NavigationLink {
            QuizView()
          } label: {
            AiToolCard(
              icon: "questionmark.circle",
              title: "Quiz",
              blurb: "Test yourself on any topic — answers revealed at the end"
            )
          }
          .buttonStyle(.plain)

          NavigationLink {
            ExplainView()
          } label: {
            AiToolCard(
              icon: "text.book.closed",
              title: "Explainer",
              blurb: "Any concept, explained at the level you pick"
            )
          }
          .buttonStyle(.plain)

          NavigationLink {
            VoiceLectureView()
          } label: {
            AiToolCard(
              icon: "mic",
              title: "Voice lecture",
              blurb: "Record a class — transcript lands here, one tap to note"
            )
          }
          .buttonStyle(.plain)

          NavigationLink {
            PyqView()
          } label: {
            AiToolCard(
              icon: "doc.text.magnifyingglass",
              title: "Past-year questions",
              blurb: "Upload papers to extract questions, or generate practice sets"
            )
          }
          .buttonStyle(.plain)

          NavigationLink {
            OcrCaptureView()
          } label: {
            AiToolCard(
              icon: "camera.viewfinder",
              title: "Screenshot OCR",
              blurb: "Photo → text, note, or flashcards"
            )
          }
          .buttonStyle(.plain)

          // Recent decks.
          if !decks.isEmpty {
            VesporCard {
              VStack(alignment: .leading, spacing: 8) {
                Text("Your decks")
                  .font(.vesporHeadline)
                  .foregroundStyle(Color.vesporForeground)
                ForEach(decks) { deck in
                  NavigationLink {
                    FlashcardReviewView(deckId: deck.id)
                  } label: {
                    HStack {
                      Text(deck.title)
                        .font(.vesporBody)
                        .foregroundStyle(Color.vesporForeground)
                      Spacer()
                      Text("\(deck.cardCount ?? 0) cards")
                        .font(.vesporLabelMono(10))
                        .foregroundStyle(Color.vesporMutedForeground)
                    }
                  }
                  .buttonStyle(.plain)
                }
              }
            }
          }
        }
        .padding(16)
      }
      .vesporBackground()
      .navigationTitle("AI Study Tools")
      .refreshable { await load() }
    }
    .task { await load() }
  }

  private func load() async {
    do {
      async let usageTask: AiUsage = APIClient.shared.get("api/ai/usage")
      async let decksTask: [FlashcardDeck] = APIClient.shared.get("api/flashcards")
      (usage, decks) = try await (usageTask, decksTask)
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

// MARK: - Usage badge

struct AiUsageBadge: View {
  let usage: AiUsage

  var body: some View {
    HStack(spacing: 8) {
      Image(systemName: "sparkles")
        .foregroundStyle(Color.vesporPrimary)
      if usage.pro {
        Text("Pro — unlimited generations")
          .font(.vesporCaption)
          .foregroundStyle(Color.vesporForeground)
      } else if let limit = usage.limit {
        Text("\(max(0, limit - usage.used)) of \(limit) generations left today")
          .font(.vesporCaption)
          .foregroundStyle(usage.used >= limit ? Color.vesporDestructive : Color.vesporForeground)
      }
      Spacer()
      if !usage.aiReady {
        Text("AI not configured yet")
          .font(.vesporLabelMono(9))
          .foregroundStyle(Color.vesporMutedForeground)
      }
    }
    .padding(12)
    .background(Color.vesporCard)
    .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
    .overlay(
      RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
        .stroke(Color.vesporBorder, lineWidth: 1)
    )
  }
}

// MARK: - Tool card

struct AiToolCard: View {
  let icon: String
  let title: String
  let blurb: String

  var body: some View {
    HStack(spacing: 14) {
      Image(systemName: icon)
        .font(.system(size: 24))
        .foregroundStyle(Color.vesporPrimary)
        .frame(width: 40)
      VStack(alignment: .leading, spacing: 2) {
        Text(title)
          .font(.vesporHeadline)
          .foregroundStyle(Color.vesporForeground)
        Text(blurb)
          .font(.vesporCaption)
          .foregroundStyle(Color.vesporMutedForeground)
      }
      Spacer()
      Image(systemName: "chevron.right")
        .font(.system(size: 13))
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
}

/// Shared source-text input for generate screens — paste or type the material,
/// pick an optional subject, fire the generate call.
struct SourceTextForm: View {
  let title: String
  let buttonLabel: String
  let showCardCount: Bool
  let action: (String, Int, String?) async throws -> Void

  @Environment(\.dismiss) private var dismiss
  @State private var text = ""
  @State private var count = 10
  @State private var subjects: [Subject] = []
  @State private var subjectId: String?
  @State private var busy = false
  @State private var errorMessage: String?

  var body: some View {
    VStack(spacing: 14) {
      TextEditor(text: $text)
        .font(.vesporBody)
        .foregroundStyle(Color.vesporForeground)
        .scrollContentBackground(.hidden)
        .background(Color.vesporCard)
        .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
        .overlay(
          RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
            .stroke(Color.vesporBorder, lineWidth: 1)
        )
        .frame(minHeight: 160)

      if showCardCount {
        Stepper("Cards: \(count)", value: $count, in: 3...30)
          .font(.vesporBody)
      }

      Picker("Subject", selection: Binding(
        get: { subjectId ?? "" },
        set: { subjectId = $0.isEmpty ? nil : $0 }
      )) {
        Text("No subject").tag("")
        ForEach(subjects) { s in Text(s.name).tag(s.id) }
      }
      .pickerStyle(.menu)
      .tint(.vesporPrimary)

      if let errorMessage {
        Text(errorMessage)
          .font(.vesporCaption)
          .foregroundStyle(Color.vesporDestructive)
          .multilineTextAlignment(.center)
      }

      Button {
        Task {
          busy = true
          defer { busy = false }
          do {
            try await action(text, count, subjectId)
            dismiss()
          } catch {
            errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
          }
        }
      } label: {
        HStack {
          if busy { ProgressView().tint(.vesporPrimaryForeground) }
          Text(busy ? "Generating…" : buttonLabel)
            .font(.vesporHeadline)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 10)
        .foregroundStyle(Color.vesporPrimaryForeground)
      }
      .buttonStyle(.borderedProminent)
      .tint(.vesporPrimary)
      .disabled(text.trimmingCharacters(in: .whitespaces).isEmpty || busy)
    }
    .padding(16)
    .navigationTitle(title)
    .navigationBarTitleDisplayMode(.inline)
    .task {
      if let loaded: [Subject] = try? await APIClient.shared.get("api/subjects") {
        subjects = loaded
      }
    }
  }
}
