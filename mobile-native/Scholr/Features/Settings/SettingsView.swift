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
      .scholrBackground()
      .navigationTitle("Settings")
      .task { await session.loadIfNeeded() }
    }
  }

  private var profileCard: some View {
    ScholrCard {
      HStack(spacing: 14) {
        // Clerk's native account UI (profile, sessions, sign-out).
        UserButton()
          .frame(width: 48, height: 48)
        VStack(alignment: .leading, spacing: 3) {
          Text(session.user?.displayName ?? clerk.user?.firstName ?? "Your account")
            .font(.scholrHeadline)
            .foregroundStyle(Color.scholrForeground)
          if let email = session.user?.email {
            Text(email).font(.scholrCaption).foregroundStyle(Color.scholrMutedForeground)
          }
        }
        Spacer()
      }
    }
  }

  private var planCard: some View {
    ScholrCard {
      VStack(alignment: .leading, spacing: 8) {
        Text("Plan").font(.scholrHeadline).foregroundStyle(Color.scholrForeground)
        HStack {
          Chip(text: session.user?.isPro == true ? "Student Pro" : "Free",
               tint: session.user?.isPro == true ? .scholrSecondary : .scholrMutedForeground)
          Spacer()
          if session.user?.isPro != true {
            Text("₹99/mo to upgrade")
              .font(.scholrCaption)
              .foregroundStyle(Color.scholrMutedForeground)
          }
        }
        if let stream = session.user?.studentProfile?.stream,
           let s = StudentStream(rawValue: stream) {
          Divider().overlay(Color.scholrBorder)
          HStack {
            Text("Stream").font(.scholrBody).foregroundStyle(Color.scholrMutedForeground)
            Spacer()
            Text(s.label).font(.scholrBody.weight(.medium)).foregroundStyle(Color.scholrForeground)
          }
        }
      }
    }
  }

  @ViewBuilder
  private var storageCard: some View {
    if let used = session.user?.storageUsed {
      let cap = (session.user?.isPro == true ? 10.0 : 1.0) * 1024 * 1024 * 1024
      ScholrCard {
        VStack(alignment: .leading, spacing: 8) {
          Text("Storage").font(.scholrHeadline).foregroundStyle(Color.scholrForeground)
          ProgressView(value: min(used / cap, 1))
            .tint(.scholrPrimary)
          Text("\(Fmt.bytes(used)) of \(Fmt.bytes(cap)) used")
            .font(.scholrCaption)
            .foregroundStyle(Color.scholrMutedForeground)
        }
      }
    }
  }

  private var aboutCard: some View {
    ScholrCard {
      VStack(alignment: .leading, spacing: 8) {
        Text("About").font(.scholrHeadline).foregroundStyle(Color.scholrForeground)
        row("Version", Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "0.1.0")
        row("Backend", Config.apiBaseURL.host ?? "—")
        Text("Native SwiftUI · shares the Scholr web backend")
          .font(.scholrCaption)
          .foregroundStyle(Color.scholrMutedForeground)
      }
    }
  }

  private func row(_ label: String, _ value: String) -> some View {
    HStack {
      Text(label).font(.scholrBody).foregroundStyle(Color.scholrMutedForeground)
      Spacer()
      Text(value).font(.scholrBody.weight(.medium)).foregroundStyle(Color.scholrForeground)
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
        if signingOut { ProgressView().tint(.scholrDestructive) }
        Text("Sign out")
      }
      .font(.scholrHeadline)
      .frame(maxWidth: .infinity)
      .padding(.vertical, 6)
    }
    .buttonStyle(.bordered)
    .tint(.scholrDestructive)
    .padding(.top, 4)
  }
}
