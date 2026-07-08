import SwiftUI
import Observation

@MainActor
@Observable
final class TasksViewModel {
  var state: LoadState<[TaskItem]> = .loading

  struct CreateBody: Encodable {
    var title: String
    var details: String?
    var dueAt: String?
    var priority: String
    var subjectId: String?
  }

  struct ToggleBody: Encodable {
    var completed: Bool
  }

  func load() async {
    state = .loading
    do {
      let tasks: [TaskItem] = try await APIClient.shared.get("/api/tasks")
      state = .loaded(tasks)
    } catch {
      state = .failed(error.localizedDescription)
    }
  }

  func toggle(_ task: TaskItem) async {
    // PUT /api/tasks/[id] doubles as the toggle endpoint.
    do {
      let _: TaskItem = try await APIClient.shared.put(
        "/api/tasks/\(task.id)", body: ToggleBody(completed: !task.completed)
      )
      await load()
    } catch {
      await load()
    }
  }

  @discardableResult
  func create(title: String, details: String?, dueAt: Date?, priority: TaskPriority, subjectId: String?) async throws -> TaskItem {
    let body = CreateBody(
      title: title,
      details: details?.isEmpty == true ? nil : details,
      dueAt: dueAt.map { ISO8601DateFormatter().string(from: $0) },
      priority: priority.rawValue,
      subjectId: subjectId
    )
    let created: TaskItem = try await APIClient.shared.post("/api/tasks", body: body)
    await load()
    return created
  }

  func delete(_ task: TaskItem) async {
    do {
      try await APIClient.shared.delete("/api/tasks/\(task.id)")
      await load()
    } catch {
      await load()
    }
  }
}
