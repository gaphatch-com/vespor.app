import Foundation
import Network
import Observation
import SwiftData

/// App-wide state and dependencies, created once at launch and passed down
/// through the SwiftUI environment (no DI framework — native spec §3).
@MainActor
@Observable
final class AppModel {
  let api: APIClient
  let sync: SyncEngine
  let cache: ResponseCache
  var selectedTab: AppTab = DebugStart.tab
  /// A subject a deep link asked for; the Subjects tab opens it and clears it.
  var openSubjectId: String?
  /// A task reminder was tapped; Today opens the task list and clears it.
  var openTasks = false
  /// Set when any request comes back `launch_gate`; the root swaps to the
  /// "not open yet" screen instead of showing a broken app.
  var launchGateClosed = false
  private(set) var isOnline = true
  private(set) var syncStatus = SyncEngine.Status()
  private(set) var failedWrites: [OutboxSnapshot] = []

  @ObservationIgnored private let monitor = NWPathMonitor()
  @ObservationIgnored private var retryTask: Task<Void, Never>?
  @ObservationIgnored var remindersTask: Task<Void, Never>?
  /// The signed-in account; nil until it is known.
  private(set) var account: String?

  init(api: APIClient, container: ModelContainer) {
    self.api = api
    self.cache = ResponseCache(modelContainer: container)
    self.sync = SyncEngine(
      store: SwiftDataOutboxStore(modelContainer: container),
      transport: APIOutboxTransport(api: api)
    )
    api.beforeRead = { [weak self] in await self?.sendQueuedWrites() }
  }

  static func live() -> AppModel {
    // A store that cannot open (disk full, corrupted) must not stop the app;
    // fall back to memory and lose offline support for this launch only.
    let container = (try? LocalStore.makeContainer()) ?? (try! LocalStore.makeContainer(inMemory: true))
    let provider: TokenProvider
    #if DEBUG
    provider = Config.devSkipAuth ? DevTokenProvider() : ClerkTokenProvider()
    #else
    provider = ClerkTokenProvider()
    #endif
    let model = AppModel(api: APIClient(baseURL: Config.apiBaseURL, tokenProvider: provider), container: container)
    model.startMonitoring()
    return model
  }

  /// Route errors that change the whole app, not just one screen.
  func handle(_ error: Error) {
    if (error as? APIError) == .launchGate { launchGateClosed = true }
  }

  func open(_ link: DeepLink) {
    selectedTab = link.tab
    switch link {
    case let .subject(id): openSubjectId = id
    case .task: openTasks = true
    case .today, .plan: break
    }
  }

  // MARK: Account

  /// Local data belongs to one account. When a different account signs in (or
  /// none is), the cache and the outbox are wiped so nothing leaks across.
  func accountChanged(to key: String?) async {
    let storedKey = "vespor.account"
    account = key
    let previous = UserDefaults.standard.string(forKey: storedKey)
    guard previous != key else { return }
    await cache.wipe()
    await sync.wipe()
    LiveSurfaces.clear()
    FocusTimerStore.clear()
    DeckDraft.clear()
    UserDefaults.standard.removeObject(forKey: TodayView.checklistHiddenKey)
    launchGateClosed = false
    openSubjectId = nil
    openTasks = false
    selectedTab = .today
    UserDefaults.standard.set(key, forKey: storedKey)
    await refreshSync()
  }

  // MARK: Sync

  /// Queue a write. It is sent now if possible, otherwise when the network is
  /// back; the UI has already applied it optimistically.
  func enqueue(method: String, path: String, body: some Encodable) async {
    guard let data = try? APIClient.encoder.encode(body) else { return }
    await sync.enqueue(method: method, path: path, body: data)
    await refreshSync()
  }

  /// `now`: skip the wait left by an earlier failure (back online, reopened).
  func drain(now: Bool = false) async {
    await sync.drain(ignoringBackoff: now)
    await refreshSync()
  }

  private func sendQueuedWrites() async {
    if syncStatus.pending > 0, isOnline { await drain() }
  }

  func refreshSync() async {
    let status = await sync.status()
    if status != syncStatus { syncStatus = status }
    let failed = await sync.failedItems()
    if failed != failedWrites { failedWrites = failed }
    await scheduleRetry()
  }

  /// Without this, a write that failed once waited until the app was reopened.
  private func scheduleRetry() async {
    retryTask?.cancel()
    retryTask = nil
    guard isOnline, let next = await sync.nextAttempt() else { return }
    let wait = max(1, next.timeIntervalSinceNow)
    retryTask = Task { [weak self] in
      try? await Task.sleep(for: .seconds(wait))
      guard !Task.isCancelled else { return }
      // Its own task: refreshSync cancels `retryTask`, which is this one.
      Task { await self?.drain() }
    }
  }

  func retry(_ item: OutboxSnapshot) async {
    await sync.retry(id: item.id)
    await drain()
  }

  func discard(_ item: OutboxSnapshot) async {
    await sync.discard(id: item.id)
    await refreshSync()
  }

  private func startMonitoring() {
    monitor.pathUpdateHandler = { [weak self] path in
      let online = path.status == .satisfied
      Task { @MainActor in
        guard let self else { return }
        let cameBack = online && !self.isOnline
        self.isOnline = online
        if cameBack { await self.drain(now: true) }
      }
    }
    monitor.start(queue: DispatchQueue(label: "vespor.network"))
  }
}

extension OutboxSnapshot {
  /// A human description for the sync list in Me.
  var summary: String {
    if path.hasPrefix("api/tasks") { return "Task update" }
    if path.hasPrefix("api/attendance") { return "Attendance mark" }
    if path.hasPrefix("api/notes") { return "Note" }
    if path.hasPrefix("api/flashcards") { return path.hasSuffix("/review") ? "Flashcard review" : "Flashcard deck" }
    if path.hasPrefix("api/class-slots") { return "Timetable change" }
    if path.hasPrefix("api/schedule") { return "Study block" }
    if path.hasPrefix("api/habits") { return "Habit" }
    if path.hasPrefix("api/study-sessions") { return "Focus session" }
    if path.hasPrefix("api/assessments") { return "Marks" }
    if path.hasPrefix("api/subject-results") || path.hasPrefix("api/subjects") { return "Grade or credits" }
    if path.hasPrefix("api/holidays") { return "Holiday" }
    if path.hasPrefix("api/user/me") { return "Your details" }
    if path.hasPrefix("api/notification-prefs") { return "Notification setting" }
    return "Change"
  }
}
