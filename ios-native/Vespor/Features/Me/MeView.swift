import ClerkKit
import SwiftUI

struct MeView: View {
  @Environment(Clerk.self) private var clerk

  var body: some View {
    NavigationStack {
      List {
        Section {
          HStack(spacing: VesporSpace.md) {
            Mascot(pose: .waving, size: 56)
            VStack(alignment: .leading, spacing: 2) {
              Text(displayName).vesporFont(.heading).foregroundStyle(VesporColor.ink)
              if Config.devSkipAuth {
                Chip(text: "Local dev mode", systemImage: "hammer", tone: .butter)
              }
            }
          }
          .padding(.vertical, VesporSpace.xs)
        }

        Section {
          Text("Notifications, sync status, and your data and privacy settings are coming in the next update.")
            .vesporFont(.callout)
            .foregroundStyle(VesporColor.inkMuted)
        }

        #if DEBUG
        Section("Developer") {
          NavigationLink("Component gallery") { ComponentGallery() }
            .vesporFont(.body)
        }
        #endif

        if Config.clerkConfigured && !Config.devSkipAuth {
          Section {
            Button("Sign out", role: .destructive) {
              Task { try? await clerk.auth.signOut() }
            }
            .vesporFont(.body)
          }
        }
      }
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationTitle("Me")
    }
  }

  private var displayName: String {
    if Config.devSkipAuth { return "Dev User" }
    let name = [clerk.user?.firstName, clerk.user?.lastName].compactMap { $0 }.joined(separator: " ")
    return name.isEmpty ? "Your account" : name
  }
}
