import SwiftUI
import AVFoundation

/// Voice lecture transcription — record (AVAudioRecorder to m4a), upload to
/// /api/ai/transcribe, show the transcript, one tap to save it as a note.
/// Counts against the daily AI cap like any generation.
struct VoiceLectureView: View {
  @State private var subjects: [Subject] = []
  @State private var subjectId: String?
  @State private var recorder: AVAudioRecorder?
  @State private var isRecording = false
  @State private var recordingURL: URL?
  @State private var uploading = false
  @State private var transcript: String?
  @State private var lectureTitle = ""
  @State private var errorMessage: String?

  var body: some View {
    ScrollView {
      VStack(spacing: 16) {
        // Record button — the hero.
        Button {
          if isRecording {
            stop()
          } else {
            start()
          }
        } label: {
          VStack(spacing: 8) {
            ZStack {
              Circle()
                .fill(isRecording ? Color.vesporDestructive : Color.vesporPrimary)
                .frame(width: 84, height: 84)
              Image(systemName: isRecording ? "stop.fill" : "mic.fill")
                .font(.system(size: 32))
                .foregroundStyle(isRecording ? Color.white : Color.vesporPrimaryForeground)
            }
            Text(isRecording ? "Stop recording" : "Record lecture")
              .font(.vesporHeadline)
              .foregroundStyle(Color.vesporForeground)
          }
          .frame(maxWidth: .infinity)
          .padding(.vertical, 20)
        }
        .buttonStyle(.plain)
        .background(Color.vesporCard)
        .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
        .overlay(
          RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
            .stroke(Color.vesporBorder, lineWidth: 1)
        )

        if isRecording {
          Text("Recording… keep the phone close to the speaker")
            .font(.vesporLabelMono(10))
            .foregroundStyle(Color.vesporDestructive)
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

        if let errorMessage {
          ErrorBanner(message: errorMessage) {
            self.errorMessage = nil
          }
        }

        if uploading {
          ProgressView("Transcribing…")
            .tint(.vesporPrimary)
            .font(.vesporCaption)
        }

        if let transcript {
          VesporCard {
            VStack(alignment: .leading, spacing: 10) {
              HStack {
                Text("Transcript")
                  .font(.vesporHeadline)
                  .foregroundStyle(Color.vesporForeground)
                Spacer()
                Button {
                  Task { await saveAsNote(transcript) }
                } label: {
                  Label("Save as note", systemImage: "square.and.pencil")
                    .font(.vesporLabelMono(11))
                    .foregroundStyle(Color.vesporPrimary)
                }
                .buttonStyle(.plain)
              }
              Text(transcript)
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
    .navigationTitle("Voice lecture")
    .navigationBarTitleDisplayMode(.inline)
    .task {
      if let loaded: [Subject] = try? await APIClient.shared.get("api/subjects") {
        subjects = loaded
      }
    }
  }

  private func start() {
    let session = AVAudioSession.sharedInstance()
    do {
      try session.setCategory(.record, mode: .default)
      try session.setActive(true)
      let url = FileManager.default.temporaryDirectory
        .appendingPathComponent("lecture-\(Int(Date().timeIntervalSince1970)).m4a")
      let settings: [String: Any] = [
        AVFormatIDKey: Int(kAudioFormatMPEG4AAC),
        AVSampleRateKey: 22050,
        AVNumberOfChannelsKey: 1,
        AVEncoderAudioQualityKey: AVAudioQuality.medium.rawValue,
      ]
      let rec = try AVAudioRecorder(url: url, settings: settings)
      rec.record()
      recorder = rec
      recordingURL = url
      transcript = nil
      isRecording = true
    } catch {
      errorMessage = "Couldn't start recording: \(error.localizedDescription)"
    }
  }

  private func stop() {
    recorder?.stop()
    isRecording = false
    guard let recordingURL else { return }
    Task { await upload(recordingURL) }
  }

  private func upload(_ url: URL) async {
    uploading = true
    defer { uploading = false }
    do {
      struct TranscribeResponse: Decodable {
        let lectureId: String
        let title: String
        let transcript: String
        let segmentCount: Int
      }
      let response: TranscribeResponse = try await APIClient.shared.upload(
        "api/ai/transcribe",
        fileField: "file",
        fileURL: url,
        mimeType: "audio/mp4",
        fields: subjectId.map { ["subjectId": $0] } ?? [:]
      )
      transcript = response.transcript
      lectureTitle = response.title
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func saveAsNote(_ text: String) async {
    do {
      // Create blank, then PATCH the content — same flow as the note editor.
      let title = lectureTitle.isEmpty ? "Lecture transcript" : lectureTitle
      let created: Note = try await APIClient.shared.post(
        "api/notes",
        body: NoteCreate(title: title, subjectId: subjectId)
      )
      // notes/[id] implements PUT, not PATCH — the wrong verb is a 405.
      let _: Note = try await APIClient.shared.put(
        "api/notes/\(created.id)",
        body: NotePatch(
          title: title,
          content: text,
          subjectId: subjectId,
          pinned: nil,
          tags: nil
        )
      )
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}
