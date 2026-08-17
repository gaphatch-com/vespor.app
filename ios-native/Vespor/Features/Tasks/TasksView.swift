import SwiftUI

/// Tasks — open first (server sorts completed asc, dueAt asc), overdue flagged
/// client-side. Create/complete/delete.
struct TasksView: View {
  @State private var tasks: [TaskItem] = []
  @State private var subjects: [Subject] = []
  @State private var loading = true
  @State private var errorMessage: String?
  @State private var showingCreate = false

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: 10) {
          if let errorMessage {
            ErrorBanner(message: errorMessage) {
              Task { await load() }
            }
          }

          let open = tasks.filter { !$0.completed }
          let done = tasks.filter(\.completed)

          if tasks.isEmpty {
            Text("No tasks yet.")
              .font(.vesporCaption)
              .foregroundStyle(Color.vesporMutedForeground)
              .padding(.top, 24)
          }

          ForEach(open) { task in
            TaskRow(task: task, subjectName: subjectName(for: task)) {
              Task { await toggle(task) }
            } onDelete: {
              Task { await deleteTask(task) }
            }
          }

          if !done.isEmpty {
            Text("DONE")
              .font(.vesporLabelMono())
              .foregroundStyle(Color.vesporMutedForeground)
              .frame(maxWidth: .infinity, alignment: .leading)
              .padding(.top, 12)
            ForEach(done) { task in
              TaskRow(task: task, subjectName: subjectName(for: task)) {
                Task { await toggle(task) }
              } onDelete: {
                Task { await deleteTask(task) }
              }
            }
          }
        }
        .padding(16)
      }
      .vesporBackground()
      .navigationTitle("Tasks")
      .toolbar {
        ToolbarItem(placement: .topBarTrailing) {
          Button {
            showingCreate = true
          } label: {
            Image(systemName: "plus")
          }
          .tint(.vesporPrimary)
        }
      }
      .sheet(isPresented: $showingCreate) {
        CreateTaskSheet(subjects: subjects) {
          Task { await load() }
        }
      }
      .refreshable { await load() }
    }
    .task { await load() }
  }

  private func load() async {
    loading = true
    defer { loading = false }
    do {
      async let tasksTask: [TaskItem] = APIClient.shared.get("api/tasks")
      async let subjectsTask: [Subject] = APIClient.shared.get("api/subjects")
      (tasks, subjects) = try await (tasksTask, subjectsTask)
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func subjectName(for task: TaskItem) -> String? {
    guard let subjectId = task.subjectId else { return nil }
    return subjects.first(where: { $0.id == subjectId })?.name
  }

  private func toggle(_ task: TaskItem) async {
    do {
      // tasks/[id] implements PUT, not PATCH — the wrong verb is a 405.
      let _: TaskItem = try await APIClient.shared.put(
        "api/tasks/\(task.id)",
        body: TaskPatch(completed: !task.completed, title: nil, details: nil, dueAt: nil, priority: nil)
      )
      await load()
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func deleteTask(_ task: TaskItem) async {
    do {
      try await APIClient.shared.delete("api/tasks/\(task.id)")
      await load()
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

// MARK: - Row

private struct TaskRow: View {
  let task: TaskItem
  let subjectName: String?
  let onToggle: () -> Void
  let onDelete: () -> Void

  var body: some View {
    HStack(spacing: 10) {
      Button(action: onToggle) {
        Image(systemName: task.completed ? "checkmark.circle.fill" : "circle")
          .font(.system(size: 20))
          .foregroundStyle(task.completed ? Color.vesporTertiary : Color.vesporBorder)
      }
      .buttonStyle(.plain)
      VStack(alignment: .leading, spacing: 2) {
        Text(task.title)
          .font(.vesporBody)
          .foregroundStyle(Color.vesporForeground)
          .strikethrough(task.completed)
        HStack(spacing: 8) {
          if let dueAt = task.dueAt {
            Text(dueAt.formatted(date: .abbreviated, time: .omitted))
              .font(.vesporLabelMono(10))
              .foregroundStyle(task.overdue ? Color.vesporDestructive : Color.vesporMutedForeground)
          }
          if task.overdue {
            Text("OVERDUE")
              .font(.vesporLabelMono(10))
              .foregroundStyle(Color.vesporDestructive)
          }
          if let priority = task.priority {
            Text(priority)
              .font(.vesporLabelMono(10))
              .foregroundStyle(Color.vesporMutedForeground)
          }
          if let subjectName {
            Text(subjectName)
              .font(.vesporLabelMono(10))
              .foregroundStyle(Color.vesporMutedForeground)
          }
        }
      }
      Spacer()
      Button(action: onDelete) {
        Image(systemName: "trash")
          .font(.system(size: 13))
          .foregroundStyle(Color.vesporMutedForeground)
      }
      .buttonStyle(.plain)
    }
    .padding(12)
    .background(Color.vesporCard)
    .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
    .overlay(
      RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
        .stroke(Color.vesporBorder, lineWidth: 1)
    )
  }
}

// MARK: - Create sheet

private struct CreateTaskSheet: View {
  let subjects: [Subject]
  let onSaved: () -> Void
  @Environment(\.dismiss) private var dismiss
  @State private var title = ""
  @State private var details = ""
  @State private var priority = "MEDIUM"
  @State private var subjectId: String?
  @State private var hasDue = false
  @State private var dueDate = Date()
  @State private var errorMessage: String?
  @State private var saving = false

  var body: some View {
    NavigationStack {
      Form {
        Section("Task") {
          TextField("Title", text: $title)
          TextField("Details (optional)", text: $details, axis: .vertical)
            .lineLimit(3...6)
          Picker("Priority", selection: $priority) {
            Text("Low").tag("LOW")
            Text("Medium").tag("MEDIUM")
            Text("High").tag("HIGH")
          }
          Picker("Subject", selection: Binding(
            get: { subjectId ?? "" },
            set: { subjectId = $0.isEmpty ? nil : $0 }
          )) {
            Text("None").tag("")
            ForEach(subjects) { s in Text(s.name).tag(s.id) }
          }
          Toggle("Due date", isOn: $hasDue)
          if hasDue {
            DatePicker("Due", selection: $dueDate)
          }
        }
        if let errorMessage {
          Text(errorMessage)
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporDestructive)
        }
      }
      .navigationTitle("New task")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) {
          Button("Cancel") { dismiss() }
        }
        ToolbarItem(placement: .confirmationAction) {
          Button("Add") { Task { await save() } }
            .disabled(title.trimmingCharacters(in: .whitespaces).isEmpty || saving)
        }
      }
    }
  }

  private func save() async {
    saving = true
    defer { saving = false }
    do {
      let iso = ISO8601DateFormatter()
      let _: TaskItem = try await APIClient.shared.post(
        "api/tasks",
        body: TaskCreate(
          title: title.trimmingCharacters(in: .whitespaces),
          details: details.isEmpty ? nil : details,
          dueAt: hasDue ? iso.string(from: dueDate) : nil,
          priority: priority,
          subjectId: subjectId
        )
      )
      onSaved()
      dismiss()
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}
