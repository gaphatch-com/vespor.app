import PhotosUI
import SwiftUI
import Vision
import VisionKit

/// Notes for the AI tools: typed or pasted, read from a photo, or scanned
/// with the camera. Text is recognised on the phone (Vision), so a scan works
/// offline and the image never leaves the device.
struct SourceTextField: View {
  @Binding var text: String
  var placeholder = "Paste your notes, or add a photo of a page"
  static let limit = 8000

  @State private var photo: PhotosPickerItem?
  @State private var scanning = false
  @State private var reading = false
  @State private var message: String?

  var body: some View {
    VStack(alignment: .leading, spacing: VesporSpace.sm) {
      ZStack(alignment: .topLeading) {
        TextEditor(text: $text)
          .vesporFont(.body)
          .frame(minHeight: 160)
          .scrollContentBackground(.hidden)
          .padding(VesporSpace.sm)
          .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
          .overlay(
            RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous)
              .strokeBorder(VesporColor.controlBorder, lineWidth: 1)
          )
          .accessibilityLabel("Notes")
          .onChange(of: text) { _, new in
            if new.count > Self.limit { text = String(new.prefix(Self.limit)) }
          }
        if text.isEmpty {
          Text(placeholder)
            .vesporFont(.body)
            .foregroundStyle(VesporColor.inkMuted)
            .padding(VesporSpace.lg)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
      }
      HStack(spacing: VesporSpace.sm) {
        PhotosPicker(selection: $photo, matching: .images) {
          Label("Photo", systemImage: "photo")
        }
        .buttonStyle(.bordered)
        if VNDocumentCameraViewController.isSupported {
          Button { scanning = true } label: { Label("Scan", systemImage: "doc.viewfinder") }
            .buttonStyle(.bordered)
        }
        if !text.isEmpty {
          Button("Clear") { text = "" }.buttonStyle(.borderless)
        }
        Spacer()
        Text("\(text.count)/\(Self.limit)")
          .vesporFont(.caption)
          .monospacedDigit()
          .foregroundStyle(VesporColor.inkMuted)
      }
      .tint(VesporColor.ink)
      if reading {
        HStack(spacing: VesporSpace.sm) {
          ProgressView()
          Text("Reading the page").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
        }
      } else if let message {
        Text(message).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
      }
    }
    .onChange(of: photo) { _, item in
      guard let item else { return }
      Task {
        reading = true
        defer { reading = false; photo = nil }
        guard let data = try? await item.loadTransferable(type: Data.self), let image = UIImage(data: data) else {
          message = "Couldn't open that photo."
          return
        }
        append(await TextReader.read([image]))
      }
    }
    .fullScreenCover(isPresented: $scanning) {
      DocumentScanner { images in
        scanning = false
        guard !images.isEmpty else { return }
        Task {
          reading = true
          defer { reading = false }
          append(await TextReader.read(images))
        }
      }
      .ignoresSafeArea()
    }
  }

  private func append(_ found: String) {
    let trimmed = found.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !trimmed.isEmpty else {
      message = "No text found. Try a clearer, closer photo."
      return
    }
    text = text.isEmpty ? trimmed : text + "\n\n" + trimmed
    message = "Added \(trimmed.split(whereSeparator: \.isWhitespace).count) words from the page."
  }
}

/// On-device text recognition.
enum TextReader {
  static func read(_ images: [UIImage]) async -> String {
    await withCheckedContinuation { continuation in
      DispatchQueue.global(qos: .userInitiated).async {
        let pages = images.compactMap { image -> String? in
          guard let cg = image.cgImage else { return nil }
          let request = VNRecognizeTextRequest()
          request.recognitionLevel = .accurate
          request.usesLanguageCorrection = true
          try? VNImageRequestHandler(cgImage: cg, orientation: image.cgOrientation).perform([request])
          let lines = (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }
          return lines.isEmpty ? nil : lines.joined(separator: "\n")
        }
        continuation.resume(returning: pages.joined(separator: "\n\n"))
      }
    }
  }
}

private extension UIImage {
  var cgOrientation: CGImagePropertyOrientation {
    switch imageOrientation {
    case .up: return .up
    case .down: return .down
    case .left: return .left
    case .right: return .right
    case .upMirrored: return .upMirrored
    case .downMirrored: return .downMirrored
    case .leftMirrored: return .leftMirrored
    case .rightMirrored: return .rightMirrored
    @unknown default: return .up
    }
  }
}

/// The system document camera: edge detection, perspective correction, and
/// several pages in one go.
struct DocumentScanner: UIViewControllerRepresentable {
  let onFinish: ([UIImage]) -> Void

  func makeUIViewController(context: Context) -> VNDocumentCameraViewController {
    let controller = VNDocumentCameraViewController()
    controller.delegate = context.coordinator
    return controller
  }

  func updateUIViewController(_ controller: VNDocumentCameraViewController, context: Context) {}

  func makeCoordinator() -> Coordinator { Coordinator(onFinish: onFinish) }

  final class Coordinator: NSObject, VNDocumentCameraViewControllerDelegate {
    let onFinish: ([UIImage]) -> Void
    init(onFinish: @escaping ([UIImage]) -> Void) { self.onFinish = onFinish }

    func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
      onFinish((0..<scan.pageCount).map(scan.imageOfPage(at:)))
    }

    func documentCameraViewControllerDidCancel(_ controller: VNDocumentCameraViewController) {
      onFinish([])
    }

    func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFailWithError error: Error) {
      onFinish([])
    }
  }
}
