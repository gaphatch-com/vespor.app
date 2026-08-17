import SwiftUI
import PhotosUI
import UIKit

/// Screenshot OCR — pick a photo, choose what to do with it: extract text,
/// save as a note, or turn straight into flashcards. Server routes do the
/// heavy lifting (/api/ai/ocr with action=text|note|flashcards).
struct OcrCaptureView: View {
  @State private var subjects: [Subject] = []
  @State private var subjectId: String?
  @State private var selectedItem: PhotosPickerItem?
  @State private var pickedData: Data?
  @State private var action: String = "text"
  @State private var busy = false
  @State private var resultText: String?
  @State private var resultNote: String?
  @State private var errorMessage: String?

  var body: some View {
    ScrollView {
      VStack(spacing: 16) {
        PhotosPicker(selection: $selectedItem, matching: .images) {
          VStack(spacing: 8) {
            Image(systemName: "camera.viewfinder")
              .font(.system(size: 34))
              .foregroundStyle(Color.vesporPrimary)
            Text(pickedData == nil ? "Pick a screenshot or photo" : "Photo selected — tap to change")
              .font(.vesporHeadline)
              .foregroundStyle(Color.vesporForeground)
          }
          .frame(maxWidth: .infinity)
          .padding(.vertical, 24)
          .background(Color.vesporCard)
          .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
          .overlay(
            RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
              .stroke(Color.vesporBorder, lineWidth: 1)
          )
        }
        .onChange(of: selectedItem) { item in
          Task {
            if let data = try? await item?.loadTransferable(type: Data.self) {
              pickedData = data
            }
          }
        }

        Picker("Subject", selection: Binding(
          get: { subjectId ?? "" },
          set: { subjectId = $0.isEmpty ? nil : $0 }
        )) {
          Text("No subject").tag("")
          ForEach(subjects) { s in Text(s.name).tag(s.id) }
        }
        .pickerStyle(.menu)
        .tint(.vesporPrimary)

        Picker("Do what with it", selection: $action) {
          Text("Just extract text").tag("text")
          Text("Save as note").tag("note")
          Text("Make flashcards").tag("flashcards")
        }
        .pickerStyle(.segmented)

        Button {
          Task { await capture() }
        } label: {
          HStack {
            if busy { ProgressView().tint(.vesporPrimaryForeground) }
            Text(busy ? "Working…" : "Extract text")
              .font(.vesporHeadline)
          }
          .frame(maxWidth: .infinity)
          .padding(.vertical, 10)
          .foregroundStyle(Color.vesporPrimaryForeground)
        }
        .buttonStyle(.borderedProminent)
        .tint(.vesporPrimary)
        .disabled(pickedData == nil || busy)

        if let errorMessage {
          ErrorBanner(message: errorMessage) {
            self.errorMessage = nil
          }
        }

        if let resultText {
          VesporCard {
            VStack(alignment: .leading, spacing: 8) {
              HStack {
                Text("Extracted text")
                  .font(.vesporHeadline)
                  .foregroundStyle(Color.vesporForeground)
                if let resultNote {
                  Spacer()
                  Text(resultNote)
                    .font(.vesporLabelMono(10))
                    .foregroundStyle(Color.vesporTertiary)
                }
              }
              Text(resultText)
                .font(.vesporBody)
                .foregroundStyle(Color.vesporForeground)
                .textSelection(.enabled)
            }
          }
        }
      }
      .padding(16)
    }
    .vesporBackground()
    .navigationTitle("Screenshot OCR")
    .navigationBarTitleDisplayMode(.inline)
    .task {
      if let loaded: [Subject] = try? await APIClient.shared.get("api/subjects") {
        subjects = loaded
      }
    }
  }

  private func capture() async {
    guard let pickedData else { return }
    busy = true
    defer { busy = false }

    // Normalize to JPEG — PhotosPicker hands over HEIC/PNG depending on the
    // library item, and the server OCR expects a real image mime.
    guard let image = UIImage(data: pickedData),
          let jpeg = image.jpegData(compressionQuality: 0.85) else {
      errorMessage = "Couldn't read that image."
      return
    }
    let tmp = FileManager.default.temporaryDirectory
      .appendingPathComponent("ocr-\(Int(Date().timeIntervalSince1970)).jpg")
    do {
      try jpeg.write(to: tmp)
    } catch {
      errorMessage = error.localizedDescription
      return
    }

    do {
      struct OcrResponse: Decodable {
        let captureId: String
        let extractedText: String
        let noteId: String?
        let deckId: String?
      }
      var fields = ["action": action]
      if let subjectId { fields["subjectId"] = subjectId }
      let response: OcrResponse = try await APIClient.shared.upload(
        "api/ai/ocr",
        fileField: "image",
        fileURL: tmp,
        mimeType: "image/jpeg",
        fields: fields
      )
      resultText = response.extractedText
      if response.noteId != nil {
        resultNote = "Saved as note"
      } else if response.deckId != nil {
        resultNote = "Flashcards created"
      }
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}
