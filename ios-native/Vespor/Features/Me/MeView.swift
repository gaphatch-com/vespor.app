import ClerkKit
import SwiftUI

struct MeView: View {
  @Environment(Clerk.self) private var clerk
  @Environment(AppModel.self) private var app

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

        Section("Sync") {
          syncSummary
          ForEach(app.failedWrites) { item in
            VStack(alignment: .leading, spacing: VesporSpace.sm) {
              Label(item.summary, systemImage: "exclamationmark.octagon.fill")
                .vesporFont(.body, weight: .bold)
                .foregroundStyle(VesporColor.coral)
              if let error = item.lastError {
                Text(error).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
              }
              HStack {
                PillButton(title: "Retry", style: .outline) { Task { await app.retry(item) } }
                PillButton(title: "Discard", style: .ghost) { Task { await app.discard(item) } }
              }
            }
            .padding(.vertical, VesporSpace.xs)
          }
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
              Task {
                try? await clerk.auth.signOut()
                await app.accountChanged(to: nil)
              }
            }
            .vesporFont(.body)
          }
        }
      }
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationTitle("Me")
      .task { await app.refreshSync() }
      .refreshable { await app.drain() }
    }
  }

  @ViewBuilder private var syncSummary: some View {
    let status = app.syncStatus
    if status.pending == 0 && status.failed == 0 {
      Label("All changes saved", systemImage: "checkmark.circle.fill")
        .vesporFont(.body)
        .foregroundStyle(VesporColor.mintDeep)
    } else if status.pending > 0 {
      Label(
        "\(status.pending) \(status.pending == 1 ? "change" : "changes") waiting to sync\(app.isOnline ? "" : " (offline)")",
        systemImage: "arrow.triangle.2.circlepath"
      )
      .vesporFont(.body)
      .foregroundStyle(VesporColor.ink)
    } else {
      Label("Some changes couldn't be saved", systemImage: "exclamationmark.triangle.fill")
        .vesporFont(.body)
        .foregroundStyle(VesporColor.ink)
    }
  }

  private var displayName: String {
    if Config.devSkipAuth { return "Dev User" }
    let name = [clerk.user?.firstName, clerk.user?.lastName].compactMap { $0 }.joined(separator: " ")
    return name.isEmpty ? "Your account" : name
  }
}
