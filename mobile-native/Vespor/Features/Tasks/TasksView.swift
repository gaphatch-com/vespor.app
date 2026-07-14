import SwiftUI

struct TasksView: View {
  @Environment(DataStore.self) private var store
  @State private var showingCreate = false

  var body: some View {
    NavigationStack {
      Group {
        switch store.tasksState {
        case .loading:
          ProgressView().tint(.vesporPrimary).frame(maxWidth: .infinity, maxHeight: .infinity)
        case let .failed(message):
          ErrorStateView(message: message) { Task { await store.refreshTasks() } }
        case let .loaded(tasks):
          if tasks.isEmpty {
            EmptyStateView(
              systemImage: "checklist",
              title: "No tasks",
              message: "Track assignments and deadlines here.",
              actionLabel: "Add task"
            ) { showingCreate = true }
          } else {
            list(tasks)
          }
        }
      }
      .vesporBackground()
      .navigationTitle("Tasks")
      .toolbar {
        ToolbarItem(placement: .topBarTrailing) {
          Button { showingCreate = true } label: { Image(systemName: "plus") }
        }
      }
      .sheet(isPresented: $showingCreate) {
        TaskEditorView { title, details, dueAt, priority in
          try await store.createTask(title: title, details: details, dueAt: dueAt, priority: priority, subjectId: nil)
        }
      }
      .task { await store.refreshTasks() }
      .refreshable { await store.refreshTasks() }
    }
  }

  private func list(_ tasks: [TaskItem]) -> some View {
    let open = tasks.filter { !$0.completed }
    let done = tasks.filter { $0.completed }
    return ScrollView {
      LazyVStack(spacing: Metric.gap) {
        if !open.isEmpty {
          SectionHeader(title: "Open (\(open.count))").padding(.horizontal, 4)
          ForEach(open) { row($0) }
        }
        if !done.isEmpty {
          SectionHeader(title: "Completed (\(done.count))").padding(.horizontal, 4).padding(.top, 8)
          ForEach(done) { row($0) }
        }
      }
      .padding(16)
    }
  }

  private func row(_ task: TaskItem) -> some View {
    TaskRow(task: task) { Task { await store.toggleTask(task) } }
      .swipeActions {
        Button(role: .destructive) { Task { await store.deleteTask(task) } } label: {
          Label("Delete", systemImage: "trash")
        }
      }
  }
}

struct TaskRow: View {
  let task: TaskItem
  var onToggle: () -> Void

  var body: some View {
    VesporCard {
      HStack(alignment: .top, spacing: 12) {
        Button(action: onToggle) {
          Image(systemName: task.completed ? "checkmark.circle.fill" : "circle")
            .font(.system(size: 22))
            .foregroundStyle(task.completed ? Color.vesporTertiary : Color.vesporMutedForeground)
        }
        .buttonStyle(.plain)
        VStack(alignment: .leading, spacing: 4) {
          Text(task.title)
            .font(.vesporBody.weight(.medium))
            .foregroundStyle(Color.vesporForeground)
            .strikethrough(task.completed, color: .vesporMutedForeground)
          HStack(spacing: 8) {
            Chip(text: task.priority.label, tint: task.priority.tint)
            if let due = task.dueAt {
              Label(Fmt.dueLabel(due), systemImage: "calendar")
                .font(.vesporCaption)
                .foregroundStyle(
                  due < Date() && !task.completed ? Color.vesporDestructive : Color.vesporMutedForeground
                )
            }
          }
        }
        Spacer()
      }
    }
  }
}

/// Create-task sheet.
struct TaskEditorView: View {
  var onSave: (_ title: String, _ details: String?, _ dueAt: Date?, _ priority: TaskPriority) async throws -> Void

  @Environment(\.dismiss) private var dismiss
  @State private var title = ""
  @State private var details = ""
  @State private var priority: TaskPriority = .medium
  @State private var hasDue = false
  @State private var dueAt = Date().addingTimeInterval(86_400)
  @State private var saving = false
  @State private var error: String?

  var body: some View {
    NavigationStack {
      Form {
        Section("Task") {
          TextField("Title", text: $title)
          TextField("Details (optional)", text: $details, axis: .vertical)
            .lineLimit(1...4)
        }
        Section("Priority") {
          Picker("Priority", selection: $priority) {
            ForEach(TaskPriority.allCases, id: \.self) { Text($0.label).tag($0) }
          }
          .pickerStyle(.segmented)
        }
        Section("Due date") {
          Toggle("Set a due date", isOn: $hasDue)
          if hasDue {
            DatePicker("Due", selection: $dueAt, displayedComponents: [.date, .hourAndMinute])
          }
        }
        if let error {
          Text(error).font(.vesporCaption).foregroundStyle(Color.vesporDestructive)
        }
      }
      .navigationTitle("New task")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
        ToolbarItem(placement: .confirmationAction) {
          Button("Save") { save() }
            .disabled(title.trimmingCharacters(in: .whitespaces).isEmpty || saving)
        }
      }
    }
  }

  private func save() {
    saving = true
    error = nil
    Task {
      do {
        try await onSave(
          title.trimmingCharacters(in: .whitespaces),
          details.trimmingCharacters(in: .whitespaces),
          hasDue ? dueAt : nil,
          priority
        )
        dismiss()
      } catch {
        self.error = error.localizedDescription
        saving = false
      }
    }
  }
}
