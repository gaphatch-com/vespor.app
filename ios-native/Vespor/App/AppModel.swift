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
  var selectedTab: AppTab = .today
  /// A subject a deep link asked for; the Subjects tab opens it and clears it.
  var openSubjectId: String?
  /// Set when any request comes back `launch_gate`; the root swaps to the
  /// "not open yet" screen instead of showing a broken app.
  var launchGateClosed = false
  private(set) var isOnline = true
  private(set) var syncStatus = SyncEngine.Status()
  private(set) var failedWrites: [OutboxSnapshot] = []

  @ObservationIgnored private let monitor = NWPathMonitor()

  init(api: APIClient, container: ModelContainer) {
    self.api = api
    self.cache = ResponseCache(modelContainer: container)
    self.sync = SyncEngine(
      store: SwiftDataOutboxStore(modelContainer: container),
      transport: APIOutboxTransport(api: api)
    )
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
    if case let .subject(id) = link { openSubjectId = id }
  }

  // MARK: Account

  /// Local data belongs to one account. When a different account signs in (or
  /// none is), the cache and the outbox are wiped so nothing leaks across.
  func accountChanged(to key: String?) async {
    let storedKey = "vespor.account"
    let previous = UserDefaults.standard.string(forKey: storedKey)
    guard previous != key else { return }
    await cache.wipe()
    await sync.wipe()
    LiveSurfaces.clear()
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

  func drain() async {
    let summary = await sync.drain()
    if summary.sent > 0 || summary.failed > 0 || summary.stopped { await refreshSync() }
  }

  func refreshSync() async {
    syncStatus = await sync.status()
    failedWrites = await sync.failedItems()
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
        if cameBack { await self.drain() }
      }
    }
    monitor.start(queue: DispatchQueue(label: "vespor.network"))
  }
}

extension OutboxSnapshot {
  /// A human description for the sync list in Me.
  var summary: String {
    if path.hasPrefix("api/tasks/") { return "Task update" }
    if path.hasPrefix("api/attendance") { return "Attendance mark" }
    if path.hasPrefix("api/notes") { return "Note" }
    if path.hasPrefix("api/flashcards") { return path.hasSuffix("/review") ? "Flashcard review" : "Flashcard deck" }
    if path.hasPrefix("api/class-slots") { return "Timetable change" }
    if path.hasPrefix("api/schedule") { return "Study block" }
    if path.hasPrefix("api/habits") { return "Habit" }
    if path.hasPrefix("api/study-sessions") { return "Focus session" }
    if path.hasPrefix("api/assessments") { return "Marks" }
    if path.hasPrefix("api/subject-results") || path.hasPrefix("api/subjects") { return "Grade or credits" }
    if path.hasPrefix("api/notification-prefs") { return "Notification setting" }
    return "Change"
  }
}
