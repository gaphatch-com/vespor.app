import Observation
import SwiftUI

/// Minimal profile fields the Today header needs.
struct MeSummary: Decodable {
  let name: String?
  let plan: String?
}

@MainActor
@Observable
final class TodayModel {
  enum Phase: Equatable {
    case loading
    case loaded(WidgetToday)
    case failed(APIError)
  }

  static let path = "api/widget/today"

  private(set) var phase: Phase = .loading
  private(set) var firstName: String?
  /// Showing cached data because the network is unreachable.
  private(set) var showingCachedOffline = false
  /// Tasks checked off on this screen (applied before the server confirms).
  private(set) var completed: Set<String> = []
  /// Today's sessions, for showing which classes are already marked.
  private(set) var day: CachedResource<SessionRecordList>
  /// Past classes nobody marked, for the catch-up card.
  let unmarked = CachedResource<[UnmarkedSession]>(path: "api/attendance/unmarked")
  /// Marks made on this screen, by class slot, shown before the server confirms.
  private(set) var marks: [String: SessionRecord.Mark] = [:]
  private var etag: String?
  private var dayKey = DayKey.today()

  init() {
    day = Self.dayResource(DayKey.today())
  }

  private static func dayResource(_ key: String) -> CachedResource<SessionRecordList> {
    CachedResource(path: "api/attendance/day", query: ["date": key])
  }

  func load(using app: AppModel) async {
    // A new day: yesterday's marks and sessions no longer apply.
    let today = DayKey.today()
    if today != dayKey {
      dayKey = today
      day = Self.dayResource(today)
      marks = [:]
    }

    // Cache first: the screen is never blank if we have ever loaded it.
    if case .loading = phase, let cached = await app.cache.get(Self.path),
       let widget = try? APIClient.decoder.decode(WidgetToday.self, from: cached.data) {
      etag = cached.etag
      phase = .loaded(widget)
    }

    async let dayLoad: Void = day.load(api: app.api, cache: app.cache)
    async let unmarkedLoad: Void = unmarked.load(api: app.api, cache: app.cache)
    do {
      async let me: MeSummary? = try? app.api.get("api/user/me")
      switch try await app.api.getConditionalRaw(Self.path, etag: etag) {
      case let .fresh(data, newTag):
        let widget = try APIClient.decoder.decode(WidgetToday.self, from: data)
        etag = newTag
        phase = .loaded(widget)
        await app.cache.put(Self.path, data: data, etag: newTag)
      case .notModified:
        break
      }
      if case let .loaded(widget) = phase {
        LiveSurfaces.publish(widget)
        Task { await refreshReminders(hasClasses: !widget.classes.isEmpty, using: app) }
      }
      showingCachedOffline = false
      if let name = await me?.name?.split(separator: " ").first { firstName = String(name) }
    } catch {
      app.handle(error)
      let apiError = error as? APIError ?? .decoding
      if case .loaded = phase {
        showingCachedOffline = apiError == .offline
      } else {
        phase = .failed(apiError)
      }
    }
    _ = await (dayLoad, unmarkedLoad)
  }

  /// The timetable and tasks feed class and deadline reminders.
  private let slots = CachedResource<[ClassSlot]>(path: "api/class-slots")
  private let allTasks = CachedResource<[TaskItem]>(path: "api/tasks")
  /// Attendance per subject, for the attendance widgets.
  private let summary = CachedResource<[SubjectAttendance]>(path: "api/attendance/summary")

  private func refreshReminders(hasClasses: Bool, using app: AppModel) async {
    await LiveSurfaces.requestNotificationsIfUseful(hasClasses: hasClasses)
    async let a: Void = slots.load(api: app.api, cache: app.cache)
    async let b: Void = allTasks.load(api: app.api, cache: app.cache)
    async let c: Void = summary.load(api: app.api, cache: app.cache)
    _ = await (a, b, c)
    if let subjects = summary.value { LiveSurfaces.publishSubjects(subjects.map(WidgetSubject.init)) }
    await LiveSurfaces.scheduleReminders(slots: slots.value ?? [], tasks: allTasks.value ?? [])
  }

  func toggle(_ task: WidgetToday.TaskItem, using app: AppModel) async {
    let done = !completed.contains(task.id)
    if done { completed.insert(task.id) } else { completed.remove(task.id) }
    struct Body: Encodable { let completed: Bool }
    await app.enqueue(method: "PUT", path: "api/tasks/\(task.id)", body: Body(completed: done))
  }

  // MARK: Attendance

  /// The session behind one of today's classes, if the server has made it.
  func session(for item: WidgetToday.ClassItem) -> SessionRecord? {
    day.value?.records.first { $0.slotId == item.id }
  }

  func mark(for item: WidgetToday.ClassItem) -> SessionRecord.Mark? {
    marks[item.id] ?? session(for: item)?.status
  }

  func markClass(_ item: WidgetToday.ClassItem, as status: SessionRecord.Mark, using app: AppModel) async {
    marks[item.id] = status
    if var list = day.value, let i = list.records.firstIndex(where: { $0.slotId == item.id }) {
      list.records[i] = MarkChoice.from(status).applied(to: list.records[i])
      await day.replace(list, cache: app.cache)
    }
    await app.enqueue(
      method: "POST", path: "api/attendance",
      body: TodayMarkBody(subjectId: item.subjectId, slotId: item.id, status: status, date: dayKey)
    )
    await refreshIfSynced(using: app)
  }

  /// Once a mark has reached the server, reload so the margins recount there.
  /// Offline, the queued mark stays on screen and the margins wait.
  private func refreshIfSynced(using app: AppModel) async {
    if app.syncStatus.pending == 0 { await load(using: app) }
  }

  /// Unmarked classes from before today (today's are marked inline above).
  var catchUp: [UnmarkedSession] {
    (unmarked.value ?? []).filter { $0.dayKey < dayKey }
  }

  func resolve(_ session: UnmarkedSession, as choice: MarkChoice, using app: AppModel) async {
    await unmarked.replace((unmarked.value ?? []).filter { $0.id != session.id }, cache: app.cache)
    await app.enqueue(method: "PATCH", path: "api/attendance/\(session.id)", body: choice.patchBody)
    await refreshIfSynced(using: app)
  }
}

extension MarkChoice {
  static func from(_ mark: SessionRecord.Mark) -> MarkChoice {
    switch mark {
    case .present: return .present
    case .late: return .late
    case .absent: return .absent
    case .excused: return .excused
    }
  }
}

struct TodayView: View {
  @Environment(AppModel.self) private var app
  @State private var model = TodayModel()
  @State private var showingCatchUp = false

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(alignment: .leading, spacing: VesporSpace.xxl) {
          header
          if model.showingCachedOffline {
            Banner(tone: .warning, message: "You're offline. This is your last update, and changes will sync when you're back.")
          }
          content
        }
        .padding(.horizontal, VesporSpace.gutter)
        .padding(.bottom, VesporSpace.xxl)
      }
      .background(VesporColor.bg)
      .refreshable { await model.load(using: app) }
      .task { await model.load(using: app) }
      .toolbar(.hidden, for: .navigationBar)
      .navigationDestination(for: TasksRoute.self) { _ in
        TasksView().toolbar(.visible, for: .navigationBar)
      }
      .sheet(isPresented: $showingCatchUp) {
        CatchUpSheet(model: model)
          .presentationDetents([.medium, .large])
      }
    }
  }

  private var header: some View {
    HStack(alignment: .top, spacing: VesporSpace.md) {
      WorkspaceHeading(
        title: "Today",
        subtitle: AppClock.now.formatted(.dateTime.weekday(.wide).day().month(.wide))
      )
      SearchButton()
        .foregroundStyle(VesporColor.ink)
        .background(VesporColor.surface, in: Circle())
        .overlay(Circle().strokeBorder(VesporColor.line))
    }
    .padding(.top, VesporSpace.lg)
  }

  private var greeting: String {
    let hour = Calendar.current.component(.hour, from: AppClock.now)
    let part = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
    if let name = model.firstName { return "\(part), \(name)" }
    return part
  }

  @ViewBuilder private var content: some View {
    switch model.phase {
    case .loading:
      LoadingView(label: "Getting your day ready")
    case let .failed(error):
      Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
        Task { await model.load(using: app) }
      }
    case let .loaded(today):
      agendaCard(today)
      catchUpCard
      loaded(today)
      NavigationLink(value: TasksRoute.all) {
        Label("All tasks", systemImage: "checklist")
          .vesporFont(.body, weight: .bold)
          .foregroundStyle(VesporColor.ink)
          .frame(maxWidth: .infinity, minHeight: 48)
          .background(VesporColor.surface, in: Capsule())
          .overlay(Capsule().strokeBorder(VesporColor.line))
      }
      .buttonStyle(PressScale())
      if today.isEmpty {
        ViewThatFits(in: .horizontal) {
          HStack(spacing: VesporSpace.sm) { quickLinks }
          VStack(spacing: VesporSpace.sm) { quickLinks }
        }
      }
    }
  }

  @ViewBuilder private var quickLinks: some View {
    PillButton(title: "Timetable", systemImage: "calendar", style: .outline, fullWidth: true) {
      app.selectedTab = .plan
    }
    PillButton(title: "Study tools", systemImage: "sparkles", style: .outline, fullWidth: true) {
      app.selectedTab = .study
    }
  }

  private func agendaCard(_ today: WidgetToday) -> some View {
    let now = AppClock.now
    let next = today.date == ClassTime.dayKey(now, calendar: .current) ? today.classes.first { item in
      model.session(for: item)?.sessionStatus != .cancelled &&
        (ClassTime.date(day: today.date, hm: item.endTime, calendar: .current).map { $0 > now } ?? false)
    } : nil
    return Card(tint: VesporColor.mint, bordered: false) {
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        Text(greeting)
          .vesporFont(.callout, weight: .bold)
        if let next {
          VStack(alignment: .leading, spacing: VesporSpace.xs) {
            Text(ClassClock.hasStarted(next.startTime, now: now) ? "In class now" : "Up next")
              .vesporFont(.caption, weight: .bold)
            Text(next.subject).vesporFont(.title, weight: .heavy)
            Label(
              [next.startTime, next.room].compactMap { $0 }.joined(separator: " · "),
              systemImage: "clock"
            )
            .vesporFont(.callout)
          }
        } else {
          Text(today.isEmpty ? "A clear day" : "Your day at a glance")
            .vesporFont(.title, weight: .heavy)
        }
        Divider().overlay(VesporColor.onMint.opacity(0.18))
        ViewThatFits(in: .horizontal) {
          HStack(spacing: VesporSpace.xl) { agendaCounts(today) }
          VStack(alignment: .leading, spacing: VesporSpace.sm) { agendaCounts(today) }
        }
      }
      .foregroundStyle(VesporColor.onMint)
      .padding(VesporSpace.xs)
    }
    .accessibilityElement(children: .combine)
  }

  @ViewBuilder private func agendaCounts(_ today: WidgetToday) -> some View {
    let classes = today.classes.count
    let tasks = today.tasks.filter { !model.completed.contains($0.id) }.count
    Label("\(classes) \(classes == 1 ? "class" : "classes")", systemImage: "calendar")
      .vesporFont(.callout, weight: .bold)
    Label("\(tasks) \(tasks == 1 ? "task" : "tasks") due soon", systemImage: "checklist")
      .vesporFont(.callout, weight: .bold)
  }

  @ViewBuilder private var catchUpCard: some View {
    let count = model.catchUp.count
    if count > 0 {
      Button { showingCatchUp = true } label: {
        Card(tint: VesporColor.butter, bordered: false) {
          HStack(spacing: VesporSpace.md) {
            Image(systemName: "tray.full")
              .font(.title3)
              .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
              Text("\(count) \(count == 1 ? "class" : "classes") to mark")
                .vesporFont(.body, weight: .bold)
              Text("Catch up so your attendance stays accurate.")
                .vesporFont(.callout)
            }
            Spacer(minLength: 0)
            Image(systemName: "chevron.right").accessibilityHidden(true)
          }
          .foregroundStyle(VesporColor.onButter)
        }
      }
      .buttonStyle(PressScale())
      .accessibilityHint("Opens the list of unmarked classes")
    }
  }

  @ViewBuilder private func loaded(_ today: WidgetToday) -> some View {
    if !today.classes.isEmpty {
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        SectionHeader(title: "Classes", trailing: "\(today.classes.count) today")
        ForEach(today.classes) { item in
          VStack(spacing: VesporSpace.sm) {
            ClassRow(
              startTime: item.startTime,
              endTime: item.endTime,
              subject: item.subject,
              room: item.room,
              isNext: item.id == today.upNext(at: AppClock.now)?.id
            )
            if model.session(for: item)?.sessionStatus == .cancelled {
              Chip(text: "Cancelled", systemImage: "slash.circle")
                .frame(maxWidth: .infinity, alignment: .leading)
            } else if ClassClock.hasStarted(item.startTime, now: AppClock.now) {
              AttendanceToggle(subject: item.subject, current: model.mark(for: item)) { status in
                Task { await model.markClass(item, as: status, using: app) }
              }
            }
          }
        }
      }
    }

    if !today.margins.isEmpty {
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        SectionHeader(title: "Attendance")
        Card {
          VStack(alignment: .leading, spacing: VesporSpace.md) {
            ForEach(today.margins) { margin in
              MarginRow(subject: margin.subject, sentence: margin.sentence, state: margin.state)
            }
          }
        }
      }
    }

    if !today.tasks.isEmpty {
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        SectionHeader(title: "Due soon")
        Card {
          VStack(alignment: .leading, spacing: VesporSpace.sm) {
            ForEach(today.tasks) { task in
              TaskRow(
                title: task.title,
                detail: dueText(task),
                isOverdue: task.overdue && !model.completed.contains(task.id),
                isDone: model.completed.contains(task.id)
              ) {
                Task { await model.toggle(task, using: app) }
              }
            }
          }
        }
      }
    }
  }

  private func dueText(_ task: WidgetToday.TaskItem) -> String {
    let time = task.dueAt.formatted(date: .omitted, time: .shortened)
    if task.overdue { return "Was due \(task.dueAt.formatted(.relative(presentation: .named)))" }
    if Calendar.current.isDateInToday(task.dueAt) { return "Due today, \(time)" }
    return "Due \(task.dueAt.formatted(.dateTime.weekday(.abbreviated))), \(time)"
  }
}

/// Navigation value for the all-tasks screen.
enum TasksRoute: Hashable { case all }

/// Present / Absent for a class that has started. The chosen one is filled
/// and labelled, so the state reads without colour.
struct AttendanceToggle: View {
  let subject: String
  let current: SessionRecord.Mark?
  let onMark: (SessionRecord.Mark) -> Void

  var body: some View {
    VStack(alignment: .leading, spacing: VesporSpace.xs) {
      HStack(spacing: VesporSpace.sm) {
        button(.present)
        button(.absent)
      }
      if let current, current == .late || current == .excused {
        Text("Marked \(current.label.lowercased())")
          .vesporFont(.caption)
          .foregroundStyle(VesporColor.inkMuted)
      }
    }
  }

  private func button(_ mark: SessionRecord.Mark) -> some View {
    let selected = current == mark
    return Button { onMark(mark) } label: {
      Label(mark.label, systemImage: selected ? "checkmark.circle.fill" : mark.systemImage)
        .vesporFont(.callout, weight: .bold)
        .frame(maxWidth: .infinity, minHeight: 44)
        .foregroundStyle(foreground(mark, selected))
        .background(background(mark, selected), in: Capsule())
        .overlay(Capsule().strokeBorder(selected ? .clear : VesporColor.line, lineWidth: 1.5))
    }
    .buttonStyle(PressScale())
    .accessibilityLabel("\(subject): \(mark.label)")
    .accessibilityAddTraits(selected ? .isSelected : [])
  }

  private func foreground(_ mark: SessionRecord.Mark, _ selected: Bool) -> Color {
    guard selected else { return VesporColor.ink }
    return mark == .absent ? VesporColor.coral : VesporColor.onMint
  }

  private func background(_ mark: SessionRecord.Mark, _ selected: Bool) -> Color {
    guard selected else { return VesporColor.surface }
    return mark == .absent ? VesporColor.coralTint : VesporColor.mint
  }
}

/// Past unmarked classes, oldest decisions first to hand.
struct CatchUpSheet: View {
  let model: TodayModel
  @Environment(AppModel.self) private var app
  @Environment(\.dismiss) private var dismiss

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: VesporSpace.md) {
          if model.catchUp.isEmpty {
            EmptyState(pose: .celebrating, title: "All caught up", message: "Every past class is marked.")
              .padding(.top, VesporSpace.xl)
          }
          ForEach(model.catchUp) { session in
            Card {
              VStack(alignment: .leading, spacing: VesporSpace.md) {
                VStack(alignment: .leading, spacing: 2) {
                  Text(session.subjectName).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
                  Text(detail(session)).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
                }
                HStack(spacing: VesporSpace.sm) {
                  choice("Present", "checkmark", .present, session)
                  choice("Absent", "xmark", .absent, session)
                  choice("Cancelled", "slash.circle", .cancelled, session)
                }
              }
            }
          }
        }
        .padding(VesporSpace.gutter)
      }
      .background(VesporColor.bg)
      .navigationTitle("Catch up")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } }
      }
    }
  }

  private func detail(_ session: UnmarkedSession) -> String {
    let day = SessionRow.dayText(session.dayKey)
    guard let start = session.startTime, let end = session.endTime else { return day }
    return "\(day), \(start)–\(end)"
  }

  private func choice(_ title: String, _ icon: String, _ mark: MarkChoice, _ session: UnmarkedSession) -> some View {
    Button {
      Task { await model.resolve(session, as: mark, using: app) }
    } label: {
      Label(title, systemImage: icon)
        .labelStyle(.titleAndIcon)
        .vesporFont(.caption, weight: .bold)
        .lineLimit(1)
        .minimumScaleFactor(0.8)
        .frame(maxWidth: .infinity, minHeight: 44)
        .foregroundStyle(VesporColor.ink)
        .overlay(Capsule().strokeBorder(VesporColor.line, lineWidth: 1.5))
    }
    .buttonStyle(PressScale())
    .accessibilityLabel("\(session.subjectName), \(detail(session)): \(title)")
  }
}
