import Observation
import SwiftUI
import UserNotifications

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
  private var lastLoaded: Date?
  /// Counts edits made here, so a refresh that started before one keeps it.
  private var edits = 0
  /// The saved day on screen is not today: its classes must not be shown as
  /// today's or marked, only its tasks still make sense.
  private(set) var isOldDay = false
  private var dayKey = DayKey.today()

  init() {
    day = Self.dayResource(DayKey.today())
  }

  private static func dayResource(_ key: String) -> CachedResource<SessionRecordList> {
    CachedResource(path: "api/attendance/day", query: ["date": key])
  }

  /// Back in the foreground: refresh unless that just happened.
  func refreshIfNeeded(using app: AppModel) async {
    if let lastLoaded, Date.now.timeIntervalSince(lastLoaded) < 30, dayKey == DayKey.today() { return }
    await load(using: app)
  }

  func load(using app: AppModel) async {
    // A new day: yesterday's marks and sessions no longer apply.
    let today = DayKey.today()
    if today != dayKey {
      dayKey = today
      day = Self.dayResource(today)
      marks = [:]
      if case let .loaded(old) = phase { isOldDay = old.date != today }
    }
    let editsAtStart = edits

    // Cache first: the screen is never blank if we have ever loaded it.
    if case .loading = phase, let cached = await app.cache.get(Self.path),
       let widget = try? APIClient.decoder.decode(WidgetToday.self, from: cached.data) {
      etag = cached.etag
      isOldDay = widget.date != today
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
      isOldDay = false
      lastLoaded = .now
      if edits == editsAtStart, app.syncStatus.pending == 0 {
        // The server has everything, so its answer replaces the local marks;
        // otherwise a change made on another screen would never show here.
        completed = []
        marks = [:]
      }
      if case let .loaded(widget) = phase {
        LiveSurfaces.publish(widget)
        Task { await refreshReminders(hasClasses: !widget.classes.isEmpty, using: app) }
      }
      showingCachedOffline = false
      if let name = await me?.name?.split(separator: " ").first { firstName = String(name) }
    } catch {
      // Abandoned, not failed: keep whatever is on screen as it was.
      if (error as? APIError) == .cancelled || error is CancellationError {
        _ = await (dayLoad, unmarkedLoad)
        return
      }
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

  /// Attendance per subject, for the attendance widgets.
  private let summary = CachedResource<[SubjectAttendance]>(path: "api/attendance/summary")

  /// The full figures for a margin. The payload names subjects without an id,
  /// so a name two subjects share gets the plain row instead of a guess.
  func attendance(named name: String) -> SubjectAttendance? {
    let matches = (summary.value ?? []).filter { $0.subjectName == name }
    return matches.count == 1 ? matches[0] : nil
  }

  private func refreshReminders(hasClasses: Bool, using app: AppModel) async {
    await LiveSurfaces.requestNotificationsIfUseful(hasClasses: hasClasses)
    async let reminders: Void = app.rescheduleReminders()
    await summary.load(api: app.api, cache: app.cache)
    if let subjects = summary.value { LiveSurfaces.publishSubjects(subjects.map(WidgetSubject.init)) }
    await reminders
  }

  func toggle(_ task: WidgetToday.TaskItem, using app: AppModel) async {
    edits += 1
    let done = !completed.contains(task.id)
    if done { completed.insert(task.id) } else { completed.remove(task.id) }
    struct Body: Encodable { let completed: Bool }
    await app.enqueue(method: "PUT", path: "api/tasks/\(task.id)", body: Body(completed: done))
    app.remindersChanged()
  }

  /// The day the server says the classes on screen belong to.
  private var loadedDate: String? {
    if case let .loaded(widget) = phase { return widget.date }
    return nil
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
    edits += 1
    marks[item.id] = status
    if var list = day.value, let i = list.records.firstIndex(where: { $0.slotId == item.id }) {
      list.records[i] = MarkChoice.from(status).applied(to: list.records[i])
      await day.replace(list, cache: app.cache)
    }
    await app.enqueue(
      method: "POST", path: "api/attendance",
      body: TodayMarkBody(subjectId: item.subjectId, slotId: item.id, status: status, date: loadedDate ?? dayKey)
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

/// The day as a line through time: what is on now, what is left, what to
/// hand in, and where that leaves attendance.
struct TodayView: View {
  @Environment(AppModel.self) private var app
  @Environment(\.scenePhase) private var scenePhase
  static let checklistHiddenKey = "vespor.checklistHidden"

  @State private var model = TodayModel()
  @State private var cards = TodayCardsModel()
  @AppStorage(checklistHiddenKey) private var checklistHidden = false
  @State private var showFocus = false
  @State private var showingCatchUp = false
  @State private var path: [TasksRoute] = []

  var body: some View {
    NavigationStack(path: $path) {
      Page {
        header
        if model.showingCachedOffline { StaleBanner(error: .offline) }
        // Redraw each minute, so "now" moves along the line by itself.
        TimelineView(.everyMinute) { _ in
          VStack(alignment: .leading, spacing: VesporSpace.xxl) { content }
        }
      }
      .refreshable {
        async let c: Void = cards.load(using: app)
        await model.load(using: app)
        await c
      }
      .task {
        openRequestedTasks()
        await model.load(using: app)
        await cards.load(using: app)
      }
      .onChange(of: scenePhase) { _, phase in
        if phase == .active { Task { await model.refreshIfNeeded(using: app) } }
      }
      .onChange(of: app.openTasks) { _, _ in openRequestedTasks() }
      .toolbar(.hidden, for: .navigationBar)
      .navigationDestination(for: TasksRoute.self) { route in
        Group {
          switch route {
          case .all: TasksView()
          case .exams: ExamsView()
          }
        }
        .toolbar(.visible, for: .navigationBar)
      }
      .sheet(isPresented: $showFocus, onDismiss: { Task { await cards.load(using: app) } }) { FocusSheet() }
      .sheet(isPresented: $showingCatchUp) {
        CatchUpSheet(model: model).presentationDetents([.medium, .large])
      }
    }
  }

  private func openRequestedTasks() {
    guard app.openTasks else { return }
    app.openTasks = false
    path = [.all]
  }

  private var header: some View {
    HStack(alignment: .top, spacing: VesporSpace.md) {
      WorkspaceHeading(
        title: AppClock.now.formatted(.dateTime.weekday(.wide)),
        subtitle: AppClock.now.formatted(.dateTime.day().month(.wide))
      )
      SearchButton()
        .foregroundStyle(VesporColor.ink)
        .background(VesporColor.raised, in: Circle())
    }
  }

  @ViewBuilder private var content: some View {
    switch model.phase {
    case .loading:
      LoadingView(label: "Getting your day ready")
    case let .failed(error):
      Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
        Task { await model.load(using: app) }
      }
    case let .loaded(saved):
      let today = model.isOldDay ? saved.withoutClasses : saved
      if model.isOldDay {
        Banner(tone: .info, message: "Today's classes appear once Vespor has refreshed.")
      }
      summary(today)
      checklist
      catchUp
      if !today.classes.isEmpty { classes(today) }
      if let exam = cards.nextExam {
        NavigationLink(value: TasksRoute.exams) {
          ExamCard(exam: exam, subject: cards.dates.subjectName(exam.subjectId))
        }
        .buttonStyle(PressScale())
        .accessibilityHint("Opens your exams")
      }
      due(today)
      if !today.margins.isEmpty { attendance(today) }
      glance
    }
  }

  @ViewBuilder private var checklist: some View {
    if !checklistHidden, let list = cards.checklist, !list.isComplete {
      ChecklistCard(list: list, onStep: open) { withAnimation(VesporMotion.tap) { checklistHidden = true } }
    }
  }

  private func open(_ step: SetupChecklist.Step) {
    switch step {
    case .subjects: app.selectedTab = .subjects
    case .timetable: app.selectedTab = .plan
    case .task: path = [.all]
    case .exam: path = [.exams]
    case .reminders:
      Task {
        let granted = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])
        // Already refused once: iOS won't ask again, so go where it can be changed.
        if granted != true { app.selectedTab = .me }
        await PushToken.registerIfAuthorized()
        await app.rescheduleReminders()
        await cards.load(using: app)
      }
    }
  }

  /// Two small figures: habits today and focus this week.
  @ViewBuilder private var glance: some View {
    VStack(alignment: .leading, spacing: VesporSpace.md) {
      SectionHeader(title: "Keeping up")
      HStack(spacing: VesporSpace.md) {
        Button { app.selectedTab = .plan } label: {
          if let habits = cards.habitsToday {
            GlanceTile(
              value: "\(habits.done) of \(habits.planned)", caption: habits.planned == 1 ? "habit today" : "habits today",
              systemImage: "repeat", progress: Double(habits.done) / Double(habits.planned)
            )
          } else {
            GlanceTile(value: "None", caption: "habits yet", systemImage: "repeat")
          }
        }
        Button { showFocus = true } label: {
          GlanceTile(value: StudyStats.text(cards.focusThisWeek), caption: "focus this week", systemImage: "timer")
        }
        .accessibilityHint("Opens the focus timer")
      }
      .fixedSize(horizontal: false, vertical: true)
      .buttonStyle(PressScale())
    }
  }

  // MARK: Summary

  /// One sentence for the whole day, in place of a card of counters.
  private func summary(_ today: WidgetToday) -> some View {
    Text(DaySentence.text(
      classes: today.classes.filter { model.session(for: $0)?.sessionStatus != .cancelled },
      tasksDue: today.tasks.filter { !model.completed.contains($0.id) && !$0.overdue }.count,
      overdue: today.tasks.filter { !model.completed.contains($0.id) && $0.overdue }.count,
      firstName: model.firstName, now: AppClock.now
    ))
    .vesporFont(.title)
    .foregroundStyle(VesporColor.ink)
    .fixedSize(horizontal: false, vertical: true)
    .opacity(model.isOldDay ? 0 : 1)
    .frame(height: model.isOldDay ? 0 : nil)
    .accessibilityHidden(model.isOldDay)
  }

  @ViewBuilder private var catchUp: some View {
    let count = model.catchUp.count
    if count > 0 {
      Button { showingCatchUp = true } label: {
        NavRow(
          title: "\(count) past \(count == 1 ? "class" : "classes") to mark", systemImage: "tray.full",
          detail: "Your percentage leaves them out until you do."
        )
        .padding(VesporSpace.lg)
        .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous))
      }
      .buttonStyle(PressScale())
      .accessibilityHint("Opens the list of unmarked classes")
    }
  }

  // MARK: Classes

  private func classes(_ today: WidgetToday) -> some View {
    VStack(alignment: .leading, spacing: VesporSpace.xl) {
      SectionHeader(title: "Classes")
      VStack(spacing: 0) {
        ForEach(Array(today.classes.enumerated()), id: \.element.id) { i, item in
          let cancelled = model.session(for: item)?.sessionStatus == .cancelled
          let moment = DayMoment.of(start: item.startTime, end: item.endTime)
          TimelineStop(
            start: item.startTime, end: item.endTime, moment: cancelled && moment == .now ? .past : moment,
            isFirst: i == 0, isLast: i == today.classes.count - 1
          ) {
            VStack(alignment: .leading, spacing: VesporSpace.md) {
              VStack(alignment: .leading, spacing: 2) {
                Text(item.subject)
                  .vesporFont(moment == .now ? .title : .heading)
                  .strikethrough(cancelled)
                  .foregroundStyle(cancelled ? VesporColor.inkMuted : VesporColor.ink)
                if cancelled {
                  Text("Cancelled").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
                } else if moment == .now {
                  Text([item.room, "until \(item.endTime)"].compactMap { $0 }.joined(separator: ", "))
                    .vesporFont(.callout).foregroundStyle(VesporColor.accent)
                } else if let room = item.room {
                  Text(room).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
                }
              }
              .accessibilityElement(children: .combine)
              .accessibilityLabel(
                "\(moment == .now ? "Now. " : "")\(item.subject), \(item.startTime) to \(item.endTime)\(item.room.map { ", \($0)" } ?? "")\(cancelled ? ", cancelled" : "")"
              )
              if !cancelled, moment == .now || moment == .past {
                AttendanceToggle(subject: item.subject, current: model.mark(for: item)) { status in
                  Task { await model.markClass(item, as: status, using: app) }
                }
              }
            }
          }
        }
      }
    }
  }

  // MARK: Due

  private func due(_ today: WidgetToday) -> some View {
    VStack(alignment: .leading, spacing: VesporSpace.xs) {
      NavigationLink(value: TasksRoute.all) {
        HStack {
          SectionHeader(title: "Due")
          Text("All tasks").vesporFont(.callout, weight: .bold)
          Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).accessibilityHidden(true)
        }
        .foregroundStyle(VesporColor.inkMuted)
        .frame(minHeight: 44)
        .contentShape(Rectangle())
      }
      .buttonStyle(PressScale())
      if today.tasks.isEmpty {
        Text("Nothing due in the next day.").vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
      } else {
        Rows(data: today.tasks, spacing: VesporSpace.sm) { task in
          let done = model.completed.contains(task.id)
          TaskRow(title: task.title, detail: dueText(task), isOverdue: task.overdue && !done, isDone: done) {
            Task { await model.toggle(task, using: app) }
          }
        }
      }
    }
  }

  // MARK: Attendance

  private func attendance(_ today: WidgetToday) -> some View {
    VStack(alignment: .leading, spacing: VesporSpace.xs) {
      SectionHeader(title: "Can you skip?")
      let margins = today.margins.enumerated().map { IndexedMargin(id: $0.offset, margin: $0.element) }
      Rows(data: margins, spacing: VesporSpace.md) { item in
        if let subject = model.attendance(named: item.margin.subject) {
          Button { app.open(.subject(subject.id)) } label: {
            AttendanceLine(
              name: subject.subjectName, percentage: subject.percentage, required: subject.threshold,
              state: subject.state, sentence: subject.margin
            )
          }
          .buttonStyle(PressScale())
        } else {
          MarginRow(subject: item.margin.subject, sentence: item.margin.sentence, state: item.margin.state)
        }
      }
    }
  }

  private struct IndexedMargin: Identifiable {
    let id: Int
    let margin: WidgetToday.Margin
  }

  private func dueText(_ task: WidgetToday.TaskItem) -> String {
    let time = task.dueAt.formatted(date: .omitted, time: .shortened)
    if task.overdue { return "Was due \(task.dueAt.formatted(.relative(presentation: .named)))" }
    if Calendar.current.isDateInToday(task.dueAt) { return "Due today, \(time)" }
    return "Due \(task.dueAt.formatted(.dateTime.weekday(.abbreviated))), \(time)"
  }
}

/// The day in one sentence, pure so its wording is tested.
enum DaySentence {
  static func text(classes: [WidgetToday.ClassItem], tasksDue: Int, overdue: Int = 0, firstName: String?, now: Date) -> String {
    let left = classes.filter { !ClassClock.hasStarted($0.endTime, now: now) }
    let who = firstName.map { ", \($0)" } ?? ""
    var due = tasksDue == 0 ? "" : tasksDue == 1 ? " One task is due." : " \(tasksDue) tasks are due."
    if overdue > 0 { due += overdue == 1 ? " One task is overdue." : " \(overdue) tasks are overdue." }
    if classes.isEmpty { return "No classes today\(who)." + due }
    guard let next = left.first else { return "That's all your classes\(who)." + due }
    if ClassClock.hasStarted(next.startTime, now: now) {
      return left.count == 1
        ? "\(next.subject) is your last class today." + due
        : "\(next.subject) now, then \(left.count - 1) more." + due
    }
    let count = left.count == 1 ? "One class" : "\(left.count) classes"
    return "\(count) \(left.count == classes.count ? "today" : "left"), next at \(next.startTime)." + due
  }
}

/// Navigation value for the all-tasks screen.
enum TasksRoute: Hashable { case all, exams }

/// Present or absent for a class that has started. Once marked it folds to
/// one line, so a finished class stops asking.
struct AttendanceToggle: View {
  let subject: String
  let current: SessionRecord.Mark?
  let onMark: (SessionRecord.Mark) -> Void
  @State private var changing = false

  var body: some View {
    if let current, !changing {
      Button { changing = true } label: {
        HStack(spacing: VesporSpace.sm) {
          Image(systemName: current == .absent ? "xmark.circle.fill" : "checkmark.circle.fill")
          Text(current.label).vesporFont(.callout, weight: .bold)
          Text("Change").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
        }
        .foregroundStyle(current == .absent ? VesporColor.critical : VesporColor.safe)
        .frame(minHeight: 44)
        .contentShape(Rectangle())
      }
      .buttonStyle(PressScale())
      .accessibilityLabel("\(subject): marked \(current.label)")
      .accessibilityHint("Changes the mark")
    } else {
      HStack(spacing: VesporSpace.sm) {
        button(.present)
        button(.absent)
      }
      .sensoryFeedback(.success, trigger: current)
    }
  }

  private func button(_ mark: SessionRecord.Mark) -> some View {
    Button {
      withAnimation(VesporMotion.tap) { changing = false }
      onMark(mark)
    } label: {
      Label(mark.label, systemImage: mark.systemImage)
        .vesporFont(.callout, weight: .bold)
        .frame(maxWidth: .infinity, minHeight: 44)
        .foregroundStyle(VesporColor.ink)
        .background(VesporColor.raised, in: Capsule())
    }
    .buttonStyle(PressScale())
    .accessibilityLabel("\(subject): \(mark.label)")
    .accessibilityAddTraits(current == mark ? .isSelected : [])
  }
}

private extension WidgetToday {
  /// A saved payload from another day: that day's classes don't apply.
  var withoutClasses: WidgetToday {
    WidgetToday(date: date, nextClass: nil, classes: [], margins: margins, tasks: tasks)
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
            EmptyState(title: "All caught up", message: "Every past class is marked.")
              .padding(.top, VesporSpace.xl)
          }
          Rows(data: model.catchUp) { session in
            Group {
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
        .background(VesporColor.raised, in: Capsule())
    }
    .buttonStyle(PressScale())
    .accessibilityLabel("\(session.subjectName), \(detail(session)): \(title)")
  }
}
