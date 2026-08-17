import SwiftUI

/// The digest briefing — one payload, rendered in-app (email/push share the
/// same data on the web; push is deferred for iOS v1, so this screen is the
/// briefing). Pull-to-refresh re-fetches on demand (max-age 60).
struct DigestView: View {
  @State private var digest: Digest?
  @State private var errorMessage: String?

  var body: some View {
    ScrollView {
      VStack(spacing: 16) {
        if let digest {
          // Headline.
          VStack(spacing: 4) {
            if let name = digest.name {
              Text("Good morning, \(name)")
                .font(.vesporTitle)
                .foregroundStyle(Color.vesporForeground)
            }
            Text(digest.headline)
              .font(.vesporCaption)
              .foregroundStyle(Color.vesporMutedForeground)
              .multilineTextAlignment(.center)
          }
          .padding(.top, 8)

          if digest.isEmpty {
            Text("Nothing on the board today. Enjoy the quiet.")
              .font(.vesporBody)
              .foregroundStyle(Color.vesporMutedForeground)
              .padding(.top, 16)
          }

          if !digest.classes.isEmpty {
            VesporCard {
              VStack(alignment: .leading, spacing: 8) {
                Text("CLASSES TODAY")
                  .font(.vesporLabelMono())
                  .foregroundStyle(Color.vesporMutedForeground)
                ForEach(digest.classes) { c in
                  HStack {
                    Text(c.time)
                      .font(.mono(13))
                      .foregroundStyle(Color.vesporPrimary)
                    Text(c.subject)
                      .font(.vesporBody)
                      .foregroundStyle(Color.vesporForeground)
                    Spacer()
                    if let room = c.room {
                      Text(room)
                        .font(.vesporLabelMono(10))
                        .foregroundStyle(Color.vesporMutedForeground)
                    }
                  }
                }
              }
            }
          }

          if !digest.tasks.isEmpty {
            VesporCard {
              VStack(alignment: .leading, spacing: 8) {
                Text("TASKS")
                  .font(.vesporLabelMono())
                  .foregroundStyle(Color.vesporMutedForeground)
                ForEach(digest.tasks) { t in
                  HStack(spacing: 8) {
                    Text(t.title)
                      .font(.vesporBody)
                      .foregroundStyle(Color.vesporForeground)
                    Spacer()
                    if t.overdue {
                      Text("OVERDUE")
                        .font(.vesporLabelMono(9))
                        .foregroundStyle(Color.vesporDestructive)
                    }
                  }
                }
              }
            }
          }

          if !digest.warnings.isEmpty {
            VesporCard {
              VStack(alignment: .leading, spacing: 8) {
                Text("ATTENDANCE")
                  .font(.vesporLabelMono())
                  .foregroundStyle(Color.vesporMutedForeground)
                ForEach(digest.warnings) { w in
                  HStack(alignment: .top, spacing: 8) {
                    Circle()
                      .fill(w.state == "critical" ? Color.vesporCritical : Color.vesporCaution)
                      .frame(width: 8, height: 8)
                      .padding(.top, 5)
                    Text(w.sentence)
                      .font(.vesporCaption)
                      .foregroundStyle(Color.vesporForeground)
                  }
                }
              }
            }
          }

          if !digest.exams.isEmpty {
            VesporCard {
              VStack(alignment: .leading, spacing: 8) {
                Text("EXAMS COMING UP")
                  .font(.vesporLabelMono())
                  .foregroundStyle(Color.vesporMutedForeground)
                ForEach(digest.exams) { e in
                  HStack {
                    Text(e.title)
                      .font(.vesporBody)
                      .foregroundStyle(Color.vesporForeground)
                    Spacer()
                    Text(e.inDays <= 0 ? "today" : "in \(e.inDays)d")
                      .font(.vesporLabelMono(10))
                      .foregroundStyle(e.inDays <= 3 ? Color.vesporDestructive : Color.vesporMutedForeground)
                  }
                }
              }
            }
          }

          if digest.unmarkedCount > 0 {
            Text("\(digest.unmarkedCount) classes unmarked")
              .font(.vesporLabelMono(10))
              .foregroundStyle(Color.vesporMutedForeground)
          }
        } else if let errorMessage {
          ErrorBanner(message: errorMessage) {
            Task { await load() }
          }
          .padding(.horizontal, 16)
        } else {
          ProgressView().tint(.vesporPrimary).padding(.top, 40)
        }
      }
      .padding(16)
    }
    .vesporBackground()
    .navigationTitle("Briefing")
    .navigationBarTitleDisplayMode(.inline)
    .task { await load() }
    .refreshable { await load() }
  }

  private func load() async {
    do {
      digest = try await APIClient.shared.get("api/digest")
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}
