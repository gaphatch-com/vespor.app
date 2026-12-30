import Observation
import SwiftUI

@MainActor
@Observable
final class NotesModel {
  let notes = CachedResource<[NoteSummary]>(path: "api/notes")
  let subjects = CachedResource<[SubjectRef]>(path: "api/subjects")

  func load(using app: AppModel) async {
    async let s: Void = subjects.load(api: app.api, cache: app.cache)
    await notes.load(api: app.api, cache: app.cache)
    await s
    if let error = notes.error { app.handle(error) }
  }

  func subjectName(_ id: String?) -> String? { subjects.value?.first { $0.id == id }?.name }

  func changed(_ note: NoteDetail, using app: AppModel) async {
    var list = notes.value ?? []
    let row = NoteSummary(id: note.id, subjectId: note.subjectId, title: note.title, pinned: note.pinned, updatedAt: .now)
    if let i = list.firstIndex(where: { $0.id == note.id }) { list[i] = row } else { list.append(row) }
    await notes.replace(Self.sorted(list), cache: app.cache)
  }

  func delete(_ id: String, using app: AppModel) async {
    struct Empty: Encodable {}
    await notes.replace((notes.value ?? []).filter { $0.id != id }, cache: app.cache)
    await app.enqueue(method: "DELETE", path: "api/notes/\(id)", body: Empty())
  }

  static func sorted(_ notes: [NoteSummary]) -> [NoteSummary] {
    notes.sorted { $0.pinned != $1.pinned ? $0.pinned : $0.updatedAt > $1.updatedAt }
  }
}

struct NotesView: View {
  @Environment(AppModel.self) private var app
  @State private var model = NotesModel()
  @State private var query = ""
  @State private var creating = false
  @State private var error: String?
  @State private var opened: String?

  private var shown: [NoteSummary] {
    let q = query.trimmed.lowercased()
    let all = model.notes.value ?? []
    guard !q.isEmpty else { return all }
    return all.filter { $0.title.lowercased().contains(q) || (model.subjectName($0.subjectId)?.lowercased().contains(q) ?? false) }
  }

  var body: some View {
    List {
      if model.notes.isStale, model.notes.value != nil { StaleBanner(error: model.notes.refreshError).plainRow() }
      if let error { Banner(tone: .danger, message: error).plainRow() }
      if let notes = model.notes.value {
        if notes.isEmpty {
          EmptyState(
            title: "No notes yet", message: "Keep what the board won't: definitions, doubts, what to ask next time.",
            actionTitle: "Write a note"
          ) { Task { await create() } }
          .plainRow()
        } else if shown.isEmpty {
          Text("Nothing matches \u{201C}\(query.trimmed)\u{201D}.").vesporFont(.body).foregroundStyle(VesporColor.inkMuted).plainRow()
        }
        ForEach(shown) { note in
          NavigationLink { NoteEditor(id: note.id, model: model) } label: {
            VStack(alignment: .leading, spacing: 2) {
              HStack(spacing: VesporSpace.sm) {
                Text(note.title).vesporFont(.heading).foregroundStyle(VesporColor.ink)
                if note.pinned {
                  Image(systemName: "pin.fill").imageScale(.small).foregroundStyle(VesporColor.inkMuted).accessibilityLabel("Pinned")
                }
              }
              Text([model.subjectName(note.subjectId), note.updatedAt.formatted(.relative(presentation: .named))]
                .compactMap { $0 }.joined(separator: ", "))
                .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
            }
            .padding(.vertical, VesporSpace.xs)
          }
          .listRowBackground(Color.clear)
          .listRowSeparatorTint(VesporColor.line)
          .swipeActions { Button("Delete", systemImage: "trash", role: .destructive) { Task { await model.delete(note.id, using: app) } } }
        }
      } else if let error = model.notes.error {
        Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
          Task { await model.load(using: app) }
        }
        .plainRow()
      } else {
        LoadingView(label: "Loading notes").plainRow()
      }
    }
    .listStyle(.plain)
    .scrollContentBackground(.hidden)
    .background(VesporColor.bg)
    .navigationTitle("Notes")
    .navigationBarTitleDisplayMode(.inline)
    .searchable(text: $query, prompt: "Title or subject")
    .toolbar {
      ToolbarItem(placement: .primaryAction) {
        Button { Task { await create() } } label: { Label("New note", systemImage: "square.and.pencil") }
          .disabled(creating || !app.isOnline)
      }
    }
    .navigationDestination(item: $opened) { NoteEditor(id: $0, model: model) }
    .task { await model.load(using: app) }
    .refreshable { await model.load(using: app) }
  }

  private func create() async {
    guard app.isOnline else { error = "Starting a note needs a connection."; return }
    creating = true
    error = nil
    defer { creating = false }
    struct Body: Encodable { let title: String }
    do {
      let note: NoteDetail = try await app.api.send(
        "POST", "api/notes", body: Body(title: "Untitled note"), idempotencyKey: UUID().uuidString
      )
      await model.changed(note, using: app)
      opened = note.id
    } catch {
      app.handle(error)
      self.error = (error as? APIError)?.userMessage ?? APIError.offline.userMessage
    }
  }
}

/// Title and text. Kept on the phone with every keystroke and sent once when
/// the student leaves, so writing never waits for the network.
struct NoteEditor: View {
  let id: String
  let model: NotesModel

  @Environment(AppModel.self) private var app
  @Environment(\.scenePhase) private var scenePhase
  @Environment(\.dismiss) private var dismiss
  @State private var resource: CachedResource<NoteDetail>
  @State private var title = ""
  @State private var text = ""
  @State private var subjectId: String?
  @State private var pinned = false
  @State private var loaded: NoteDetail?
  @State private var confirmDelete = false
  @State private var deleted = false
  @FocusState private var writing: Bool

  init(id: String, model: NotesModel) {
    self.id = id
    self.model = model
    _resource = State(initialValue: CachedResource(path: "api/notes/\(id)"))
  }

  var body: some View {
    Group {
      if let loaded {
        VStack(alignment: .leading, spacing: 0) {
          TextField("Title", text: $title, axis: .vertical)
            .vesporFont(.display)
            .foregroundStyle(VesporColor.ink)
            .padding(.horizontal, VesporSpace.gutter)
            .padding(.top, VesporSpace.sm)
          if NoteText.losesFormatting(loaded.content) {
            Banner(tone: .info, message: "This note has formatting from the website. Editing its text here keeps the words and drops the formatting.")
              .padding(VesporSpace.gutter)
          }
          TextEditor(text: $text)
            .vesporFont(.body)
            .lineSpacing(5)
            .scrollContentBackground(.hidden)
            .foregroundStyle(VesporColor.ink)
            .padding(.horizontal, VesporSpace.gutter - 5)
            .focused($writing)
            .accessibilityLabel("Note text")
        }
      } else if let error = resource.error {
        Page {
          Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
            Task { await load() }
          }
        }
      } else {
        LoadingView(label: "Opening note")
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    .background(VesporColor.bg)
    .navigationBarTitleDisplayMode(.inline)
    .toolbar {
      ToolbarItem(placement: .primaryAction) {
        Menu {
          Button(pinned ? "Unpin" : "Pin to top", systemImage: pinned ? "pin.slash" : "pin") { pinned.toggle() }
          Picker("Subject", selection: $subjectId) {
            Text("No subject").tag(String?.none)
            ForEach(model.subjects.value ?? []) { Text($0.name).tag(String?.some($0.id)) }
          }
          .pickerStyle(.menu)
          Button("Delete note", systemImage: "trash", role: .destructive) { confirmDelete = true }
        } label: { Label("More", systemImage: "ellipsis.circle") }
          .disabled(loaded == nil)
      }
      ToolbarItemGroup(placement: .keyboard) {
        Spacer()
        Button("Done") { writing = false }
      }
    }
    .confirmationDialog("Delete this note?", isPresented: $confirmDelete, titleVisibility: .visible) {
      Button("Delete note", role: .destructive) {
        deleted = true
        Task { await model.delete(id, using: app) }
        dismiss()
      }
    }
    .task { if loaded == nil { await load() } }
    .onDisappear { Task { await save() } }
    .onChange(of: scenePhase) { _, phase in if phase != .active { Task { await save() } } }
  }

  private func load() async {
    await resource.load(api: app.api, cache: app.cache)
    guard let note = resource.value else { return }
    title = note.title == "Untitled note" ? "" : note.title
    text = NoteText.plain(note.content)
    subjectId = note.subjectId
    pinned = note.pinned
    loaded = note
    if text.isEmpty { writing = true }
  }

  private struct Save: Encodable {
    let title: String
    let pinned: Bool
    let subjectId: String?
    let content: JSONValue?

    enum CodingKeys: String, CodingKey { case title, pinned, subjectId, content }
    func encode(to encoder: Encoder) throws {
      var c = encoder.container(keyedBy: CodingKeys.self)
      try c.encode(title, forKey: .title)
      try c.encode(pinned, forKey: .pinned)
      try c.encode(subjectId, forKey: .subjectId)
      try c.encodeIfPresent(content, forKey: .content) // only when the text changed
    }
  }

  private func save() async {
    guard !deleted, let before = loaded else { return }
    let textChanged = text != NoteText.plain(before.content)
    var after = before
    after.title = title.trimmed.isEmpty ? "Untitled note" : String(title.trimmed.prefix(300))
    after.pinned = pinned
    after.subjectId = subjectId
    if textChanged { after.content = NoteText.document(text) }
    guard after != before else { return }
    loaded = after
    await resource.replace(after, cache: app.cache)
    await model.changed(after, using: app)
    await app.enqueue(method: "PUT", path: "api/notes/\(id)", body: Save(
      title: after.title, pinned: pinned, subjectId: subjectId, content: textChanged ? after.content : nil
    ))
  }
}

extension View {
  /// A list row that looks like part of the page.
  func plainRow() -> some View {
    listRowBackground(Color.clear).listRowSeparator(.hidden)
  }
}
