import SwiftUI
import ClerkKit

/// Minimal profile — name, plan, stream, storage used, sign out. No billing
/// in iOS v1 (App Store IAP deferred), so the plan row is informational.
struct ProfileView: View {
  @Environment(Clerk.self) private var clerk
  @State private var me: UserMe?
  @State private var errorMessage: String?

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: 14) {
          if let me {
            VesporCard {
              VStack(alignment: .leading, spacing: 6) {
                Text(me.name ?? "Student")
                  .font(.vesporTitle)
                  .foregroundStyle(Color.vesporForeground)
                if let email = me.email {
                  Text(email)
                    .font(.vesporCaption)
                    .foregroundStyle(Color.vesporMutedForeground)
                }
                HStack(spacing: 8) {
                  PlanBadge(plan: me.plan)
                  if let stream = me.studentProfile?.stream {
                    Text(stream.capitalized)
                      .font(.vesporLabelMono(10))
                      .foregroundStyle(Color.vesporMutedForeground)
                  }
                }
              }
            }

            if let profile = me.studentProfile {
              VesporCard {
                VStack(alignment: .leading, spacing: 6) {
                  Text("STUDENT PROFILE")
                    .font(.vesporLabelMono())
                    .foregroundStyle(Color.vesporMutedForeground)
                  if let university = profile.universityName {
                    row("College", university)
                  }
                  if let branch = profile.branch {
                    row("Branch", branch)
                  }
                  if let year = profile.year {
                    row("Year", "Year \(year)")
                  }
                }
              }
            }

            if let storage = me.storageUsed {
              VesporCard {
                HStack {
                  Text("Storage used")
                    .font(.vesporBody)
                    .foregroundStyle(Color.vesporForeground)
                  Spacer()
                  Text(ByteCountFormatter.string(fromByteCount: Int64(storage), countStyle: .file))
                    .font(.vesporLabelMono(10))
                    .foregroundStyle(Color.vesporMutedForeground)
                }
              }
            }
          } else if let errorMessage {
            ErrorBanner(message: errorMessage) {
              Task { await load() }
            }
          }

          Button {
            Task {
              APIClient.shared.resetCaches()
              try? await clerk.auth.signOut()
            }
          } label: {
            Text("Sign out")
              .font(.vesporHeadline)
              .frame(maxWidth: .infinity)
              .padding(.vertical, 8)
              .foregroundStyle(Color.vesporDestructive)
          }
          .buttonStyle(.bordered)
          .tint(.vesporDestructive)
        }
        .padding(16)
      }
      .vesporBackground()
      .navigationTitle("Profile")
    }
    .task { await load() }
  }

  private func row(_ label: String, _ value: String) -> some View {
    HStack {
      Text(label)
        .font(.vesporCaption)
        .foregroundStyle(Color.vesporMutedForeground)
      Spacer()
      Text(value)
        .font(.vesporBody)
        .foregroundStyle(Color.vesporForeground)
    }
  }

  private func load() async {
    do {
      me = try await APIClient.shared.get("api/user/me")
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

struct PlanBadge: View {
  let plan: String

  var body: some View {
    Text(plan == "PRO" ? "PRO" : "FREE")
      .font(.vesporLabelMono(10))
      .foregroundStyle(plan == "PRO" ? Color.vesporPrimaryForeground : Color.vesporMutedForeground)
      .padding(.horizontal, 8)
      .padding(.vertical, 3)
      .background(plan == "PRO" ? Color.vesporGold : Color.vesporMuted)
      .clipShape(Capsule())
  }
}
