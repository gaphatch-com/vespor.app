import SwiftUI

/// Global search over subjects, tasks, notes, assessments and files
/// (GET /api/search). Online only: the index lives on the server.
struct SearchSheet: View {
  @Environment(AppModel.self) private var app
  @Environment(\.dismiss) private var dismiss
  @State private var query = ""
  @State private var notes = NotesModel()
  @State private var isPresented = true
  @State private var hits: [SearchHit] = []
  @State private var loading = false
  @State private var failed: String?

  static let minQuery = 2

  private var trimmed: String { query.trimmingCharacters(in: .whitespacesAndNewlines) }

  var body: some View {
    NavigationStack {
      List {
        content
      }
      .listStyle(.insetGrouped)
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationTitle("Search")
      .navigationBarTitleDisplayMode(.inline)
      .searchable(text: $query, isPresented: $isPresented, prompt: "Subjects, tasks, notes")
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Close") { dismiss() } }
      }
      // Debounced: a new keystroke cancels the pending request.
      .task(id: trimmed) { await search(trimmed) }
    }
  }

  @ViewBuilder private var content: some View {
    if !app.isOnline {
      Banner(tone: .warning, message: "Search needs a connection. Try again when you're back online.")
        .listRowBackground(Color.clear)
    } else if trimmed.count < Self.minQuery {
      Text("Type at least \(Self.minQuery) letters.")
        .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
        .listRowBackground(Color.clear)
    } else if let failed {
      Banner(tone: .danger, message: failed).listRowBackground(Color.clear)
    } else if loading, hits.isEmpty {
      LoadingView(label: "Searching").listRowBackground(Color.clear)
    } else if hits.isEmpty {
      Text("Nothing matches \u{201C}\(trimmed)\u{201D}.")
        .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
        .listRowBackground(Color.clear)
    } else {
      ForEach(hits, id: \.uniqueId) { hit in
        row(hit).listRowBackground(VesporColor.surface)
      }
    }
  }

  @ViewBuilder private func row(_ hit: SearchHit) -> some View {
    switch hit.kind {
    case .subject:
      Button {
        dismiss()
        app.selectedTab = .subjects
        app.openSubjectId = hit.id
      } label: { SearchRow(hit: hit, tappable: true) }
    case .task:
      NavigationLink { TasksView() } label: { SearchRow(hit: hit, tappable: false) }
    case .note:
      NavigationLink { NoteEditor(id: hit.id, model: notes) } label: { SearchRow(hit: hit, tappable: false) }
    default:
      SearchRow(hit: hit, tappable: false)
    }
  }

  private func search(_ q: String) async {
    failed = nil
    guard app.isOnline, q.count >= Self.minQuery else {
      hits = []
      return
    }
    // Loading from the first keystroke, so the debounce never reads as
    // "nothing matches".
    loading = true
    try? await Task.sleep(for: .milliseconds(300))
    guard !Task.isCancelled else { return }
    defer { loading = false }
    do {
      let result: [SearchHit] = try await app.api.get("api/search", query: ["q": q])
      guard !Task.isCancelled else { return }
      hits = result
    } catch {
      guard !Task.isCancelled else { return }
      app.handle(error)
      failed = (error as? APIError)?.userMessage ?? APIError.offline.userMessage
    }
  }
}

private struct SearchRow: View {
  let hit: SearchHit
  let tappable: Bool

  var body: some View {
    HStack(spacing: VesporSpace.md) {
      Image(systemName: hit.kind.systemImage)
        .foregroundStyle(VesporColor.inkMuted)
        .frame(width: 32, height: 32)
        .accessibilityHidden(true)
      VStack(alignment: .leading, spacing: 2) {
        Text(hit.title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
        Text([hit.kind.label, hit.subtitle].compactMap { $0 }.joined(separator: " · "))
          .vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
      }
      Spacer(minLength: 0)
      if tappable {
        Image(systemName: "chevron.right").foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
      }
    }
    .frame(minHeight: 44)
    .accessibilityElement(children: .combine)
  }
}

/// The magnifier that opens search.
struct SearchButton: View {
  @State private var showing = false

  var body: some View {
    Button { showing = true } label: {
      Image(systemName: "magnifyingglass").frame(width: 44, height: 44)
    }
    .accessibilityLabel("Search")
    .sheet(isPresented: $showing) { SearchSheet() }
  }
}
