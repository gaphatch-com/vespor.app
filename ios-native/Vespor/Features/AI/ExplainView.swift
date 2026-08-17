import SwiftUI

/// Explainer — any topic, at the level the student picks. One-shot request
/// with the standard 45 s server timeout — show progress and a retry on 502.
struct ExplainView: View {
  @State private var topic = ""
  @State private var level = "beginner"
  @State private var explanation: Explanation?
  @State private var busy = false
  @State private var errorMessage: String?

  // The server only distinguishes "advanced" from everything else (which is
  // beginner) — a three-way picker would be decorative.
  private let levels = ["beginner", "advanced"]

  var body: some View {
    ScrollView {
      VStack(spacing: 14) {
        // Input.
        VStack(spacing: 10) {
          TextField("What do you want to understand?", text: $topic, axis: .vertical)
            .font(.vesporBody)
            .foregroundStyle(Color.vesporForeground)
            .textFieldStyle(.plain)
            .lineLimit(2...4)
            .padding(12)
            .background(Color.vesporCard)
            .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
            .overlay(
              RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
                .stroke(Color.vesporBorder, lineWidth: 1)
            )
          Picker("Level", selection: $level) {
            Text("Beginner").tag("beginner")
            Text("Advanced").tag("advanced")
          }
          .pickerStyle(.segmented)
          Button {
            Task { await explain() }
          } label: {
            HStack {
              if busy { ProgressView().tint(.vesporPrimaryForeground) }
              Text(busy ? "Explaining…" : "Explain it")
                .font(.vesporHeadline)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 10)
            .foregroundStyle(Color.vesporPrimaryForeground)
          }
          .buttonStyle(.borderedProminent)
          .tint(.vesporPrimary)
          .disabled(topic.trimmingCharacters(in: .whitespaces).isEmpty || busy)
        }
        .padding(14)
        .background(Color.vesporCard)
        .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
        .overlay(
          RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
            .stroke(Color.vesporBorder, lineWidth: 1)
        )

        if let errorMessage {
          ErrorBanner(message: errorMessage) {
            self.errorMessage = nil
          }
        }

        if let explanation {
          VesporCard {
            VStack(alignment: .leading, spacing: 12) {
              Text(explanation.title)
                .font(.vesporTitle)
                .foregroundStyle(Color.vesporForeground)
              Text(explanation.summary)
                .font(.vesporBody)
                .foregroundStyle(Color.vesporMutedForeground)
              ForEach(explanation.sections) { section in
                VStack(alignment: .leading, spacing: 4) {
                  Text(section.heading)
                    .font(.vesporHeadline)
                    .foregroundStyle(Color.vesporPrimary)
                  Text(section.body)
                    .font(.vesporBody)
                    .foregroundStyle(Color.vesporForeground)
                }
              }
            }
          }
        }
      }
      .padding(16)
    }
    .vesporBackground()
    .navigationTitle("Explainer")
  }

  private func explain() async {
    busy = true
    defer { busy = false }
    do {
      let response: ExplanationResponse = try await APIClient.shared.post(
        "api/ai/explain",
        body: ExplainRequest(topic: topic, level: level)
      )
      explanation = response.explanation
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}
