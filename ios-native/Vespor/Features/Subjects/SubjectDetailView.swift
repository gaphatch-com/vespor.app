import SwiftUI

/// One subject — attendance verdict + bunk calculator + mark history, and the
/// subject's notes. Marks move here in Phase 2 via the Marks tab.
struct SubjectDetailView: View {
  let subjectId: String
  let subjectName: String

  @State private var summaryRow: AttendanceSummaryRow?
  @State private var records: [AttendanceRecord] = []
  @State private var notes: [Note] = []
  @State private var loading = true
  @State private var errorMessage: String?
  @State private var showBunk = false

  var body: some View {
    ScrollView {
      VStack(spacing: 16) {
        if let summaryRow {
          VerdictGauge(row: summaryRow)
          Button {
            showBunk = true
          } label: {
            Text("Bunk calculator")
              .font(.vesporHeadline)
              .frame(maxWidth: .infinity)
              .padding(.vertical, 8)
              .foregroundStyle(Color.vesporPrimaryForeground)
          }
          .buttonStyle(.borderedProminent)
          .tint(.vesporPrimary)
        }

        if let errorMessage {
          ErrorBanner(message: errorMessage) {
            Task { await load() }
          }
        }

        VesporCard {
          VStack(alignment: .leading, spacing: 8) {
            Text("Mark history")
              .font(.vesporHeadline)
              .foregroundStyle(Color.vesporForeground)
            if records.isEmpty {
              Text("No classes marked yet.")
                .font(.vesporCaption)
                .foregroundStyle(Color.vesporMutedForeground)
            } else {
              ForEach(records) { record in
                HStack {
                  Text(record.date)
                    .font(.mono(12))
                    .foregroundStyle(Color.vesporMutedForeground)
                  Spacer()
                  Text(statusLabel(record.status))
                    .font(.vesporLabelMono(10))
                    .foregroundStyle(statusColor(record.status))
                }
              }
            }
          }
        }

        VesporCard {
          VStack(alignment: .leading, spacing: 8) {
            HStack {
              Text("Notes")
                .font(.vesporHeadline)
                .foregroundStyle(Color.vesporForeground)
              Spacer()
              NavigationLink {
                NoteEditorView(subjectId: subjectId)
              } label: {
                Image(systemName: "square.and.pencil")
                  .foregroundStyle(Color.vesporPrimary)
              }
            }
            if notes.isEmpty {
              Text("No notes for this subject yet.")
                .font(.vesporCaption)
                .foregroundStyle(Color.vesporMutedForeground)
            } else {
              ForEach(notes) { note in
                NavigationLink {
                  NoteEditorView(noteId: note.id, subjectId: subjectId)
                } label: {
                  HStack {
                    Text(note.title?.isEmpty == false ? note.title! : "Untitled")
                      .font(.vesporBody)
                      .foregroundStyle(Color.vesporForeground)
                    Spacer()
                    if note.pinned == true {
                      Image(systemName: "pin.fill")
                        .font(.system(size: 11))
                        .foregroundStyle(Color.vesporPrimary)
                    }
                  }
                }
                .buttonStyle(.plain)
              }
            }
          }
        }
      }
      .padding(16)
    }
    .vesporBackground()
    .navigationTitle(subjectName)
    .navigationBarTitleDisplayMode(.inline)
    .sheet(isPresented: $showBunk) {
      if let summaryRow {
        BunkCalculatorView(row: summaryRow)
      }
    }
    .task { await load() }
    .refreshable { await load() }
  }

  private func load() async {
    loading = true
    defer { loading = false }
    do {
      async let summary: AttendanceSummary = APIClient.shared.get("api/attendance/summary")
      async let recordsAll: AttendanceDay = APIClient.shared.get(
        "api/attendance", query: ["subjectId": subjectId]
      )
      async let notesTask: [Note] = APIClient.shared.get("api/notes")
      let (summaryRows, recs, allNotes) = try await (summary, recordsAll, notesTask)
      summaryRow = summaryRows.first { $0.subjectId == subjectId }
      records = recs.records
      notes = allNotes.filter { $0.subjectId == subjectId }
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func statusLabel(_ status: String?) -> String {
    switch status {
    case "PRESENT": return "Present"
    case "LATE": return "Late"
    case "EXCUSED": return "Excused"
    case "ABSENT": return "Absent"
    default: return "Unmarked"
    }
  }

  private func statusColor(_ status: String?) -> Color {
    switch status {
    case "PRESENT", "LATE", "EXCUSED": return .vesporSafe
    case "ABSENT": return .vesporCritical
    default: return .vesporMutedForeground
    }
  }
}
