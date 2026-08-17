import SwiftUI

/// Notes list + editor. The list endpoint returns id/subjectId/title/pinned/
/// tags/updatedAt; content loads from the detail endpoint when editing.
/// Autosave is debounced ~700 ms against the `autosave` rate tier (60/min).
struct NotesView: View {
  @State private var notes: [Note] = []
  @State private var subjects: [Subject] = []
  @State private var loading = true
  @State private var errorMessage: String?

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: 10) {
          if let errorMessage {
            ErrorBanner(message: errorMessage) {
              Task { await load() }
            }
          }
          ForEach(notes) { note in
            NavigationLink {
              NoteEditorView(noteId: note.id)
            } label: {
              HStack(spacing: 10) {
                if note.pinned == true {
                  Image(systemName: "pin.fill")
                    .font(.system(size: 11))
                    .foregroundStyle(Color.vesporPrimary)
                }
                VStack(alignment: .leading, spacing: 2) {
                  Text(note.title?.isEmpty == false ? note.title! : "Untitled")
                    .font(.vesporBody)
                    .foregroundStyle(Color.vesporForeground)
                  if let subjectName = subjectName(for: note) {
                    Text(subjectName)
                      .font(.vesporLabelMono(10))
                      .foregroundStyle(Color.vesporMutedForeground)
                  }
                }
                Spacer()
                if let updated = note.updatedAt {
                  Text(updated.formatted(date: .abbreviated, time: .omitted))
                    .font(.vesporLabelMono(10))
                    .foregroundStyle(Color.vesporMutedForeground)
                }
              }
              .padding(12)
              .background(Color.vesporCard)
              .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
              .overlay(
                RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
                  .stroke(Color.vesporBorder, lineWidth: 1)
              )
            }
            .buttonStyle(.plain)
          }
        }
        .padding(16)
      }
      .vesporBackground()
      .navigationTitle("Notes")
      .toolbar {
        ToolbarItem(placement: .topBarTrailing) {
          NavigationLink {
            NoteEditorView()
          } label: {
            Image(systemName: "square.and.pencil")
          }
          .tint(.vesporPrimary)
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
      async let notesTask: [Note] = APIClient.shared.get("api/notes")
      async let subjectsTask: [Subject] = APIClient.shared.get("api/subjects")
      (notes, subjects) = try await (notesTask, subjectsTask)
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func subjectName(for note: Note) -> String? {
    guard let subjectId = note.subjectId else { return nil }
    return subjects.first(where: { $0.id == subjectId })?.name
  }
}

/// Note editor — loads full note when `noteId` given, creates a blank one
/// otherwise. Content autosaves debounced; the server route is idempotent.
struct NoteEditorView: View {
  var noteId: String?
  var subjectId: String?

  @Environment(\.dismiss) private var dismiss
  @State private var title = ""
  @State private var content = ""
  @State private var pinned = false
  @State private var createdId: String?
  @State private var saving = false
  @State private var errorMessage: String?
  @State private var richDocWarning = false
  @State private var autosaveTask: Task<Void, Never>?

  var body: some View {
    VStack(spacing: 0) {
      TextField("Title", text: $title)
        .font(.vesporTitle)
        .foregroundStyle(Color.vesporForeground)
        .textFieldStyle(.plain)
        .padding(.horizontal, 16)
        .padding(.vertical, 10)
        .onChange(of: title) { scheduleAutosave() }

      Divider().overlay(Color.vesporBorder)

      TextEditor(text: $content)
        .font(.vesporBody)
        .foregroundStyle(Color.vesporForeground)
        .scrollContentBackground(.hidden)
        .background(Color.vesporBackground)
        .padding(8)
        .onChange(of: content) { scheduleAutosave() }

      if richDocWarning {
        Text("This note was written in the web editor. Saving here converts it to plain text.")
          .font(.vesporCaption)
          .foregroundStyle(Color.vesporCaution)
          .padding(8)
      }
      if let errorMessage {
        Text(errorMessage)
          .font(.vesporCaption)
          .foregroundStyle(Color.vesporDestructive)
          .padding(8)
      }
    }
    .vesporBackground()
    .navigationTitle(title.isEmpty ? "Note" : title)
    .navigationBarTitleDisplayMode(.inline)
    .toolbar {
      ToolbarItem(placement: .topBarTrailing) {
        if saving {
          ProgressView().tint(.vesporPrimary)
        } else {
          Button {
            togglePin()
          } label: {
            Image(systemName: pinned ? "pin.fill" : "pin")
          }
          .tint(.vesporPrimary)
        }
      }
    }
    .onDisappear {
      autosaveTask?.cancel()
      // Flush pending edits on exit.
      autosaveTask = Task { await save() }
    }
    .task {
      if let noteId {
        do {
          let full: Note = try await APIClient.shared.get("api/notes/\(noteId)")
          title = full.title ?? ""
          content = full.content?.displayText ?? ""
          richDocWarning = full.content?.isRichDoc == true
          pinned = full.pinned ?? false
        } catch {
          errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
        }
      }
    }
  }

  private func scheduleAutosave() {
    autosaveTask?.cancel()
    autosaveTask = Task {
      try? await Task.sleep(for: .milliseconds(700))
      guard !Task.isCancelled else { return }
      await save()
    }
  }

  private func save() async {
    guard !title.isEmpty || !content.isEmpty else { return }
    saving = true
    defer { saving = false }
    do {
      // notes/[id] implements PUT, not PATCH — the wrong verb is a 405.
      if let id = createdId ?? noteId {
        let _: Note = try await APIClient.shared.put(
          "api/notes/\(id)",
          body: NotePatch(
            title: title,
            content: content,
            subjectId: subjectId,
            pinned: pinned,
            tags: nil
          )
        )
      } else {
        let created: Note = try await APIClient.shared.post(
          "api/notes",
          body: NoteCreate(title: title.isEmpty ? nil : title, subjectId: subjectId)
        )
        createdId = created.id
        if !content.isEmpty {
          let _: Note = try await APIClient.shared.put(
            "api/notes/\(created.id)",
            body: NotePatch(title: title.isEmpty ? nil : title, content: content, subjectId: subjectId, pinned: pinned, tags: nil)
          )
        }
      }
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func togglePin() {
    pinned.toggle()
    autosaveTask?.cancel()
    autosaveTask = Task {
      try? await Task.sleep(for: .milliseconds(300))
      await save()
    }
  }
}
