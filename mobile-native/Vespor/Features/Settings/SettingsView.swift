import SwiftUI
import ClerkKit
import ClerkKitUI

struct SettingsView: View {
  @Environment(Clerk.self) private var clerk
  @Environment(SessionStore.self) private var session
  @State private var signingOut = false

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: Metric.gap) {
          profileCard
          planCard
          storageCard
          aboutCard
          signOutButton
        }
        .padding(16)
      }
      .vesporBackground()
      .navigationTitle("Settings")
      .task { await session.loadIfNeeded() }
    }
  }

  private var profileCard: some View {
    VesporCard {
      HStack(spacing: 14) {
        // Clerk's native account UI (profile, sessions, sign-out).
        UserButton()
          .frame(width: 48, height: 48)
        VStack(alignment: .leading, spacing: 3) {
          Text(session.user?.displayName ?? clerk.user?.firstName ?? "Your account")
            .font(.vesporHeadline)
            .foregroundStyle(Color.vesporForeground)
          if let email = session.user?.email {
            Text(email).font(.vesporCaption).foregroundStyle(Color.vesporMutedForeground)
          }
        }
        Spacer()
      }
    }
  }

  private var planCard: some View {
    VesporCard {
      VStack(alignment: .leading, spacing: 8) {
        Text("Plan").font(.vesporHeadline).foregroundStyle(Color.vesporForeground)
        HStack {
          Chip(text: session.user?.isPro == true ? "Student Pro" : "Free",
               tint: session.user?.isPro == true ? .vesporSecondary : .vesporMutedForeground)
          Spacer()
          if session.user?.isPro != true {
            Text("₹99/mo to upgrade")
              .font(.vesporCaption)
              .foregroundStyle(Color.vesporMutedForeground)
          }
        }
        if let stream = session.user?.studentProfile?.stream,
           let s = StudentStream(rawValue: stream) {
          Divider().overlay(Color.vesporBorder)
          HStack {
            Text("Stream").font(.vesporBody).foregroundStyle(Color.vesporMutedForeground)
            Spacer()
            Text(s.label).font(.vesporBody.weight(.medium)).foregroundStyle(Color.vesporForeground)
          }
        }
      }
    }
  }

  @ViewBuilder
  private var storageCard: some View {
    if let used = session.user?.storageUsed {
      let cap = (session.user?.isPro == true ? 10.0 : 1.0) * 1024 * 1024 * 1024
      VesporCard {
        VStack(alignment: .leading, spacing: 8) {
          Text("Storage").font(.vesporHeadline).foregroundStyle(Color.vesporForeground)
          ProgressView(value: min(used / cap, 1))
            .tint(.vesporPrimary)
          Text("\(Fmt.bytes(used)) of \(Fmt.bytes(cap)) used")
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporMutedForeground)
        }
      }
    }
  }

  private var aboutCard: some View {
    VesporCard {
      VStack(alignment: .leading, spacing: 8) {
        Text("About").font(.vesporHeadline).foregroundStyle(Color.vesporForeground)
        row("Version", Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "0.1.0")
        row("Backend", Config.apiBaseURL.host ?? "—")
        Text("Native SwiftUI · shares the Vespor web backend")
          .font(.vesporCaption)
          .foregroundStyle(Color.vesporMutedForeground)
      }
    }
  }

  private func row(_ label: String, _ value: String) -> some View {
    HStack {
      Text(label).font(.vesporBody).foregroundStyle(Color.vesporMutedForeground)
      Spacer()
      Text(value).font(.vesporBody.weight(.medium)).foregroundStyle(Color.vesporForeground)
    }
  }

  private var signOutButton: some View {
    Button(role: .destructive) {
      signingOut = true
      Task {
        try? await clerk.auth.signOut()
        signingOut = false
      }
    } label: {
      HStack {
        if signingOut { ProgressView().tint(.vesporDestructive) }
        Text("Sign out")
      }
      .font(.vesporHeadline)
      .frame(maxWidth: .infinity)
      .padding(.vertical, 6)
    }
    .buttonStyle(.bordered)
    .tint(.vesporDestructive)
    .padding(.top, 4)
  }
}
