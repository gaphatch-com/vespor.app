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
    // The reminder toggle and lead apply to this phone's local reminders too.
    await app.rescheduleReminders(prefs: new)
  }

  /// Applied at once and queued, like every other edit.
  func saveProfile(_ edit: ProfileEdit, using app: AppModel) async {
    if let value = me.value { await me.replace(edit.applied(to: value), cache: app.cache) }
    await app.enqueue(method: "PATCH", path: "api/user/me", body: edit)
  }
}

/// PATCH /api/user/me. Null clears a detail; the name is always set.
struct ProfileEdit: Encodable, Equatable {
  var name: String
  var stream: StudentStream
  var universityName: String?
  var branch: String?
  var year: Int?
  var rollNumber: String?

  init(_ me: UserMe) {
    name = me.name ?? ""
    stream = me.studentProfile?.stream ?? .other
    universityName = me.studentProfile?.university?.name
    branch = me.studentProfile?.branch
    year = me.studentProfile?.year
    rollNumber = me.studentProfile?.rollNumber
  }

  var isValid: Bool { !name.trimmed.isEmpty && name.trimmed.count <= 100 }

  func applied(to me: UserMe) -> UserMe {
    var copy = me
    copy.name = name
    copy.studentProfile = .init(
      stream: stream, branch: branch, year: year, rollNumber: rollNumber,
      university: universityName.map { .init(name: $0) }
    )
    return copy
  }

  enum CodingKeys: String, CodingKey { case name, stream, universityName, branch, year, rollNumber }

  func encode(to encoder: Encoder) throws {
    var c = encoder.container(keyedBy: CodingKeys.self)
    try c.encode(name, forKey: .name)
    try c.encode(stream, forKey: .stream)
    try c.encode(universityName, forKey: .universityName)
    try c.encode(branch, forKey: .branch)
    try c.encode(year, forKey: .year)
    try c.encode(rollNumber, forKey: .rollNumber)
  }
}

/// The Me tab: the student's card, then settings, one tap deep.
struct MeView: View {
  @Environment(Clerk.self) private var clerk: Clerk?
  @Environment(AppModel.self) private var app
  @AppStorage(AppAppearance.storageKey) private var appearance = AppAppearance.system
  @State private var model = MeModel()
  @State private var attendance = SubjectsModel()
  @State private var marks = MarksModel()
  @State private var editing = false
  @State private var showPro = false
  @State private var confirmSignOut = false
  @State private var signingOut = false
  @State private var signOutError: String?

  var body: some View {
    NavigationStack {
      Page {
        WorkspaceHeading(title: "Me")
        VStack(alignment: .leading, spacing: VesporSpace.md) {
          Button { editing = true } label: {
            StudentCard(
              me: model.me.value, name: displayName,
              attendance: overallAttendance, cgpa: marks.overview.value?.cgpa,
              subjects: attendance.summary.value?.count
            )
          }
          .buttonStyle(PressScale())
          .disabled(model.me.value == nil)
          .accessibilityHint("Edit your details")
          if model.me.value == nil, let error = model.me.error {
            Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
              Task { await load() }
            }
          }
        }
        if app.syncStatus.pending + app.syncStatus.failed > 0 { SyncList() }
        settings
        account
        #if DEBUG
        NavigationLink { ComponentGallery() } label: {
          NavRow(title: "Component gallery", systemImage: "hammer", detail: "Debug builds only")
        }
        .buttonStyle(PressScale())
        #endif
      }
      .toolbar(.hidden, for: .navigationBar)
      .task { await load() }
      .refreshable {
        await app.drain(now: true)
        await load()
      }
      .sheet(isPresented: $showPro) { ProSheet().presentationDetents([.medium, .large]) }
      .sheet(isPresented: $editing) {
        if let me = model.me.value {
          ProfileEditor(edit: ProfileEdit(me), email: me.email) { edit in
            editing = false
            Task { await model.saveProfile(edit, using: app) }
          }
        }
      }
    }
  }

  private func load() async {
    async let a: Void = attendance.load(using: app)
    async let b: Void = marks.load(using: app)
    await model.load(using: app)
    _ = await (a, b)
  }

  /// Every counted class across subjects, not an average of percentages:
  /// a lab with three classes must not weigh as much as a lecture with forty.
  private var overallAttendance: Double? {
    let subjects = attendance.summary.value ?? []
    let total = subjects.reduce(0) { $0 + $1.total }
    guard total > 0 else { return nil }
    return Double(subjects.reduce(0) { $0 + $1.attended }) / Double(total) * 100
  }

  private var settings: some View {
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      SectionHeader(title: "Settings")
      NavigationLink { NotificationSettingsView(model: model) } label: {
        NavRow(title: "Notifications", systemImage: "bell", value: notificationSummary)
      }
      .buttonStyle(PressScale())
      HStack(spacing: VesporSpace.lg) {
        Image(systemName: "circle.lefthalf.filled").font(.title3).foregroundStyle(VesporColor.inkMuted).frame(width: 28)
          .accessibilityHidden(true)
        Picker("Appearance", selection: $appearance) {
          ForEach(AppAppearance.allCases, id: \.self) { Text($0.label).tag($0) }
        }
        .pickerStyle(.segmented)
      }
      .frame(minHeight: 44)
      if let me = model.me.value, !me.isPro, me.paymentsAvailable == true {
        Button { showPro = true } label: {
          NavRow(title: "Student Pro", systemImage: "sparkles", detail: "Unlimited subjects and study tools")
        }
        .buttonStyle(PressScale())
      }
      NavigationLink { AboutView() } label: {
        NavRow(title: "Help and about", systemImage: "questionmark.circle")
      }
      .buttonStyle(PressScale())
    }
  }

  private var notificationSummary: String? {
    guard let prefs = model.prefs.value else { return nil }
    return prefs.taskReminders ? NotificationPrefs.leadLabel(prefs.reminderLeadMinutes) : "Reminders off"
  }

  private var account: some View {
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      SectionHeader(title: "Account")
      if let clerk {
        Button {
          Task {
            // Signing out clears this phone, so send what is queued first.
            signingOut = true
            await app.drain(now: true)
            signingOut = false
            if app.syncStatus.pending + app.syncStatus.failed > 0 { confirmSignOut = true } else { await signOut(clerk) }
          }
        } label: {
          NavRow(title: signingOut ? "Signing out" : "Sign out", systemImage: "rectangle.portrait.and.arrow.right", chevron: false)
        }
        .buttonStyle(PressScale())
        .disabled(signingOut)
        .confirmationDialog("Sign out and lose unsaved changes?", isPresented: $confirmSignOut, titleVisibility: .visible) {
          Button("Sign out anyway", role: .destructive) { Task { await signOut(clerk) } }
        } message: {
          Text("Some changes on this phone haven't reached Vespor yet. Signing out deletes them.")
        }
        .alert("Couldn't sign out", isPresented: Binding(get: { signOutError != nil }, set: { if !$0 { signOutError = nil } })) {
          Button("OK") {}
        } message: {
          Text(signOutError ?? "")
        }
      }
      NavigationLink { AccountDataView() } label: {
        NavRow(title: "Your data", systemImage: "person.crop.circle.badge.xmark", detail: "Delete your account")
      }
      .buttonStyle(PressScale())
    }
  }

  /// The phone is only cleared once Clerk has really signed out; clearing
  /// first would lose data and leave the student signed in to an empty app.
  private func signOut(_ clerk: Clerk) async {
    signingOut = true
    defer { signingOut = false }
    await app.unregisterPush()
    do {
      try await clerk.auth.signOut()
      await app.accountChanged(to: nil)
    } catch {
      signOutError = "Check your connection and try again."
      await app.registerPush()
    }
  }

  private var displayName: String {
    if let name = model.me.value?.name, !name.isEmpty { return name }
    let name = [clerk?.user?.firstName, clerk?.user?.lastName].compactMap { $0 }.joined(separator: " ")
    return name.isEmpty ? "Your name" : name
  }
}

/// The student's ID card: who they are at college on top, how the term is
/// going along the bottom.
struct StudentCard: View {
  let me: UserMe?
  let name: String
  let attendance: Double?
  let cgpa: Double?
  let subjects: Int?

  @Environment(\.dynamicTypeSize) private var dynamicTypeSize

  private var profile: UserMe.Profile? { me?.studentProfile }

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      HStack(alignment: .firstTextBaseline) {
        Text(profile?.university?.name ?? "Add your college")
          .vesporFont(.callout, weight: .bold)
          .foregroundStyle(VesporColor.accent)
          .multilineTextAlignment(.leading)
        Spacer(minLength: VesporSpace.md)
        Image(systemName: "pencil").foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
      }
      Spacer(minLength: VesporSpace.xxxl)
      Text(name)
        .vesporFont(.number)
        .foregroundStyle(VesporColor.ink)
        .multilineTextAlignment(.leading)
        .minimumScaleFactor(0.7)
        .lineLimit(2)
      Text(course).vesporFont(.body).foregroundStyle(VesporColor.inkMuted).multilineTextAlignment(.leading)
      if let roll = profile?.rollNumber, !roll.isEmpty {
        Text(roll).vesporFont(.callout).monospacedDigit().foregroundStyle(VesporColor.inkMuted).padding(.top, 2)
      }
      // The perforation: what is printed above, what changes below.
      Line().stroke(VesporColor.controlBorder, style: StrokeStyle(lineWidth: 1, dash: [3, 5])).frame(height: 1)
        .padding(.vertical, VesporSpace.xl)
      let layout = dynamicTypeSize.isAccessibilitySize
        ? AnyLayout(VStackLayout(alignment: .leading, spacing: VesporSpace.md))
        : AnyLayout(HStackLayout(spacing: 0))
      layout {
        Figure(value: AttendanceLine.short(attendance), caption: "attendance").frame(maxWidth: .infinity, alignment: .leading)
        Figure(value: MarksFormat.cgpa(cgpa), caption: "CGPA").frame(maxWidth: .infinity, alignment: .leading)
        Figure(value: subjects.map(String.init) ?? "—", caption: subjects == 1 ? "subject" : "subjects")
          .frame(maxWidth: .infinity, alignment: .leading)
      }
    }
    .padding(VesporSpace.xl)
    .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
    .accessibilityElement(children: .combine)
  }

  private var course: String {
    let subject = [profile?.branch, profile?.stream?.label].compactMap { $0 }.first { !$0.isEmpty }
    let year = profile?.year.map { "year \($0)" }
    let text = [subject, year].compactMap { $0 }.joined(separator: ", ")
    return text.isEmpty ? "Add your course and year" : text
  }

  private struct Line: Shape {
    func path(in rect: CGRect) -> Path {
      Path { $0.move(to: CGPoint(x: 0, y: rect.midY)); $0.addLine(to: CGPoint(x: rect.maxX, y: rect.midY)) }
    }
  }
}

struct ProfileEditor: View {
  @State var edit: ProfileEdit
  let email: String
  let onSave: (ProfileEdit) -> Void
  @Environment(\.dismiss) private var dismiss

  var body: some View {
    NavigationStack {
      Page(spacing: VesporSpace.xl) {
        VesporTextField(label: "Name", text: $edit.name)
        VesporTextField(label: "College", text: optional(\.universityName), placeholder: "e.g. NIT Trichy")
        VStack(alignment: .leading, spacing: VesporSpace.sm) {
          Text("Field").vesporFont(.callout, weight: .bold).foregroundStyle(VesporColor.ink)
          Picker("Field", selection: $edit.stream) {
            ForEach(streams) { Text($0 == .other ? "Other" : $0.label).tag($0) }
          }
          .pickerStyle(.segmented)
        }
        VesporTextField(label: "Course or branch", text: optional(\.branch), placeholder: "e.g. Computer Science")
        HStack {
          Text("Year").vesporFont(.callout, weight: .bold).foregroundStyle(VesporColor.ink)
          Spacer()
          Picker("Year", selection: $edit.year) {
            Text("Not set").tag(Int?.none)
            ForEach(1...10, id: \.self) { Text("Year \($0)").tag(Int?.some($0)) }
          }
          .tint(VesporColor.ink)
        }
        .frame(minHeight: 44)
        VesporTextField(label: "Roll number", text: optional(\.rollNumber), capitalization: .characters)
        Text("Signed in as \(email)").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
      }
      .navigationTitle("Your details")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        ToolbarItem(placement: .confirmationAction) {
          Button("Save") {
            var clean = edit
            clean.name = edit.name.trimmed
            clean.universityName = edit.universityName?.trimmed.nilIfEmpty
            clean.branch = edit.branch?.trimmed.nilIfEmpty
            clean.rollNumber = edit.rollNumber?.trimmed.nilIfEmpty
            onSave(clean)
          }
          .disabled(!edit.isValid)
        }
      }
    }
  }

  private var streams: [StudentStream] {
    StudentStream.offered.contains(edit.stream) ? StudentStream.offered : StudentStream.offered + [edit.stream]
  }

  private func optional(_ key: WritableKeyPath<ProfileEdit, String?>) -> Binding<String> {
    Binding(get: { edit[keyPath: key] ?? "" }, set: { edit[keyPath: key] = $0.isEmpty ? nil : $0 })
  }
}

/// What still has to reach the server; shown only when there is something.
struct SyncList: View {
  @Environment(AppModel.self) private var app

  var body: some View {
    VStack(alignment: .leading, spacing: VesporSpace.md) {
      if app.syncStatus.pending > 0 {
        Banner(
          tone: .info,
          message: "\(app.syncStatus.pending) \(app.syncStatus.pending == 1 ? "change" : "changes") waiting to sync\(app.isOnline ? "" : " until you're back online")."
        )
      }
      ForEach(app.failedWrites) { item in
        VStack(alignment: .leading, spacing: VesporSpace.sm) {
          Label("\(item.summary) wasn't saved", systemImage: "exclamationmark.octagon.fill")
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
      }
    }
  }
}

struct NotificationSettingsView: View {
  let model: MeModel
  @Environment(AppModel.self) private var app
  @Environment(\.openURL) private var openURL
  @Environment(\.scenePhase) private var scenePhase
  @State private var system: UNAuthorizationStatus = .authorized

  var body: some View {
    Page {
      if system == .denied {
        Banner(tone: .danger, message: "Notifications are off for Vespor, so nothing below can reach you.", actionTitle: "Open Settings") {
          if let url = URL(string: UIApplication.openSettingsURLString) { openURL(url) }
        }
      } else if system == .notDetermined {
        PillButton(title: "Allow notifications", systemImage: "bell.badge", fullWidth: true) {
          Task {
            _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])
            await refreshSystem()
          }
        }
      }
      if let prefs = model.prefs.value {
        group("Classes and tasks") {
          Toggle("Remind me before", isOn: bind(prefs, \.taskReminders))
          if prefs.taskReminders {
            choice("How early", selection: bind(prefs, \.reminderLeadMinutes)) {
              ForEach(NotificationPrefs.leadChoices(including: prefs.reminderLeadMinutes), id: \.self) {
                Text(NotificationPrefs.leadLabel($0)).tag($0)
              }
            }
          }
        }
        group("Attendance") {
          Toggle("Warn me near the limit", isOn: bind(prefs, \.attendanceAlerts))
        }
        group("Morning briefing") {
          Toggle("Send my day each morning", isOn: bind(prefs, \.digestEnabled))
          if prefs.digestEnabled {
            choice("At", selection: bind(prefs, \.digestTime)) {
              ForEach(NotificationPrefs.briefingTimes(including: prefs.digestTime), id: \.self) { value in
                Text(ClockTime.date(value).formatted(date: .omitted, time: .shortened)).tag(value)
              }
            }
          }
        }
        group("Send them by") {
          Toggle("Push", isOn: bind(prefs, \.pushEnabled))
          Toggle("Email", isOn: bind(prefs, \.emailEnabled))
        }
      } else if let error = model.prefs.error {
        Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
          Task { await model.load(using: app) }
        }
      } else {
        LoadingView(label: "Loading settings")
      }
    }
    .vesporFont(.body)
    .navigationTitle("Notifications")
    .navigationBarTitleDisplayMode(.inline)
    .task { await refreshSystem() }
    .onChange(of: scenePhase) { _, phase in
      // Back from Settings: notifications may have been turned on or off.
      if phase == .active { Task { await refreshSystem() } }
    }
  }

  private func refreshSystem() async {
    let before = system
    system = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus
    if before != system, system == .authorized {
      await PushToken.registerIfAuthorized()
      await app.rescheduleReminders()
    }
  }

  private func group<Content: View>(_ title: String, @ViewBuilder _ content: () -> Content) -> some View {
    VStack(alignment: .leading, spacing: VesporSpace.md) {
      SectionHeader(title: title)
      content().frame(minHeight: 44)
    }
    .foregroundStyle(VesporColor.ink)
  }

  private func choice<V: Hashable, Content: View>(
    _ title: String, selection: Binding<V>, @ViewBuilder _ content: () -> Content
  ) -> some View {
    HStack {
      Text(title)
      Spacer()
      Picker(title, selection: selection, content: content).labelsHidden().tint(VesporColor.ink)
    }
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
}

struct AboutView: View {
  var body: some View {
    Page(spacing: VesporSpace.lg) {
      Link(destination: URL(string: "mailto:hello@vespor.app")!) {
        NavRow(title: "Write to us", systemImage: "envelope", detail: "hello@vespor.app")
      }
      Link(destination: URL(string: "https://vespor.app/privacy")!) { NavRow(title: "Privacy policy", systemImage: "hand.raised") }
      Link(destination: URL(string: "https://vespor.app/terms")!) { NavRow(title: "Terms", systemImage: "doc.text") }
      Text("Vespor \(Self.version)").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted).padding(.top, VesporSpace.lg)
    }
    .buttonStyle(PressScale())
    .navigationTitle("Help and about")
    .navigationBarTitleDisplayMode(.inline)
  }

  private static var version: String {
    let info = Bundle.main.infoDictionary
    let short = info?["CFBundleShortVersionString"] as? String ?? "1.0"
    let build = info?["CFBundleVersion"] as? String ?? "1"
    return "\(short) (\(build))"
  }
}

struct AccountDataView: View {
  @State private var deleting = false

  var body: some View {
    Page {
      Text("Vespor keeps your subjects, attendance, marks, timetable, tasks, habits, flashcards and settings with your account, so they follow you to a new phone.")
        .vesporFont(.body).foregroundStyle(VesporColor.ink)
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        SectionHeader(title: "Delete your account")
        Text("Everything above is removed for good, on every device.")
          .vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
        Button("Delete account", role: .destructive) { deleting = true }
          .vesporFont(.body, weight: .bold)
          .foregroundStyle(VesporColor.critical)
          .frame(minHeight: 44)
      }
    }
    .navigationTitle("Your data")
    .navigationBarTitleDisplayMode(.inline)
    .sheet(isPresented: $deleting) { DeleteAccountView() }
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
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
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
