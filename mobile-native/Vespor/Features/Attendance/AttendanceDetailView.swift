import SwiftUI

struct AttendanceDetailView: View {
  let subject: Subject
  @Environment(DataStore.self) private var store
  @State private var projectionBunks = 1
  @State private var marking = false
  @State private var actionError: String?

  init(subject: Subject) { self.subject = subject }

  private var response: AttendanceResponse? { store.attendanceBySubject[subject.id] }
  private var bunk: BunkResult? { store.bunk(for: subject.id) }

  var body: some View {
    ScrollView {
      VStack(spacing: Metric.gap) {
        switch store.attendanceState(for: subject.id) {
        case .loading:
          ProgressView().tint(.vesporPrimary).padding(40)
        case let .failed(message):
          ErrorStateView(message: message) {
            Task { await store.refreshAttendance(subjectId: subject.id) }
          }
        case .loaded:
          if let bunk { summary(bunk) }
          markCard
          if let bunk, bunk.total > 0 { projection(bunk) }
          history
        }
      }
      .padding(16)
    }
    .vesporBackground()
    .navigationTitle(subject.name)
    .navigationBarTitleDisplayMode(.inline)
    .task { await store.loadAttendance(subjectId: subject.id) }
    .refreshable { await store.refreshAttendance(subjectId: subject.id) }
  }

  private func mark(_ status: AttendanceStatus) async {
    marking = true
    actionError = nil
    do {
      try await store.markAttendance(subjectId: subject.id, status: status)
    } catch {
      actionError = error.localizedDescription
    }
    marking = false
  }

  // MARK: Summary (the bunk verdict)

  private func summary(_ bunk: BunkResult) -> some View {
    VesporCard {
      VStack(spacing: 16) {
        HStack(spacing: 18) {
          ProgressRing(
            progress: bunk.percentage / 100,
            tint: bunk.isSafe ? .vesporTertiary : .vesporDestructive,
            lineWidth: 10,
            size: 92,
            label: Fmt.percent(bunk.percentage)
          )
          VStack(alignment: .leading, spacing: 6) {
            Text(bunk.isSafe ? "You're safe to bunk" : "Attend more classes")
              .font(.vesporHeadline)
              .foregroundStyle(bunk.isSafe ? Color.vesporTertiary : Color.vesporDestructive)
            Text("\(bunk.attended)/\(bunk.total) attended · \(Fmt.percent(bunk.threshold)) required")
              .font(.vesporCaption)
              .foregroundStyle(Color.vesporMutedForeground)
          }
          Spacer(minLength: 0)
        }
        Divider().overlay(Color.vesporBorder)
        HStack {
          verdictStat(
            value: bunk.isSafe ? "\(bunk.canBunk)" : "\(bunk.mustAttend)",
            label: bunk.isSafe ? "more you can skip" : "you must attend",
            tint: bunk.isSafe ? .vesporTertiary : .vesporDestructive
          )
          Divider().frame(height: 34).overlay(Color.vesporBorder)
          verdictStat(value: "\(bunk.total)", label: "classes logged", tint: .vesporPrimary)
        }
      }
    }
  }

  private func verdictStat(value: String, label: String, tint: Color) -> some View {
    VStack(spacing: 2) {
      Text(value).font(.vesporStat(26)).foregroundStyle(tint)
      Text(label).font(.vesporCaption).foregroundStyle(Color.vesporMutedForeground)
    }
    .frame(maxWidth: .infinity)
  }

  // MARK: Mark today

  private var markCard: some View {
    VesporCard {
      VStack(alignment: .leading, spacing: 12) {
        Text("Mark today").font(.vesporHeadline).foregroundStyle(Color.vesporForeground)
        HStack(spacing: 10) {
          ForEach(AttendanceStatus.allCases, id: \.self) { status in
            Button {
              Task { await mark(status) }
            } label: {
              Text(status.label)
                .font(.vesporCaption.weight(.semibold))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 10)
                .background(status.tint.opacity(0.15))
                .foregroundStyle(status.tint)
                .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
            }
            .disabled(marking)
          }
        }
        if let actionError {
          Text(actionError).font(.vesporCaption).foregroundStyle(Color.vesporDestructive)
        }
      }
    }
  }

  // MARK: Projection

  private func projection(_ bunk: BunkResult) -> some View {
    VesporCard {
      VStack(alignment: .leading, spacing: 10) {
        Text("What if I skip more?").font(.vesporHeadline).foregroundStyle(Color.vesporForeground)
        Stepper("Skip \(projectionBunks) more", value: $projectionBunks, in: 1...30)
          .font(.vesporBody)
        let projected = bunk.projectedPercentage(futureBunks: projectionBunks)
        HStack {
          Text("Projected attendance")
            .font(.vesporCaption).foregroundStyle(Color.vesporMutedForeground)
          Spacer()
          Text(Fmt.percent(projected, decimals: 1))
            .font(.vesporHeadline)
            .foregroundStyle(projected >= bunk.threshold ? Color.vesporTertiary : Color.vesporDestructive)
        }
      }
    }
  }

  // MARK: History

  @ViewBuilder
  private var history: some View {
    if let records = response?.records, !records.isEmpty {
      VesporCard {
        VStack(alignment: .leading, spacing: 10) {
          Text("Recent").font(.vesporHeadline).foregroundStyle(Color.vesporForeground)
          ForEach(records.prefix(12)) { record in
            HStack {
              Circle().fill(record.status.tint).frame(width: 8, height: 8)
              Text(Fmt.mediumDate(record.date))
                .font(.vesporBody).foregroundStyle(Color.vesporForeground)
              Spacer()
              Text(record.status.label)
                .font(.vesporCaption.weight(.semibold))
                .foregroundStyle(record.status.tint)
            }
          }
        }
      }
    }
  }
}

// MARK: - Attendance tab: list of subjects with their bunk verdict
//
// Reads the per-subject attendance the store prefetched on sign-in and computes
// each verdict locally with BunkCalculator (the same logic the detail view uses),
// so the tab needs no extra per-subject network calls.

struct AttendanceOverviewView: View {
  @Environment(DataStore.self) private var store

  var body: some View {
    NavigationStack {
      Group {
        switch store.subjectsState {
        case .loading:
          ProgressView().tint(.vesporPrimary).frame(maxWidth: .infinity, maxHeight: .infinity)
        case let .failed(message):
          ErrorStateView(message: message) { Task { await store.refreshOverview() } }
        case let .loaded(subjects):
          if subjects.isEmpty {
            EmptyStateView(
              systemImage: "chart.pie",
              title: "No subjects to track",
              message: "Add subjects first, then log attendance to unlock the bunk calculator."
            )
          } else {
            ScrollView {
              LazyVStack(spacing: Metric.gap) {
                ForEach(subjects) { subject in
                  NavigationLink(value: subject) {
                    AttendanceSubjectRow(subject: subject, bunk: store.bunk(for: subject.id))
                  }
                  .buttonStyle(.plain)
                }
              }
              .padding(16)
            }
            .navigationDestination(for: Subject.self) { AttendanceDetailView(subject: $0) }
          }
        }
      }
      .vesporBackground()
      .navigationTitle("Attendance")
      .task { await store.refreshOverview() }
      .refreshable { await store.refreshOverview() }
    }
  }
}

/// A subject row with its pre-loaded bunk verdict (no lazy fetch needed).
struct AttendanceSubjectRow: View {
  let subject: Subject
  let bunk: BunkResult?

  var body: some View {
    VesporCard {
      HStack(spacing: 14) {
        if let bunk {
          ProgressRing(
            progress: bunk.percentage / 100,
            tint: bunk.isSafe ? .vesporTertiary : .vesporDestructive,
            lineWidth: 6,
            size: 48,
            label: Fmt.percent(bunk.percentage)
          )
        } else {
          ProgressRing(progress: 0, tint: .vesporBorder, lineWidth: 6, size: 48, label: "–")
        }
        VStack(alignment: .leading, spacing: 3) {
          Text(subject.name).font(.vesporHeadline).foregroundStyle(Color.vesporForeground)
          if let bunk {
            Text(bunk.total == 0
                 ? "No classes logged yet"
                 : (bunk.isSafe ? "Can skip \(bunk.canBunk) more" : "Attend \(bunk.mustAttend) more"))
              .font(.vesporCaption)
              .foregroundStyle(Color.vesporMutedForeground)
          } else {
            Text("Loading…")
              .font(.vesporCaption)
              .foregroundStyle(Color.vesporMutedForeground)
          }
        }
        Spacer()
        Image(systemName: "chevron.right")
          .font(.system(size: 13, weight: .semibold))
          .foregroundStyle(Color.vesporMutedForeground)
      }
    }
  }
}
