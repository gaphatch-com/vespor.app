import Observation
import SwiftUI

/// A subject's id and name, for pickers and labels.
struct SubjectRef: Codable, Equatable, Identifiable, Hashable {
  let id: String
  let name: String
}

@MainActor
@Observable
final class TasksModel {
  let tasks = CachedResource<[TaskItem]>(path: "api/tasks")
  let subjects = CachedResource<[SubjectRef]>(path: "api/subjects")

  /// Tasks made offline carry a local id until the server has created them;
  /// they cannot be edited until then, because the server doesn't know them.
  static let localPrefix = "local-"

  func load(using app: AppModel) async {
    async let subjectsLoad: Void = subjects.load(api: app.api, cache: app.cache)
    await tasks.load(api: app.api, cache: app.cache)
    await subjectsLoad
    if let error = tasks.error { app.handle(error) }
  }

  var open: [TaskItem] { (tasks.value ?? []).filter { !$0.completed } }
  var done: [TaskItem] { (tasks.value ?? []).filter(\.completed) }

  func subjectName(_ id: String?) -> String? {
    guard let id else { return nil }
    return subjects.value?.first { $0.id == id }?.name
  }

  static func isLocal(_ task: TaskItem) -> Bool { task.id.hasPrefix(localPrefix) }

  private func apply(_ op: TaskList.Operation, cache: ResponseCache) async {
    await tasks.replace(TaskList.apply(op, to: tasks.value ?? []), cache: cache)
  }

  func add(_ draft: TaskItem, using app: AppModel) async {
    var task = draft
    task = TaskItem(
      id: Self.localPrefix + UUID().uuidString, subjectId: task.subjectId, title: task.title,
      details: task.details, dueAt: task.dueAt, priority: task.priority, completed: false
    )
    await apply(.add(task), cache: app.cache)
    await app.enqueue(method: "POST", path: "api/tasks", body: TaskWrite(task))
    // Online, the POST has gone through: fetch the real id.
    if app.syncStatus.pending == 0 { await load(using: app) }
  }

  func update(_ task: TaskItem, using app: AppModel) async {
    guard !Self.isLocal(task) else { return }
    await apply(.update(task), cache: app.cache)
    await app.enqueue(method: "PUT", path: "api/tasks/\(task.id)", body: TaskWrite(task))
  }

  func toggle(_ task: TaskItem, using app: AppModel) async {
    guard !Self.isLocal(task) else { return }
    await apply(.toggle(id: task.id), cache: app.cache)
    struct Body: Encodable { let completed: Bool }
    await app.enqueue(method: "PUT", path: "api/tasks/\(task.id)", body: Body(completed: !task.completed))
  }

  func delete(_ task: TaskItem, using app: AppModel) async {
    guard !Self.isLocal(task) else { return }
    await apply(.delete(id: task.id), cache: app.cache)
    struct Empty: Encodable {}
    await app.enqueue(method: "DELETE", path: "api/tasks/\(task.id)", body: Empty())
  }
}

/// All tasks: open ones by due date, then done. Add, edit, complete, delete —
/// every change is applied at once and synced through the outbox.
struct TasksView: View {
  @Environment(AppModel.self) private var app
  @State private var model = TasksModel()
  @State private var editing: EditorTarget?
  @State private var showDone = false

  enum EditorTarget: Identifiable {
    case new
    case edit(TaskItem)
    var id: String {
      switch self {
      case .new: return "new"
      case let .edit(task): return task.id
      }
    }
  }

  var body: some View {
    List {
      if model.tasks.isStale, model.tasks.value != nil {
        Banner(tone: .warning, message: "You're offline. Changes will sync when you're back.")
          .listRowBackground(Color.clear)
          .listRowSeparator(.hidden)
      }
      content
    }
    .listStyle(.insetGrouped)
    .scrollContentBackground(.hidden)
    .background(VesporColor.bg)
    .navigationTitle("Tasks")
    .toolbar {
      ToolbarItem(placement: .primaryAction) {
        Button { editing = .new } label: { Label("Add task", systemImage: "plus") }
      }
    }
    .refreshable { await model.load(using: app) }
    .task { await model.load(using: app) }
    // When queued writes finish (e.g. back online), pick up server ids.
    .onChange(of: app.syncStatus.pending) { old, new in
      if old > 0, new == 0 { Task { await model.load(using: app) } }
    }
    .sheet(item: $editing) { target in
      TaskEditor(task: task(for: target), subjects: model.subjects.value ?? [], isNew: isNew(target)) { saved in
        editing = nil
        Task {
          if isNew(target) { await model.add(saved, using: app) } else { await model.update(saved, using: app) }
        }
      }
    }
  }

  private func isNew(_ target: EditorTarget) -> Bool {
    if case .new = target { return true }
    return false
  }

  private func task(for target: EditorTarget) -> TaskItem {
    switch target {
    case .new:
      return TaskItem(id: "", subjectId: nil, title: "", details: nil, dueAt: nil, priority: .medium, completed: false)
    case let .edit(task):
      return task
    }
  }

  @ViewBuilder private var content: some View {
    if model.tasks.value != nil {
      if model.open.isEmpty && model.done.isEmpty {
        EmptyState(
          pose: .celebrating,
          title: "No tasks yet",
          message: "Add assignments, readings and anything else you need to get done.",
          actionTitle: "Add a task"
        ) { editing = .new }
          .listRowBackground(Color.clear)
      } else {
        Section("To do") {
          if model.open.isEmpty {
            Text("All done. Nice work.").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
          ForEach(model.open) { row($0) }
        }
        if !model.done.isEmpty {
          Section {
            if showDone { ForEach(model.done) { row($0) } }
          } header: {
            Button(showDone ? "Hide done (\(model.done.count))" : "Show done (\(model.done.count))") {
              showDone.toggle()
            }
            .vesporFont(.callout, weight: .bold)
          }
        }
      }
    } else if let error = model.tasks.error {
      Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
        Task { await model.load(using: app) }
      }
      .listRowBackground(Color.clear)
    } else {
      LoadingView(label: "Loading tasks").listRowBackground(Color.clear)
    }
  }

  private func row(_ task: TaskItem) -> some View {
    let local = TasksModel.isLocal(task)
    return TaskRow(
      title: task.title,
      detail: local ? "Waiting to sync" : detail(task),
      isOverdue: task.isOverdue(),
      isDone: task.completed,
      onToggle: local ? nil : { Task { await model.toggle(task, using: app) } }
    )
    .contentShape(Rectangle())
    .onTapGesture { if !local { editing = .edit(task) } }
    .accessibilityAction(named: "Edit") { if !local { editing = .edit(task) } }
    .listRowBackground(VesporColor.surface)
    .swipeActions(edge: .trailing) {
      if !local {
        Button(role: .destructive) { Task { await model.delete(task, using: app) } } label: {
          Label("Delete", systemImage: "trash")
        }
      }
    }
  }

  private func detail(_ task: TaskItem) -> String? {
    var parts: [String] = []
    if let due = task.dueAt {
      let when = Calendar.current.isDateInToday(due)
        ? "today, \(due.formatted(date: .omitted, time: .shortened))"
        : due.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated).hour().minute())
      parts.append(task.isOverdue() ? "Was due \(when)" : "Due \(when)")
    }
    if let name = model.subjectName(task.subjectId) { parts.append(name) }
    if task.priority == .high { parts.append("High priority") }
    return parts.isEmpty ? nil : parts.joined(separator: " · ")
  }
}

/// Add or edit a task.
struct TaskEditor: View {
  let isNew: Bool
  let subjects: [SubjectRef]
  let onSave: (TaskItem) -> Void

  @State private var task: TaskItem
  @State private var hasDue: Bool
  @Environment(\.dismiss) private var dismiss

  init(task: TaskItem, subjects: [SubjectRef], isNew: Bool, onSave: @escaping (TaskItem) -> Void) {
    self.isNew = isNew
    self.subjects = subjects
    self.onSave = onSave
    _task = State(initialValue: task)
    _hasDue = State(initialValue: task.dueAt != nil)
  }

  private var trimmedTitle: String { task.title.trimmingCharacters(in: .whitespacesAndNewlines) }

  var body: some View {
    NavigationStack {
      Form {
        Section {
          TextField("What needs doing?", text: $task.title, axis: .vertical)
            .vesporFont(.body)
          TextField("Details (optional)", text: Binding(
            get: { task.details ?? "" },
            set: { task.details = $0.isEmpty ? nil : $0 }
          ), axis: .vertical)
            .vesporFont(.callout)
            .lineLimit(2...5)
        }
        Section {
          Toggle("Due date", isOn: $hasDue.animation())
            .onChange(of: hasDue) { _, on in
              task.dueAt = on ? (task.dueAt ?? Self.defaultDue()) : nil
            }
          if hasDue {
            DatePicker("Due", selection: Binding(
              get: { task.dueAt ?? Self.defaultDue() },
              set: { task.dueAt = $0 }
            ))
          }
        }
        Section {
          Picker("Subject", selection: $task.subjectId) {
            Text("None").tag(String?.none)
            ForEach(subjects) { Text($0.name).tag(String?.some($0.id)) }
          }
          Picker("Priority", selection: $task.priority) {
            ForEach(TaskItem.Priority.allCases, id: \.self) { Text($0.label).tag($0) }
          }
          .pickerStyle(.segmented)
        }
      }
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationTitle(isNew ? "New task" : "Edit task")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        ToolbarItem(placement: .confirmationAction) {
          Button(isNew ? "Add" : "Save") {
            task.title = trimmedTitle
            onSave(task)
          }
          .disabled(trimmedTitle.isEmpty)
        }
      }
    }
  }

  /// Tomorrow at 9 am: a sensible first guess for a new due date.
  static func defaultDue() -> Date {
    let cal = Calendar.current
    let tomorrow = cal.date(byAdding: .day, value: 1, to: .now) ?? .now
    return cal.date(bySettingHour: 9, minute: 0, second: 0, of: tomorrow) ?? tomorrow
  }
}
