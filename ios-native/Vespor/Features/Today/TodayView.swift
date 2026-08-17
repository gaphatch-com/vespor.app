import SwiftUI

/// The Today screen — today's classes with inline marking, the open-task
/// checklist, and the attendance verdict gauge. Loads the day's records +
/// tasks + summary in parallel (well under the read rate tier), with the
/// digest briefing one tap away.
struct TodayView: View {
  @State private var date = Date()
  @State private var day: AttendanceDay?
  @State private var tasks: [TaskItem] = []
  @State private var summary: AttendanceSummary = []
  @State private var subjects: [Subject] = []
  @State private var loading = true
  @State private var errorMessage: String?

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: 16) {
          // Verdict gauge — the bunk hero.
          if let worst = summary.min(by: { ($0.percentage ?? 101) < ($1.percentage ?? 101) }) {
            VerdictGauge(row: worst)
          }

          if let errorMessage {
            ErrorBanner(message: errorMessage) {
              Task { await load() }
            }
          }

          // Today's classes with inline marking.
          VesporCard {
            VStack(alignment: .leading, spacing: 10) {
              HStack {
                Text("Classes")
                  .font(.vesporHeadline)
                  .foregroundStyle(Color.vesporForeground)
                Spacer()
                DatePicker("", selection: $date, displayedComponents: .date)
                  .labelsHidden()
                  .tint(.vesporPrimary)
                  .onChange(of: date) { Task { await loadDay() } }
              }
              if let day, !day.records.isEmpty {
                ForEach(day.records) { record in
                  ClassRow(
                    record: record,
                    subjectName: subjects.first(where: { $0.id == record.subjectId })?.name ?? "Class",
                    onMark: { status in
                      Task { await mark(record: record, status: status) }
                    }
                  )
                }
              } else if loading {
                ProgressView().frame(maxWidth: .infinity)
              } else {
                Text("No classes today.")
                  .font(.vesporCaption)
                  .foregroundStyle(Color.vesporMutedForeground)
              }
            }
          }

          // Open tasks.
          VesporCard {
            VStack(alignment: .leading, spacing: 8) {
              HStack {
                Text("Tasks")
                  .font(.vesporHeadline)
                  .foregroundStyle(Color.vesporForeground)
                Spacer()
                Text("\(tasks.filter { !$0.completed }.count) open")
                  .font(.vesporLabelMono())
                  .foregroundStyle(Color.vesporMutedForeground)
              }
              if tasks.isEmpty {
                Text("Nothing due. Nice.")
                  .font(.vesporCaption)
                  .foregroundStyle(Color.vesporMutedForeground)
              } else {
                ForEach(tasks.filter { !$0.completed }) { task in
                  Button {
                    Task { await toggle(task) }
                  } label: {
                    HStack(spacing: 10) {
                      Image(systemName: "circle")
                        .foregroundStyle(Color.vesporBorder)
                      VStack(alignment: .leading, spacing: 1) {
                        Text(task.title)
                          .font(.vesporBody)
                          .foregroundStyle(Color.vesporForeground)
                          .strikethrough(task.completed)
                        if task.overdue {
                          Text("Overdue")
                            .font(.vesporLabelMono(10))
                            .foregroundStyle(Color.vesporDestructive)
                        }
                      }
                      Spacer()
                    }
                  }
                  .buttonStyle(.plain)
                }
              }
            }
          }

          // Attendance warnings.
          let warnings = summary.filter { $0.state == "caution" || $0.state == "critical" }
          if !warnings.isEmpty {
            VesporCard {
              VStack(alignment: .leading, spacing: 8) {
                Text("Attendance")
                  .font(.vesporHeadline)
                  .foregroundStyle(Color.vesporForeground)
                ForEach(warnings) { row in
                  Text(row.margin)
                    .font(.vesporCaption)
                    .foregroundStyle(row.state == "critical" ? Color.vesporCritical : Color.vesporCaution)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
              }
            }
          }
        }
        .padding(16)
      }
      .vesporBackground()
      .navigationTitle("Today")
      .toolbar {
        ToolbarItem(placement: .topBarTrailing) {
          NavigationLink {
            DigestView()
          } label: {
            Image(systemName: "envelope.open")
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
      async let dayTask: AttendanceDay = APIClient.shared.get(
        "api/attendance/day", query: ["date": localDate(date)]
      )
      async let tasksTask: [TaskItem] = APIClient.shared.get("api/tasks")
      async let summaryTask: AttendanceSummary = APIClient.shared.get("api/attendance/summary")
      async let subjectsTask: [Subject] = APIClient.shared.get("api/subjects")
      (day, tasks, summary, subjects) = try await (dayTask, tasksTask, summaryTask, subjectsTask)
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func loadDay() async {
    do {
      day = try await APIClient.shared.get(
        "api/attendance/day", query: ["date": localDate(date)]
      )
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func mark(record: AttendanceRecord, status: String?) async {
    do {
      let _: Empty = try await APIClient.shared.post(
        "api/attendance",
        body: AttendanceMark(
          subjectId: record.subjectId,
          status: status,
          sessionStatus: nil,
          date: record.date,
          slotId: record.slotId
        )
      )
      await loadDay()
      if let fresh: AttendanceSummary = try? await APIClient.shared.get(
        "api/attendance/summary"
      ) {
        summary = fresh
      }
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func toggle(_ task: TaskItem) async {
    do {
      // tasks/[id] implements PUT, not PATCH — the wrong verb is a 405.
      let _: TaskItem = try await APIClient.shared.put(
        "api/tasks/\(task.id)", body: TaskPatch(completed: !task.completed, title: nil, details: nil, dueAt: nil, priority: nil)
      )
      if let fresh: [TaskItem] = try? await APIClient.shared.get("api/tasks") {
        tasks = fresh
      }
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

// MARK: - Class row with inline marking

private struct ClassRow: View {
  let record: AttendanceRecord
  let subjectName: String
  let onMark: (String?) -> Void

  var body: some View {
    HStack(spacing: 10) {
      Text(record.startTime)
        .font(.mono(13))
        .foregroundStyle(Color.vesporMutedForeground)
      Text(subjectName)
        .font(.vesporBody)
        .foregroundStyle(Color.vesporForeground)
      Spacer()
      // Tap cycles PRESENT → ABSENT → unmarked (null = unknown, never an
      // absence — matches the counting rules exactly).
      Button {
        switch record.status {
        case "PRESENT", "LATE", "EXCUSED": onMark("ABSENT")
        case "ABSENT": onMark(nil)
        default: onMark("PRESENT")
        }
      } label: {
        HStack(spacing: 4) {
          Image(systemName: icon)
            .font(.system(size: 13))
          Text(label)
            .font(.vesporLabelMono(10))
        }
        .foregroundStyle(color)
        .padding(.horizontal, 8)
        .padding(.vertical, 4)
        .background(color.opacity(0.14))
        .clipShape(Capsule())
      }
      .buttonStyle(.plain)
    }
  }

  private var icon: String {
    switch record.status {
    case "PRESENT", "LATE", "EXCUSED": return "checkmark"
    case "ABSENT": return "xmark"
    default: return "circle"
    }
  }

  private var label: String {
    switch record.status {
    case "PRESENT": return "Present"
    case "LATE": return "Late"
    case "EXCUSED": return "Excused"
    case "ABSENT": return "Absent"
    default: return "Unmarked"
    }
  }

  private var color: Color {
    switch record.status {
    case "PRESENT", "LATE", "EXCUSED": return .vesporSafe
    case "ABSENT": return .vesporCritical
    default: return .vesporMutedForeground
    }
  }
}

// MARK: - Verdict gauge

struct VerdictGauge: View {
  let row: AttendanceSummaryRow

  var body: some View {
    VesporCard {
      HStack(spacing: 16) {
        ZStack {
          Circle()
            .stroke(Color.vesporBorder, lineWidth: 8)
          Circle()
            .trim(from: 0, to: min(1, (row.percentage ?? 0) / 100))
            .stroke(
              row.state == "critical" ? Color.vesporCritical : row.state == "caution" ? Color.vesporCaution : Color.vesporSafe,
              style: StrokeStyle(lineWidth: 8, lineCap: .round)
            )
            .rotationEffect(.degrees(-90))
          if let pct = row.percentage {
            Text("\(Int(pct.rounded()))%")
              .font(.display(20, .heavy))
              .foregroundStyle(Color.vesporForeground)
          } else {
            Text("—")
              .font(.display(20, .heavy))
              .foregroundStyle(Color.vesporMutedForeground)
          }
        }
        .frame(width: 84, height: 84)

        VStack(alignment: .leading, spacing: 4) {
          Text(row.subjectName)
            .font(.vesporHeadline)
            .foregroundStyle(Color.vesporForeground)
          Text(row.margin)
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporMutedForeground)
          if let threshold = row.threshold {
            Text("Requirement: \(Int(threshold))%")
              .font(.vesporLabelMono(10))
              .foregroundStyle(Color.vesporMutedForeground)
          }
        }
        Spacer()
      }
    }
  }
}

// MARK: - Error banner

struct ErrorBanner: View {
  let message: String
  let retry: () -> Void

  var body: some View {
    HStack(spacing: 8) {
      Text(message)
        .font(.vesporCaption)
        .foregroundStyle(Color.vesporDestructive)
        .frame(maxWidth: .infinity, alignment: .leading)
      Button("Retry", action: retry)
        .font(.vesporLabelMono(11))
        .foregroundStyle(Color.vesporPrimary)
    }
    .padding(12)
    .background(Color.vesporDestructive.opacity(0.08))
    .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
  }
}
