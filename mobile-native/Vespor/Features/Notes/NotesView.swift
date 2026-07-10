import SwiftUI
import Observation

@MainActor
@Observable
final class NotesViewModel {
  var state: LoadState<[Note]> = .loading
  /// When set, only notes for this subject are shown.
  var subjectId: String?

  init(subjectId: String? = nil) { self.subjectId = subjectId }

  struct CreateBody: Encodable {
    var title: String
    var subjectId: String?
  }

  func load() async {
    // Fast path: skip the spinner if we already have cached data.
    if case .loaded = state { /* refresh silently */ }
    else { state = .loading }
    do {
      let all: [Note] = try await APIClient.shared.get("/api/notes")
      let filtered = subjectId == nil ? all : all.filter { $0.subjectId == subjectId }
      state = .loaded(filtered)
    } catch {
      if case .loaded = state { return } // keep stale data
      state = .failed(error.localizedDescription)
    }
  }

  @discardableResult
  func create(title: String) async throws -> Note {
    let body = CreateBody(title: title, subjectId: subjectId)
    let created: Note = try await APIClient.shared.post("/api/notes", body: body)
    await load()
    return created
  }

  func delete(_ note: Note) async {
    do {
      try await APIClient.shared.delete("/api/notes/\(note.id)")
      await load()
    } catch {
      await load()
    }
  }
}

struct NotesView: View {
  @State private var vm: NotesViewModel
  @State private var creating = false
  @State private var newTitle = ""
  var embedded = false

  init(subjectId: String? = nil, embedded: Bool = false) {
    _vm = State(initialValue: NotesViewModel(subjectId: subjectId))
    self.embedded = embedded
  }

  var body: some View {
    Group {
      switch vm.state {
      case .loading:
        ProgressView().tint(.vesporPrimary).frame(maxWidth: .infinity, minHeight: 200)
      case let .failed(message):
        ErrorStateView(message: message) { Task { await vm.load() } }
      case let .loaded(notes):
        if notes.isEmpty {
          EmptyStateView(
            systemImage: "note.text",
            title: "No notes yet",
            message: "Create a note to jot down anything for this subject.",
            actionLabel: "New note"
          ) { creating = true }
        } else {
          content(notes)
        }
      }
    }
    .vesporBackground()
    .navigationTitle("Notes")
    .toolbar {
      ToolbarItem(placement: .topBarTrailing) {
        Button { creating = true } label: { Image(systemName: "square.and.pencil") }
      }
    }
    .alert("New note", isPresented: $creating) {
      TextField("Title", text: $newTitle)
      Button("Create") {
        let title = newTitle.trimmingCharacters(in: .whitespaces)
        newTitle = ""
        Task { try? await vm.create(title: title.isEmpty ? "Untitled note" : title) }
      }
      Button("Cancel", role: .cancel) { newTitle = "" }
    }
    .task { await vm.load() }
    .refreshable { await vm.load() }
  }

  private func content(_ notes: [Note]) -> some View {
    ScrollView {
      LazyVStack(spacing: Metric.gap) {
        ForEach(notes) { note in
          NoteRow(note: note)
            .swipeActions {
              Button(role: .destructive) { Task { await vm.delete(note) } } label: {
                Label("Delete", systemImage: "trash")
              }
            }
        }
      }
      .padding(16)
    }
  }
}

struct NoteRow: View {
  let note: Note

  var body: some View {
    VesporCard {
      HStack(spacing: 12) {
        Image(systemName: note.pinned ? "pin.fill" : "note.text")
          .foregroundStyle(note.pinned ? Color.vesporSecondary : Color.vesporMutedForeground)
          .frame(width: 24)
        VStack(alignment: .leading, spacing: 3) {
          Text(note.title)
            .font(.vesporBody.weight(.medium))
            .foregroundStyle(Color.vesporForeground)
          Text("Updated \(Fmt.mediumDate(note.updatedAt))")
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporMutedForeground)
        }
        Spacer()
        if !note.tags.isEmpty {
          Chip(text: note.tags[0], tint: .vesporTertiary)
        }
      }
    }
  }
}
