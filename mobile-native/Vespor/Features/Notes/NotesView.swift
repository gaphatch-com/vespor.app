import SwiftUI

struct NotesView: View {
  @Environment(DataStore.self) private var store
  /// When set, only notes for this subject are shown.
  var subjectId: String?
  var embedded = false
  @State private var creating = false
  @State private var newTitle = ""

  init(subjectId: String? = nil, embedded: Bool = false) {
    self.subjectId = subjectId
    self.embedded = embedded
  }

  /// The shared store holds every note; scope to this subject when embedded.
  private var scopedState: LoadState<[Note]> {
    switch store.notesState {
    case let .loaded(all):
      return .loaded(subjectId == nil ? all : all.filter { $0.subjectId == subjectId })
    case let .failed(message):
      return .failed(message)
    case .loading:
      return .loading
    }
  }

  var body: some View {
    Group {
      switch scopedState {
      case .loading:
        ProgressView().tint(.vesporPrimary).frame(maxWidth: .infinity, minHeight: 200)
      case let .failed(message):
        ErrorStateView(message: message) { Task { await store.refreshNotes() } }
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
        Task {
          try? await store.createNote(
            title: title.isEmpty ? "Untitled note" : title,
            subjectId: subjectId
          )
        }
      }
      Button("Cancel", role: .cancel) { newTitle = "" }
    }
    .task { await store.refreshNotes() }
    .refreshable { await store.refreshNotes() }
  }

  private func content(_ notes: [Note]) -> some View {
    ScrollView {
      LazyVStack(spacing: Metric.gap) {
        ForEach(notes) { note in
          NoteRow(note: note)
            .swipeActions {
              Button(role: .destructive) { Task { await store.deleteNote(note) } } label: {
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
