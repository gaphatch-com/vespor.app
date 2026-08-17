import SwiftUI
import UIKit

/// Community library — browse shared notes/files by stream + search, download
/// via signed URL. Upload is Student Pro only (server 403 PLAN_LIMIT) — the
/// UI mirrors `canUpload` from the response and hides the button on FREE.
struct LibraryView: View {
  @State private var files: [CommunityFile] = []
  @State private var canUpload = false
  @State private var search = ""
  @State private var stream: String? = nil
  @State private var loading = true
  @State private var errorMessage: String?

  private let streams = ["ENGINEERING", "MEDICAL", "COMMERCE", "OTHER"]

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: 12) {
          // Stream filter chips.
          ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
              FilterChip(label: "All", selected: stream == nil) {
                stream = nil
                Task { await load() }
              }
              ForEach(streams, id: \.self) { s in
                FilterChip(label: s.capitalized, selected: stream == s) {
                  stream = s
                  Task { await load() }
                }
              }
            }
            .padding(.horizontal, 16)
          }

          if let errorMessage {
            ErrorBanner(message: errorMessage) {
              Task { await load() }
            }
            .padding(.horizontal, 16)
          }

          if files.isEmpty && !loading {
            Text("Nothing shared yet. Check back soon.")
              .font(.vesporCaption)
              .foregroundStyle(Color.vesporMutedForeground)
              .padding(.top, 24)
          }

          ForEach(files) { file in
            LibraryFileCard(file: file) {
              Task { await download(file) }
            }
          }
        }
        .padding(.vertical, 16)
      }
      .vesporBackground()
      .navigationTitle("Library")
      .searchable(text: $search, prompt: "Search shared notes")
      .onChange(of: search) {
        Task {
          try? await Task.sleep(for: .milliseconds(400))
          await load()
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
      var query: [String: String] = [:]
      if let stream { query["stream"] = stream }
      let q = search.trimmingCharacters(in: .whitespaces)
      if !q.isEmpty { query["q"] = q }
      let response: CommunityResponse = try await APIClient.shared.get(
        "api/community", query: query
      )
      files = response.files
      canUpload = response.canUpload
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func download(_ file: CommunityFile) async {
    do {
      struct DownloadResponse: Decodable { let url: String }
      let response: DownloadResponse = try await APIClient.shared.get(
        "api/community/\(file.id)/download"
      )
      guard let url = URL(string: response.url) else { return }
      let (data, _) = try await URLSession.shared.data(from: url)
      let tmp = FileManager.default.temporaryDirectory
        .appendingPathComponent(file.title.isEmpty ? "download" : file.title)
      try data.write(to: tmp)
      let av = UIActivityViewController(activityItems: [tmp], applicationActivities: nil)
      if let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
         let root = scene.windows.first?.rootViewController {
        root.present(av, animated: true)
      }
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

// MARK: - Filter chip

private struct FilterChip: View {
  let label: String
  let selected: Bool
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      Text(label)
        .font(.vesporLabelMono(11))
        .foregroundStyle(selected ? Color.vesporPrimaryForeground : Color.vesporForeground)
        .padding(.horizontal, 12)
        .padding(.vertical, 6)
        .background(selected ? Color.vesporPrimary : Color.vesporCard)
        .clipShape(Capsule())
        .overlay(
          Capsule().stroke(selected ? Color.vesporPrimary : Color.vesporBorder, lineWidth: 1)
        )
    }
    .buttonStyle(.plain)
  }
}

// MARK: - File card

private struct LibraryFileCard: View {
  let file: CommunityFile
  let onDownload: () -> Void

  var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      HStack(spacing: 10) {
        Image(systemName: "doc.text")
          .font(.system(size: 20))
          .foregroundStyle(Color.vesporPrimary)
        VStack(alignment: .leading, spacing: 2) {
          Text(file.title)
            .font(.vesporHeadline)
            .foregroundStyle(Color.vesporForeground)
          HStack(spacing: 6) {
            if file.verified {
              Label("Verified", systemImage: "checkmark.seal.fill")
                .font(.vesporLabelMono(9))
                .foregroundStyle(Color.vesporTertiary)
            }
            if let stream = file.stream {
              Text(stream.capitalized)
                .font(.vesporLabelMono(9))
                .foregroundStyle(Color.vesporMutedForeground)
            }
            Text("\(file.downloads) downloads")
              .font(.vesporLabelMono(9))
              .foregroundStyle(Color.vesporMutedForeground)
          }
        }
        Spacer()
        Button(action: onDownload) {
          Image(systemName: "arrow.down.circle")
            .font(.system(size: 22))
            .foregroundStyle(Color.vesporPrimary)
        }
        .buttonStyle(.plain)
      }
      if let description = file.description, !description.isEmpty {
        Text(description)
          .font(.vesporCaption)
          .foregroundStyle(Color.vesporMutedForeground)
          .lineLimit(2)
      }
      HStack {
        Text(file.uploader ?? "A student")
          .font(.vesporLabelMono(9))
          .foregroundStyle(Color.vesporMutedForeground)
        if let university = file.university {
          Text("· \(university)")
            .font(.vesporLabelMono(9))
            .foregroundStyle(Color.vesporMutedForeground)
        }
      }
    }
    .padding(14)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(Color.vesporCard)
    .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
    .overlay(
      RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
        .stroke(Color.vesporBorder, lineWidth: 1)
    )
    .padding(.horizontal, 16)
  }
}
