import SwiftUI
import UIKit
import UniformTypeIdentifiers

/// Files — list with storage meter, upload via document picker, download via
/// signed URL. Server caps: 200 MB/file hard, 1 GB FREE / 10 GB PRO storage
/// (PLAN_LIMIT 403 on the upload route when over).
struct FilesView: View {
  @State private var files: [FileItem] = []
  @State private var used: Double = 0
  @State private var limit: Double = 0
  @State private var loading = true
  @State private var errorMessage: String?
  @State private var showPicker = false
  @State private var uploading = false

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: 14) {
          // Storage meter.
          VesporCard {
            VStack(alignment: .leading, spacing: 8) {
              HStack {
                Text("Storage")
                  .font(.vesporHeadline)
                  .foregroundStyle(Color.vesporForeground)
                Spacer()
                Text("\(formatBytes(used)) of \(limit > 0 ? formatBytes(limit) : "—")")
                  .font(.vesporLabelMono(10))
                  .foregroundStyle(Color.vesporMutedForeground)
              }
              GeometryReader { geo in
                ZStack(alignment: .leading) {
                  Capsule().fill(Color.vesporMuted)
                  if limit > 0 {
                    Capsule()
                      .fill(fraction > 0.9 ? Color.vesporDestructive : Color.vesporPrimary)
                      .frame(width: max(8, geo.size.width * min(1, fraction)))
                  }
                }
              }
              .frame(height: 8)
            }
          }

          if let errorMessage {
            ErrorBanner(message: errorMessage) {
              Task { await load() }
            }
          }

          ForEach(files) { file in
            HStack(spacing: 10) {
              Image(systemName: "doc")
                .foregroundStyle(Color.vesporPrimary)
              VStack(alignment: .leading, spacing: 2) {
                Text(file.name)
                  .font(.vesporBody)
                  .foregroundStyle(Color.vesporForeground)
                Text(formatBytes(Double(file.size)))
                  .font(.vesporLabelMono(10))
                  .foregroundStyle(Color.vesporMutedForeground)
              }
              Spacer()
              Button {
                Task { await download(file) }
              } label: {
                Image(systemName: "arrow.down.circle")
                  .foregroundStyle(Color.vesporPrimary)
              }
              .buttonStyle(.plain)
              Button {
                Task { await deleteFile(file) }
              } label: {
                Image(systemName: "trash")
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
        .padding(16)
      }
      .vesporBackground()
      .navigationTitle("Files")
      .toolbar {
        ToolbarItem(placement: .topBarTrailing) {
          Button {
            showPicker = true
          } label: {
            if uploading {
              ProgressView().tint(.vesporPrimary)
            } else {
              Image(systemName: "plus")
            }
          }
          .disabled(uploading)
          .tint(.vesporPrimary)
        }
      }
      .fileImporter(isPresented: $showPicker, allowedContentTypes: [.item]) { result in
        switch result {
        case let .success(url):
          Task { await upload(url) }
        case let .failure(error):
          errorMessage = error.localizedDescription
        }
      }
      .refreshable { await load() }
    }
    .task { await load() }
  }

  private var fraction: Double {
    limit > 0 ? used / limit : 0
  }

  private func formatBytes(_ bytes: Double) -> String {
    let formatter = ByteCountFormatter()
    formatter.countStyle = .file
    return formatter.string(fromByteCount: Int64(bytes))
  }

  private func load() async {
    loading = true
    defer { loading = false }
    do {
      let response: FilesResponse = try await APIClient.shared.get("api/files")
      files = response.files
      used = response.used ?? 0
      limit = response.limit ?? 0
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func upload(_ url: URL) async {
    uploading = true
    defer { uploading = false }
    do {
      let _: FilesResponse = try await APIClient.shared.upload(
        "api/files",
        fileField: "file",
        fileURL: url,
        mimeType: "application/octet-stream"
      )
      await load()
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func download(_ file: FileItem) async {
    do {
      // The signed URL arrives from the download endpoint.
      struct DownloadResponse: Decodable { let url: String }
      let response: DownloadResponse = try await APIClient.shared.get("api/files/\(file.id)/download")
      guard let url = URL(string: response.url) else { return }
      let (data, _) = try await URLSession.shared.data(from: url)
      let tmp = FileManager.default.temporaryDirectory
        .appendingPathComponent(file.name)
      try data.write(to: tmp)
      // Hand off to the share sheet (open-in-place for real consumption).
      let av = UIActivityViewController(activityItems: [tmp], applicationActivities: nil)
      if let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
         let root = scene.windows.first?.rootViewController {
        root.present(av, animated: true)
      }
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func deleteFile(_ file: FileItem) async {
    do {
      try await APIClient.shared.delete("api/files/\(file.id)")
      await load()
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}
