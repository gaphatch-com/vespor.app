import SwiftUI
import UniformTypeIdentifiers

// MARK: - Pyq hub

/// Past-year questions — upload real papers (OCR + AI extraction) or generate
/// exam-pattern practice from the subject's stored PYQ style.
struct PyqView: View {
  @State private var papers: [PyqPaperSummary] = []
  @State private var subjects: [Subject] = []
  @State private var errorMessage: String?
  @State private var showUpload = false
  @State private var showGenerate = false

  var body: some View {
    ScrollView {
      VStack(spacing: 14) {
        HStack(spacing: 12) {
          Button {
            showUpload = true
          } label: {
            Label("Upload paper", systemImage: "doc.badge.arrow.up")
              .font(.vesporHeadline)
              .frame(maxWidth: .infinity)
              .padding(.vertical, 8)
              .foregroundStyle(Color.vesporPrimaryForeground)
          }
          .buttonStyle(.borderedProminent)
          .tint(.vesporPrimary)

          Button {
            showGenerate = true
          } label: {
            Label("Practice set", systemImage: "wand.and.stars")
              .font(.vesporHeadline)
              .frame(maxWidth: .infinity)
              .padding(.vertical, 8)
              .foregroundStyle(Color.vesporPrimaryForeground)
          }
          .buttonStyle(.borderedProminent)
          .tint(.vesporSecondary)
        }

        if let errorMessage {
          ErrorBanner(message: errorMessage) {
            Task { await load() }
          }
        }

        if papers.isEmpty {
          Text("Upload past exam papers — we'll pull the questions out so you can practice them.")
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporMutedForeground)
            .multilineTextAlignment(.center)
            .padding(.top, 16)
        }

        ForEach(papers) { paper in
          NavigationLink {
            PyqPaperDetailView(paperId: paper.id)
          } label: {
            HStack {
              VStack(alignment: .leading, spacing: 2) {
                Text(paper.title)
                  .font(.vesporHeadline)
                  .foregroundStyle(Color.vesporForeground)
                HStack(spacing: 8) {
                  if let year = paper.year {
                    Text(String(year))
                      .font(.vesporLabelMono(10))
                      .foregroundStyle(Color.vesporMutedForeground)
                  }
                  Text(paper.examType.capitalized)
                    .font(.vesporLabelMono(10))
                    .foregroundStyle(Color.vesporMutedForeground)
                }
              }
              Spacer()
              Text("\(paper.questionCount) Qs")
                .font(.vesporLabelMono(10))
                .foregroundStyle(Color.vesporPrimary)
              Image(systemName: "chevron.right")
                .font(.system(size: 12))
                .foregroundStyle(Color.vesporMutedForeground)
            }
            .padding(14)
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
    .navigationTitle("Past-year questions")
    .sheet(isPresented: $showUpload) {
      PyqUploadSheet(subjects: subjects) {
        Task { await load() }
      }
    }
    .sheet(isPresented: $showGenerate) {
      PyqGenerateSheet(subjects: subjects) {
        Task { await load() }
      }
    }
    .task { await load() }
    .refreshable { await load() }
  }

  private func load() async {
    do {
      async let papersTask: [PyqPaperSummary] = APIClient.shared.get("api/pyq/papers")
      async let subjectsTask: [Subject] = APIClient.shared.get("api/subjects")
      (papers, subjects) = try await (papersTask, subjectsTask)
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

// MARK: - Paper detail

struct PyqPaperDetailView: View {
  let paperId: String
  @State private var paper: PyqPaperDetail?
  @State private var errorMessage: String?

  var body: some View {
    ScrollView {
      VStack(spacing: 12) {
        if let paper {
          ForEach(paper.questions) { q in
            VesporCard {
              VStack(alignment: .leading, spacing: 6) {
                HStack {
                  if q.predicted {
                    Text("PREDICTED")
                      .font(.vesporLabelMono(9))
                      .foregroundStyle(Color.vesporGold)
                      .padding(.horizontal, 6)
                      .padding(.vertical, 2)
                      .background(Color.vesporGold.opacity(0.15))
                      .clipShape(Capsule())
                  }
                  Spacer()
                  if q.frequency > 1 {
                    Text("asked \(q.frequency)×")
                      .font(.vesporLabelMono(9))
                      .foregroundStyle(Color.vesporMutedForeground)
                  }
                }
                Text(q.question)
                  .font(.vesporBody)
                  .foregroundStyle(Color.vesporForeground)
                if let topic = q.topic {
                  Text(topic)
                    .font(.vesporLabelMono(10))
                    .foregroundStyle(Color.vesporPrimary)
                }
              }
            }
          }
        } else if let errorMessage {
          ErrorBanner(message: errorMessage) {
            Task { await load() }
          }
        } else {
          ProgressView().tint(.vesporPrimary)
        }
      }
      .padding(16)
    }
    .vesporBackground()
    .navigationTitle(paper?.title ?? "Paper")
    .navigationBarTitleDisplayMode(.inline)
    .task { await load() }
  }

  private func load() async {
    do {
      paper = try await APIClient.shared.get("api/pyq/papers/\(paperId)")
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

// MARK: - Upload sheet

private struct PyqUploadSheet: View {
  let subjects: [Subject]
  let onUploaded: () -> Void
  @Environment(\.dismiss) private var dismiss
  @State private var urls: [URL] = []
  @State private var subjectId: String?
  @State private var year = ""
  @State private var showPicker = false
  @State private var busy = false
  @State private var errorMessage: String?

  var body: some View {
    NavigationStack {
      Form {
        Section("Papers (up to 5 — PDF or images)") {
          ForEach(urls, id: \.self) { url in
            Text(url.lastPathComponent)
              .font(.vesporCaption)
              .foregroundStyle(Color.vesporForeground)
          }
          Button(urls.isEmpty ? "Choose files" : "Add more") {
            showPicker = true
          }
        }
        Section("Details") {
          Picker("Subject", selection: Binding(
            get: { subjectId ?? "" },
            set: { subjectId = $0.isEmpty ? nil : $0 }
          )) {
            Text("None").tag("")
            ForEach(subjects) { s in Text(s.name).tag(s.id) }
          }
          TextField("Year (optional)", text: $year)
            .keyboardType(.numberPad)
        }
        if let errorMessage {
          Text(errorMessage)
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporDestructive)
        }
      }
      .navigationTitle("Upload past paper")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) {
          Button("Cancel") { dismiss() }
        }
        ToolbarItem(placement: .confirmationAction) {
          Button("Upload") { Task { await upload() } }
            .disabled(urls.isEmpty || busy)
        }
      }
      .fileImporter(
        isPresented: $showPicker,
        allowedContentTypes: [.pdf, .image],
        allowsMultipleSelection: true
      ) { result in
        switch result {
        case let .success(selected):
          urls.append(contentsOf: selected.prefix(5 - urls.count))
        case let .failure(error):
          errorMessage = error.localizedDescription
        }
      }
    }
  }

  private func upload() async {
    busy = true
    defer { busy = false }
    do {
      var fields: [String: String] = [:]
      if let subjectId { fields["subjectId"] = subjectId }
      if !year.isEmpty { fields["year"] = year }
      // One file per upload call — the server accepts up to 5 files but the
      // client uploads sequentially to keep progress simple.
      struct UploadResponse: Decodable {
        let paperId: String
        let questionCount: Int
      }
      for url in urls.prefix(5) {
        let _: UploadResponse = try await APIClient.shared.upload(
          "api/pyq/papers",
          fileField: "file",
          fileURL: url,
          mimeType: url.pathExtension.lowercased() == "pdf" ? "application/pdf" : "image/jpeg",
          fields: fields
        )
      }
      onUploaded()
      dismiss()
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

// MARK: - Generate sheet

private struct PyqGenerateSheet: View {
  let subjects: [Subject]
  let onGenerated: () -> Void
  @Environment(\.dismiss) private var dismiss
  @State private var subjectId: String?
  @State private var syllabus = ""
  @State private var count = 10
  @State private var busy = false
  @State private var errorMessage: String?

  var body: some View {
    NavigationStack {
      Form {
        Section("Practice set") {
          Picker("Subject", selection: Binding(
            get: { subjectId ?? "" },
            set: { subjectId = $0.isEmpty ? nil : $0 }
          )) {
            Text("Pick a subject").tag("")
            ForEach(subjects) { s in Text(s.name).tag(s.id) }
          }
          Stepper("Questions: \(count)", value: $count, in: 3...30)
          TextField("Syllabus context (optional)", text: $syllabus, axis: .vertical)
            .lineLimit(2...5)
        }
        if let errorMessage {
          Text(errorMessage)
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporDestructive)
        }
      }
      .navigationTitle("AI predicted set")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) {
          Button("Cancel") { dismiss() }
        }
        ToolbarItem(placement: .confirmationAction) {
          Button("Generate") { Task { await generate() } }
            .disabled(subjectId == nil || busy)
        }
      }
    }
  }

  private func generate() async {
    guard let subjectId else { return }
    busy = true
    defer { busy = false }
    do {
      struct GenerateRequest: Encodable {
        let subjectId: String
        let syllabus: String?
        let count: Int
      }
      struct GenerateResponse: Decodable {
        let paperId: String
      }
      let _: GenerateResponse = try await APIClient.shared.post(
        "api/pyq/generate",
        body: GenerateRequest(
          subjectId: subjectId,
          syllabus: syllabus.isEmpty ? nil : syllabus,
          count: count
        )
      )
      onGenerated()
      dismiss()
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

// MARK: - Models

struct PyqPaperSummary: Decodable, Identifiable {
  let id: String
  let title: String
  let year: Int?
  let examType: String
  let questionCount: Int
  let createdAt: Date
}

struct PyqPaperDetail: Decodable {
  let id: String
  let title: String
  let year: Int?
  let examType: String
  let createdAt: Date
  let questions: [PyqQuestionItem]
}

struct PyqQuestionItem: Decodable, Identifiable {
  let id: String
  let question: String
  let topic: String?
  let frequency: Int
  let predicted: Bool
}
