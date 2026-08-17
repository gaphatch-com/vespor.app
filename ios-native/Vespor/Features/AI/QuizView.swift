import SwiftUI

/// Quiz — generate from source text, answer one question at a time, submit at
/// the end. The server hides correct answers until the session is completed,
/// so a fresh GET after submit returns the marked questions.
struct QuizView: View {
  @State private var showGenerate = false
  @State private var session: QuizSession?
  @State private var answers: [String: Int] = [:]
  @State private var currentIndex = 0
  @State private var errorMessage: String?

  var body: some View {
    VStack {
      if let session {
        if session.completed {
          completedView(session)
        } else if !session.questions.isEmpty {
          let q = session.questions[currentIndex]
          questionView(session, q)
        }
      } else {
        VStack(spacing: 16) {
          if let errorMessage {
            ErrorBanner(message: errorMessage) {
              self.errorMessage = nil
            }
          }
          Text("No active quiz. Generate one from your notes and answer it here.")
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporMutedForeground)
            .multilineTextAlignment(.center)
          Button {
            showGenerate = true
          } label: {
            Text("Generate quiz")
              .font(.vesporHeadline)
              .frame(maxWidth: .infinity)
              .padding(.vertical, 8)
              .foregroundStyle(Color.vesporPrimaryForeground)
          }
          .buttonStyle(.borderedProminent)
          .tint(.vesporPrimary)
        }
        .padding(24)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .vesporBackground()
    .navigationTitle("Quiz")
    .sheet(isPresented: $showGenerate) {
      NavigationStack {
        SourceTextForm(title: "Generate quiz", buttonLabel: "Generate", showCardCount: true) { text, count, subjectId in
          struct SessionIdResponse: Decodable { let sessionId: String }
          let response: SessionIdResponse = try await APIClient.shared.post(
            "api/ai/quiz/generate",
            body: QuizGenerate(
              sourceText: text,
              questionCount: count,
              subjectId: subjectId
            )
          )
          // Load the fresh session after generate.
          let fresh: QuizSession = try await APIClient.shared.get("api/quiz/\(response.sessionId)")
          await MainActor.run {
            session = fresh
            answers = [:]
            currentIndex = 0
          }
        }
      }
    }
  }

  @ViewBuilder
  private func questionView(_ session: QuizSession, _ q: QuizQuestion) -> some View {
    VStack(spacing: 16) {
      // Progress.
      ProgressView(value: Double(currentIndex + 1), total: Double(session.questions.count))
        .tint(.vesporPrimary)

      Text(q.question)
        .font(.vesporTitle)
        .foregroundStyle(Color.vesporForeground)
        .multilineTextAlignment(.leading)
        .frame(maxWidth: .infinity, alignment: .leading)

      VStack(spacing: 10) {
        ForEach(Array(q.options.enumerated()), id: \.offset) { i, option in
          Button {
            answers[q.id] = i
          } label: {
            HStack(spacing: 10) {
              Image(systemName: answers[q.id] == i ? "largecircle.fill.circle" : "circle")
                .foregroundStyle(answers[q.id] == i ? Color.vesporPrimary : Color.vesporBorder)
              Text(option)
                .font(.vesporBody)
                .foregroundStyle(Color.vesporForeground)
                .multilineTextAlignment(.leading)
              Spacer()
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.vesporCard)
            .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
            .overlay(
              RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
                .stroke(
                  answers[q.id] == i ? Color.vesporPrimary : Color.vesporBorder,
                  lineWidth: 1
                )
            )
          }
          .buttonStyle(.plain)
        }
      }

      HStack {
        if currentIndex > 0 {
          Button("Back") { currentIndex -= 1 }
            .buttonStyle(.bordered)
            .tint(.vesporSecondary)
        }
        Spacer()
        if currentIndex < session.questions.count - 1 {
          Button("Next") { currentIndex += 1 }
            .buttonStyle(.borderedProminent)
            .tint(.vesporPrimary)
        } else {
          Button {
            Task { await submit(session) }
          } label: {
            Text("Submit")
              .font(.vesporHeadline)
              .padding(.horizontal, 8)
              .foregroundStyle(Color.vesporPrimaryForeground)
          }
          .buttonStyle(.borderedProminent)
          .tint(.vesporPrimary)
        }
      }
    }
    .padding(20)
  }

  private func completedView(_ completedSession: QuizSession) -> some View {
    ScrollView {
      VStack(spacing: 16) {
        VStack(spacing: 6) {
          Text("\(completedSession.score)/\(completedSession.total)")
            .font(.display(44, .heavy))
            .foregroundStyle(
              completedSession.score == completedSession.total
                ? Color.vesporTertiary
                : completedSession.score * 2 >= completedSession.total ? Color.vesporPrimary : Color.vesporDestructive
            )
          Text("Quiz complete")
            .font(.vesporHeadline)
            .foregroundStyle(Color.vesporForeground)
        }
        .padding(.top, 20)

        ForEach(completedSession.questions) { q in
          VesporCard {
            VStack(alignment: .leading, spacing: 8) {
              Text(q.question)
                .font(.vesporHeadline)
                .foregroundStyle(Color.vesporForeground)
              ForEach(Array(q.options.enumerated()), id: \.offset) { i, option in
                HStack(spacing: 8) {
                  Image(systemName: icon(for: i, in: q))
                    .font(.system(size: 13))
                    .foregroundStyle(color(for: i, in: q))
                  Text(option)
                    .font(.vesporCaption)
                    .foregroundStyle(Color.vesporForeground)
                }
              }
              if let explanation = q.explanation {
                Text(explanation)
                  .font(.vesporCaption)
                  .foregroundStyle(Color.vesporMutedForeground)
              }
            }
          }
        }

        Button("New quiz") {
          self.session = nil
          showGenerate = true
        }
        .font(.vesporHeadline)
        .frame(maxWidth: .infinity)
        .padding(.vertical, 8)
        .foregroundStyle(Color.vesporPrimaryForeground)
        .buttonStyle(.borderedProminent)
        .tint(.vesporPrimary)
      }
      .padding(16)
    }
  }

  private func icon(for i: Int, in q: QuizQuestion) -> String {
    if i == q.correctIndex { return "checkmark.circle.fill" }
    if i == q.selectedIndex { return "xmark.circle.fill" }
    return "circle"
  }

  private func color(for i: Int, in q: QuizQuestion) -> Color {
    if i == q.correctIndex { return .vesporSafe }
    if i == q.selectedIndex { return .vesporCritical }
    return .vesporBorder
  }

  private func submit(_ session: QuizSession) async {
    do {
      let _: QuizSubmitResult = try await APIClient.shared.post(
        "api/quiz/\(session.id)/submit",
        body: QuizSubmit(
          answers: answers.map { QuizAnswer(questionId: $0.key, selectedIndex: $0.value) }
        )
      )
      // Re-fetch — the completed session now carries correctIndex + explanations.
      let fresh: QuizSession = try await APIClient.shared.get("api/quiz/\(session.id)")
      self.session = fresh
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}
