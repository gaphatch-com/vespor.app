import SwiftUI
import Observation

/// Single source of truth for the signed-in user's data. Every screen reads
/// from here instead of fetching on its own, which removes the app's delays:
///
/// - **Instant tab switches** — cached data renders immediately; a silent
///   refresh runs in the background (stale-while-revalidate).
/// - **Instant mutations** — toggles/creates/deletes update the UI first and
///   sync with the server after, reverting only on failure. No more
///   "PUT + refetch the whole list" round-trips before anything moves.
/// - **No duplicate requests** — in-flight loads are deduped per resource, and
///   attendance is cached per subject instead of re-fetched on every appearance.
/// - **Parallel prefetch on sign-in** — user, subjects, tasks, notes, and all
///   attendance load concurrently, so every tab is populated before it's opened.
///
/// Lives for the duration of a signed-in session (owned by MainTabView, so it
/// resets cleanly on sign-out).
@MainActor
@Observable
final class DataStore {
  // MARK: - Cached state (nil = never loaded)

  var user: CurrentUser?
  var subjects: [Subject]?
  var tasks: [TaskItem]?
  var notes: [Note]?
  private(set) var attendanceBySubject: [String: AttendanceResponse] = [:]

  /// Errors are surfaced only when there's no cached data to fall back on —
  /// a failed background refresh keeps showing the stale data instead.
  var subjectsError: String?
  var tasksError: String?
  var notesError: String?
  var attendanceErrors: [String: String] = [:]

  /// Dedupe: resource keys currently being fetched.
  private var inFlight: Set<String> = []

  // MARK: - Prefetch

  /// Fired once on sign-in (and on pull-to-refresh from Home): loads everything
  /// in parallel so every tab is already populated by the time it's opened.
  func prefetchAll() async {
    async let u: Void = refreshUser()
    async let s: Void = refreshSubjects()
    async let t: Void = refreshTasks()
    async let n: Void = refreshNotes()
    _ = await (u, s, t, n)
    await refreshAllAttendance()
  }

  // MARK: - Refresh (network → cache)

  func refreshUser() async {
    guard begin("user") else { return }
    defer { end("user") }
    let fetched: CurrentUser? = try? await APIClient.shared.get("/api/user/me")
    if let fetched { user = fetched }
  }

  func refreshSubjects() async {
    guard begin("subjects") else { return }
    defer { end("subjects") }
    do {
      subjects = try await APIClient.shared.get("/api/subjects")
      subjectsError = nil
    } catch {
      if subjects == nil { subjectsError = error.localizedDescription }
    }
  }

  func refreshTasks() async {
    guard begin("tasks") else { return }
    defer { end("tasks") }
    do {
      tasks = try await APIClient.shared.get("/api/tasks")
      tasksError = nil
    } catch {
      if tasks == nil { tasksError = error.localizedDescription }
    }
  }

  func refreshNotes() async {
    guard begin("notes") else { return }
    defer { end("notes") }
    do {
      notes = try await APIClient.shared.get("/api/notes")
      notesError = nil
    } catch {
      if notes == nil { notesError = error.localizedDescription }
    }
  }

  // MARK: - Attendance (per-subject cache)

  func bunk(for subjectId: String) -> BunkResult? {
    guard let response = attendanceBySubject[subjectId] else { return nil }
    return BunkCalculator.from(records: response.records, threshold: response.threshold)
  }

  /// Stale-while-revalidate: cached data returns instantly with a silent
  /// background refresh; only a cold miss awaits the network.
  func loadAttendance(subjectId: String) async {
    if attendanceBySubject[subjectId] != nil {
      Task { await refreshAttendance(subjectId: subjectId) }
      return
    }
    await refreshAttendance(subjectId: subjectId)
  }

  func refreshAttendance(subjectId: String) async {
    let key = "attendance-\(subjectId)"
    guard begin(key) else { return }
    defer { end(key) }
    do {
      let value: AttendanceResponse = try await APIClient.shared.get(
        "/api/attendance", query: ["subjectId": subjectId]
      )
      attendanceBySubject[subjectId] = value
      attendanceErrors[subjectId] = nil
    } catch {
      if attendanceBySubject[subjectId] == nil {
        attendanceErrors[subjectId] = error.localizedDescription
      }
    }
  }

  /// All subjects' attendance in parallel (subject counts are small, so this
  /// finishes in roughly one request's latency instead of N).
  func refreshAllAttendance() async {
    guard let subjects, !subjects.isEmpty else { return }
    await withTaskGroup(of: Void.self) { group in
      for subject in subjects {
        group.addTask { await self.refreshAttendance(subjectId: subject.id) }
      }
    }
  }

  // MARK: - Subjects: mutations

  @discardableResult
  func createSubject(name: String, code: String?, creditHours: Int?, color: String?) async throws -> Subject {
    struct Body: Encodable {
      var name: String
      var code: String?
      var creditHours: Int?
      var color: String?
    }
    let created: Subject = try await APIClient.shared.post(
      "/api/subjects",
      body: Body(name: name, code: code?.isEmpty == true ? nil : code, creditHours: creditHours, color: color)
    )
    subjects = [created] + (subjects ?? []) // newest-first, matches the API ordering
    return created
  }

  func deleteSubject(_ subject: Subject) async {
    let previous = subjects
    subjects = subjects?.filter { $0.id != subject.id } // instant
    attendanceBySubject[subject.id] = nil
    do {
      try await APIClient.shared.delete("/api/subjects/\(subject.id)")
    } catch {
      subjects = previous // revert on failure
    }
  }

  // MARK: - Tasks: mutations

  @discardableResult
  func createTask(title: String, details: String?, dueAt: Date?, priority: TaskPriority, subjectId: String?) async throws -> TaskItem {
    struct Body: Encodable {
      var title: String
      var details: String?
      var dueAt: String?
      var priority: String
      var subjectId: String?
    }
    let created: TaskItem = try await APIClient.shared.post(
      "/api/tasks",
      body: Body(
        title: title,
        details: details?.isEmpty == true ? nil : details,
        dueAt: dueAt.map { ISO8601DateFormatter().string(from: $0) },
        priority: priority.rawValue,
        subjectId: subjectId
      )
    )
    tasks = [created] + (tasks ?? [])
    return created
  }

  /// Optimistic: the checkbox flips instantly; the PUT syncs after (and the
  /// row reverts if the server rejects it).
  func toggleTask(_ task: TaskItem) async {
    struct Body: Encodable { var completed: Bool }
    let target = !task.completed
    mutateTask(id: task.id) { $0.completed = target }
    do {
      let updated: TaskItem = try await APIClient.shared.put("/api/tasks/\(task.id)", body: Body(completed: target))
      mutateTask(id: task.id) { $0 = updated }
    } catch {
      mutateTask(id: task.id) { $0.completed = task.completed } // revert
    }
  }

  func deleteTask(_ task: TaskItem) async {
    let previous = tasks
    tasks = tasks?.filter { $0.id != task.id } // instant
    do {
      try await APIClient.shared.delete("/api/tasks/\(task.id)")
    } catch {
      tasks = previous
    }
  }

  private func mutateTask(id: String, _ mutate: (inout TaskItem) -> Void) {
    guard var list = tasks, let index = list.firstIndex(where: { $0.id == id }) else { return }
    mutate(&list[index])
    tasks = list
  }

  // MARK: - Notes: mutations

  @discardableResult
  func createNote(title: String, subjectId: String?) async throws -> Note {
    struct Body: Encodable {
      var title: String
      var subjectId: String?
    }
    let created: Note = try await APIClient.shared.post(
      "/api/notes", body: Body(title: title, subjectId: subjectId)
    )
    notes = [created] + (notes ?? [])
    return created
  }

  func deleteNote(_ note: Note) async {
    let previous = notes
    notes = notes?.filter { $0.id != note.id } // instant
    do {
      try await APIClient.shared.delete("/api/notes/\(note.id)")
    } catch {
      notes = previous
    }
  }

  // MARK: - Attendance: mutations

  /// Merges the new record into the cache immediately (the ring/verdict update
  /// without waiting), then re-syncs in the background for canonical ordering.
  func markAttendance(subjectId: String, status: AttendanceStatus, on date: Date = Date()) async throws {
    struct Body: Encodable {
      var subjectId: String
      var status: String
      var date: String
    }
    let record: AttendanceRecord = try await APIClient.shared.post(
      "/api/attendance",
      body: Body(subjectId: subjectId, status: status.rawValue, date: Fmt.ymdString(date))
    )
    var current = attendanceBySubject[subjectId] ?? AttendanceResponse(records: [], threshold: 75)
    current.records.removeAll { $0.id == record.id } // server may update an existing day
    current.records.insert(record, at: 0)
    attendanceBySubject[subjectId] = current
    Task { await refreshAttendance(subjectId: subjectId) }
  }

  // MARK: - In-flight dedupe

  private func begin(_ key: String) -> Bool {
    guard !inFlight.contains(key) else { return false }
    inFlight.insert(key)
    return true
  }

  private func end(_ key: String) {
    inFlight.remove(key)
  }

  // MARK: - Overview convenience

  /// Attendance tab: ensure subjects are loaded, then refresh every subject's
  /// attendance so the per-subject bunk verdicts are ready to render.
  func refreshOverview() async {
    await refreshSubjects()
    await refreshAllAttendance()
  }
}

// MARK: - LoadState projections
//
// The views render with the shared `LoadState` enum (loading / loaded / failed).
// DataStore stores each resource as `value?` + `error?`; these computed
// projections adapt that to the enum the views already switch on, so wiring a
// screen to the store is a near drop-in for its old view model.

extension DataStore {
  var subjectsState: LoadState<[Subject]> {
    if let subjects { return .loaded(subjects) }
    if let subjectsError { return .failed(subjectsError) }
    return .loading
  }

  var tasksState: LoadState<[TaskItem]> {
    if let tasks { return .loaded(tasks) }
    if let tasksError { return .failed(tasksError) }
    return .loading
  }

  var notesState: LoadState<[Note]> {
    if let notes { return .loaded(notes) }
    if let notesError { return .failed(notesError) }
    return .loading
  }

  func attendanceState(for subjectId: String) -> LoadState<AttendanceResponse> {
    if let value = attendanceBySubject[subjectId] { return .loaded(value) }
    if let error = attendanceErrors[subjectId] { return .failed(error) }
    return .loading
  }

  /// The dashboard needs subjects and tasks. Show data as soon as either has
  /// loaded; only fail on a cold miss where nothing loaded and something errored.
  var dashboardState: LoadState<Bool> {
    if subjects != nil || tasks != nil { return .loaded(true) }
    if let error = subjectsError ?? tasksError { return .failed(error) }
    return .loading
  }

  var openTasks: [TaskItem] {
    (tasks ?? [])
      .filter { !$0.completed }
      .sorted { ($0.dueAt ?? .distantFuture) < ($1.dueAt ?? .distantFuture) }
  }

  var dueSoon: [TaskItem] { Array(openTasks.prefix(4)) }
}
