import ClerkKit
import Observation
import SwiftUI
import UserNotifications

@MainActor
@Observable
final class MeModel {
  let me = CachedResource<UserMe>(path: "api/user/me")
  let prefs = CachedResource<NotificationPrefs>(path: "api/notification-prefs")

  func load(using app: AppModel) async {
    async let a: Void = me.load(api: app.api, cache: app.cache)
    async let b: Void = prefs.load(api: app.api, cache: app.cache)
    _ = await (a, b)
    if let error = me.error { app.handle(error) }
  }

  func save(_ new: NotificationPrefs, using app: AppModel) async {
    await prefs.replace(new, cache: app.cache)
    await app.enqueue(method: "PUT", path: "api/notification-prefs", body: new.write)
  }

  func setStream(_ stream: StudentStream, using app: AppModel) async {
    if var value = me.value {
      value.studentProfile = UserMe.Profile(
        stream: stream, branch: value.studentProfile?.branch, year: value.studentProfile?.year
      )
      await me.replace(value, cache: app.cache)
    }
    struct Body: Encodable { let stream: String }
    await app.enqueue(method: "PATCH", path: "api/user/me", body: Body(stream: stream.rawValue))
  }
}

struct MeView: View {
  @Environment(Clerk.self) private var clerk: Clerk?
  @Environment(AppModel.self) private var app
  @Environment(\.openURL) private var openURL
  @AppStorage(AppAppearance.storageKey) private var appearance = AppAppearance.system
  @State private var model = MeModel()
  @State private var showPro = false
  @State private var deleting = false
  @State private var systemNotifications: UNAuthorizationStatus = .notDetermined

  var body: some View {
    NavigationStack {
      List {
        WorkspaceHeading(title: "Me", subtitle: "Profile and preferences")
          .listRowBackground(Color.clear)
          .listRowInsets(EdgeInsets(top: VesporSpace.lg, leading: VesporSpace.xs, bottom: 0, trailing: 0))
          .listRowSeparator(.hidden)
        profileSection
        planSection
        appearanceSection
        notificationsSection
        syncSection
        aboutSection

        #if DEBUG
        Section("Developer") {
          NavigationLink("Component gallery") { ComponentGallery() }.vesporFont(.body)
        }
        #endif

        accountSection
      }
      .listStyle(.insetGrouped)
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationBarTitleDisplayMode(.inline)
      .task {
        await model.load(using: app)
        await app.refreshSync()
        systemNotifications = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus
      }
      .refreshable {
        await app.drain()
        await model.load(using: app)
      }
      .sheet(isPresented: $showPro) { ProSheet().presentationDetents([.medium, .large]) }
      .sheet(isPresented: $deleting) { DeleteAccountView() }
    }
  }

  // MARK: Profile

  private var profileSection: some View {
    Section {
      HStack(spacing: VesporSpace.md) {
        Mascot(pose: .waving, size: 60)
        VStack(alignment: .leading, spacing: 2) {
          Text(displayName).vesporFont(.heading).foregroundStyle(VesporColor.ink)
          if let email = model.me.value?.email {
            Text(email).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
          HStack(spacing: VesporSpace.xs) {
            Chip(text: model.me.value?.isPro == true ? "Student Pro" : "Free", systemImage: model.me.value?.isPro == true ? "sparkles" : nil, tone: model.me.value?.isPro == true ? .selected : .neutral)
            if Config.devSkipAuth { Chip(text: "Local dev", systemImage: "hammer", tone: .neutral) }
          }
          .padding(.top, VesporSpace.xs)
        }
      }
      .padding(.vertical, VesporSpace.xs)
      .listRowBackground(VesporColor.surface)

      if let me = model.me.value {
        Picker("I study", selection: Binding(
          get: { me.studentProfile?.stream ?? .other },
          set: { new in Task { await model.setStream(new, using: app) } }
        )) {
          ForEach(StudentStream.offered) { Text($0.label).tag($0) }
        }
        .listRowBackground(VesporColor.surface)
      }
    } footer: {
      Text("Your stream tunes the AI's examples and what the library shows first.")
    }
  }

  // MARK: Plan and storage

  @ViewBuilder private var planSection: some View {
    if let me = model.me.value {
      Section("Plan") {
        if !me.isPro {
          Button { showPro = true } label: {
            HStack {
              Label("See Student Pro", systemImage: "sparkles").foregroundStyle(VesporColor.ink)
              Spacer()
              Text("₹99/mo").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
            }
          }
        }
        VStack(alignment: .leading, spacing: VesporSpace.sm) {
          HStack {
            Text("Storage").foregroundStyle(VesporColor.ink)
            Spacer()
            Text(me.storageText).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
          ProgressView(value: me.storageFraction).tint(me.storageFraction > 0.9 ? VesporColor.critical : VesporColor.ink)
        }
        .padding(.vertical, VesporSpace.xs)
        .accessibilityElement(children: .combine)
      }
      .listRowBackground(VesporColor.surface)
    }
  }

  private var appearanceSection: some View {
    Section("Display") {
      Picker("Appearance", selection: $appearance) {
        ForEach(AppAppearance.allCases, id: \.self) { option in
          Text(option.label).tag(option)
        }
      }
      .listRowBackground(VesporColor.surface)
    }
  }

  // MARK: Notifications

  @ViewBuilder private var notificationsSection: some View {
    Section {
      if systemNotifications == .denied {
        Button {
          if let url = URL(string: UIApplication.openSettingsURLString) { openURL(url) }
        } label: {
          Label("Notifications are off for Vespor. Turn them on in Settings.", systemImage: "bell.slash")
            .vesporFont(.callout)
            .foregroundStyle(VesporColor.critical)
        }
      } else if systemNotifications == .notDetermined {
        Button {
          Task {
            _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])
            systemNotifications = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus
            await PushToken.registerIfAuthorized()
          }
        } label: {
          Label("Allow notifications", systemImage: "bell.badge")
        }
      }
      if let prefs = model.prefs.value {
        Toggle("Class and deadline reminders", isOn: bind(prefs, \.taskReminders))
        if prefs.taskReminders {
          Picker("Remind me", selection: bind(prefs, \.reminderLeadMinutes)) {
            ForEach(NotificationPrefs.leadChoices, id: \.self) { Text(NotificationPrefs.leadLabel($0)).tag($0) }
          }
        }
        Toggle("Attendance alerts", isOn: bind(prefs, \.attendanceAlerts))
        Toggle("Morning briefing", isOn: bind(prefs, \.digestEnabled))
        if prefs.digestEnabled {
          Picker("Briefing at", selection: bind(prefs, \.digestTime)) {
            ForEach(5..<12, id: \.self) { hour in
              let value = String(format: "%02d:00", hour)
              Text(ClockTime.date(value).formatted(date: .omitted, time: .shortened)).tag(value)
            }
          }
        }
        Toggle("Push notifications", isOn: bind(prefs, \.pushEnabled))
        Toggle("Email", isOn: bind(prefs, \.emailEnabled))
      } else if model.prefs.error != nil {
        Text("Couldn't load your notification settings.").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
      } else {
        LoadingView(label: "Loading settings")
      }
    } header: {
      Text("Notifications")
    } footer: {
      Text("Attendance alerts tell you when a subject drops close to your college's limit.")
    }
    .listRowBackground(VesporColor.surface)
  }

  private func bind<V>(_ prefs: NotificationPrefs, _ key: WritableKeyPath<NotificationPrefs, V>) -> Binding<V> {
    Binding(
      get: { prefs[keyPath: key] },
      set: { value in
        var next = prefs
        next[keyPath: key] = value
        Task { await model.save(next, using: app) }
      }
    )
  }

  // MARK: Sync

  private var syncSection: some View {
    Section("Sync") {
      syncSummary
      ForEach(app.failedWrites) { item in
        VStack(alignment: .leading, spacing: VesporSpace.sm) {
          Label(item.summary, systemImage: "exclamationmark.octagon.fill")
            .vesporFont(.body, weight: .bold)
            .foregroundStyle(VesporColor.critical)
          if let error = item.lastError {
            Text(error).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
          HStack {
            PillButton(title: "Retry", style: .secondary) { Task { await app.retry(item) } }
            PillButton(title: "Discard", style: .ghost) { Task { await app.discard(item) } }
          }
        }
        .padding(.vertical, VesporSpace.xs)
      }
    }
    .listRowBackground(VesporColor.surface)
  }

  @ViewBuilder private var syncSummary: some View {
    let status = app.syncStatus
    if status.pending == 0 && status.failed == 0 {
      Label("All changes saved", systemImage: "checkmark.circle.fill")
        .vesporFont(.body)
        .foregroundStyle(VesporColor.safe)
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

  // MARK: About

  private var aboutSection: some View {
    Section("About") {
      Link(destination: URL(string: "https://vespor.app/privacy")!) { Label("Privacy policy", systemImage: "hand.raised") }
      Link(destination: URL(string: "https://vespor.app/terms")!) { Label("Terms", systemImage: "doc.text") }
      Link(destination: URL(string: "mailto:hello@vespor.app")!) { Label("Contact us", systemImage: "envelope") }
      HStack {
        Text("Version").foregroundStyle(VesporColor.ink)
        Spacer()
        Text(Self.version).foregroundStyle(VesporColor.inkMuted)
      }
    }
    .tint(VesporColor.ink)
    .listRowBackground(VesporColor.surface)
  }

  private static var version: String {
    let info = Bundle.main.infoDictionary
    let short = info?["CFBundleShortVersionString"] as? String ?? "1.0"
    let build = info?["CFBundleVersion"] as? String ?? "1"
    return "\(short) (\(build))"
  }

  // MARK: Account

  @ViewBuilder private var accountSection: some View {
    Section {
      if let clerk {
        Button("Sign out") {
          Task {
            await app.unregisterPush()
            try? await clerk.auth.signOut()
            await app.accountChanged(to: nil)
          }
        }
        .foregroundStyle(VesporColor.ink)
      }
      Button("Delete account", role: .destructive) { deleting = true }
    } footer: {
      Text("Deleting removes your subjects, attendance, marks, notes, files and everything else, for good.")
    }
    .listRowBackground(VesporColor.surface)
  }

  private var displayName: String {
    if let name = model.me.value?.name, !name.isEmpty { return name }
    if Config.devSkipAuth { return "Dev User" }
    let name = [clerk?.user?.firstName, clerk?.user?.lastName].compactMap { $0 }.joined(separator: " ")
    return name.isEmpty ? "Your account" : name
  }
}

/// Account deletion: what goes, a typed confirmation, then DELETE /api/user/me.
struct DeleteAccountView: View {
  @Environment(Clerk.self) private var clerk: Clerk?
  @Environment(AppModel.self) private var app
  @Environment(\.dismiss) private var dismiss
  @State private var typed = ""
  @State private var working = false
  @State private var error: String?
  @State private var done: Bool?

  var body: some View {
    NavigationStack {
      Form {
        Group {
          if let activeSubscription = done {
            Section {
              Label("Your account has been deleted.", systemImage: "checkmark.circle.fill")
                .foregroundStyle(VesporColor.safe)
              if activeSubscription {
                Text("You had an active Student Pro subscription. Cancel it in the App Store or with your payment provider so you aren't charged again.")
                  .vesporFont(.callout)
              }
              PillButton(title: "Close", fullWidth: true) { Task { await finish() } }
                .listRowBackground(Color.clear)
            }
          } else {
            Section {
              Text("This deletes your account and everything in it: subjects, attendance, marks, timetable, tasks, notes, files, flashcards and settings. It can't be undone.")
                .vesporFont(.body)
            }
            Section {
              TextField("Type \(AccountDeletion.phrase) to confirm", text: $typed)
                .textInputAutocapitalization(.characters)
                .autocorrectionDisabled()
            } footer: {
              if let error { Text(error).foregroundStyle(VesporColor.critical) }
            }
            Section {
              Button(role: .destructive) { Task { await delete() } } label: {
                HStack {
                  Spacer()
                  if working { ProgressView() } else { Text("Delete my account").bold() }
                  Spacer()
                }
              }
              .disabled(!AccountDeletion.isConfirmed(typed) || working || !app.isOnline)
            } footer: {
              if !app.isOnline { Text("Deleting needs a connection.") }
            }
          }
        }
        .listRowBackground(VesporColor.surface)
      }
      .navigationTitle("Delete account")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        if done == nil {
          ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        }
      }
      .interactiveDismissDisabled(working || done != nil)
    }
  }

  private func delete() async {
    working = true
    error = nil
    defer { working = false }
    struct Body: Encodable { let confirm: String }
    struct Result: Decodable { let ok: Bool; let activeSubscription: Bool }
    do {
      let result: Result = try await app.api.send("DELETE", "api/user/me", body: Body(confirm: AccountDeletion.phrase))
      done = result.activeSubscription
    } catch let api as APIError {
      switch api {
      case .server(_, "storage_cleanup_failed"):
        error = "Couldn't remove your files just now. Nothing was deleted; try again."
      case .server(_, "identity_delete_failed"):
        error = "Your data is deleted, but signing out of your account failed. Sign in again and repeat this to finish."
      default:
        error = api.userMessage
      }
    } catch {
      self.error = APIError.offline.userMessage
    }
  }

  private func finish() async {
    try? await clerk?.auth.signOut()
    await app.accountChanged(to: nil)
    dismiss()
  }
}
