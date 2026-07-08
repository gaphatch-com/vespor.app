import SwiftUI

struct AttendanceDetailView: View {
  @State private var vm: AttendanceViewModel
  @State private var projectionBunks = 1

  init(subject: Subject) {
    _vm = State(initialValue: AttendanceViewModel(subject: subject))
  }

  var body: some View {
    ScrollView {
      VStack(spacing: Metric.gap) {
        switch vm.state {
        case .loading:
          ProgressView().tint(.scholrPrimary).padding(40)
        case let .failed(message):
          ErrorStateView(message: message) { Task { await vm.load() } }
        case .loaded:
          if let bunk = vm.bunk { summary(bunk) }
          markCard
          if let bunk = vm.bunk, bunk.total > 0 { projection(bunk) }
          history
        }
      }
      .padding(16)
    }
    .scholrBackground()
    .navigationTitle(vm.subject.name)
    .navigationBarTitleDisplayMode(.inline)
    .task { await vm.load() }
    .refreshable { await vm.load() }
  }

  // MARK: Summary (the bunk verdict)

  private func summary(_ bunk: BunkResult) -> some View {
    ScholrCard {
      VStack(spacing: 16) {
        HStack(spacing: 18) {
          ProgressRing(
            progress: bunk.percentage / 100,
            tint: bunk.isSafe ? .scholrTertiary : .scholrDestructive,
            lineWidth: 10,
            size: 92,
            label: Fmt.percent(bunk.percentage)
          )
          VStack(alignment: .leading, spacing: 6) {
            Text(bunk.isSafe ? "You're safe to bunk" : "Attend more classes")
              .font(.scholrHeadline)
              .foregroundStyle(bunk.isSafe ? Color.scholrTertiary : Color.scholrDestructive)
            Text("\(bunk.attended)/\(bunk.total) attended · \(Fmt.percent(bunk.threshold)) required")
              .font(.scholrCaption)
              .foregroundStyle(Color.scholrMutedForeground)
          }
          Spacer(minLength: 0)
        }
        Divider().overlay(Color.scholrBorder)
        HStack {
          verdictStat(
            value: bunk.isSafe ? "\(bunk.canBunk)" : "\(bunk.mustAttend)",
            label: bunk.isSafe ? "more you can skip" : "you must attend",
            tint: bunk.isSafe ? .scholrTertiary : .scholrDestructive
          )
          Divider().frame(height: 34).overlay(Color.scholrBorder)
          verdictStat(value: "\(bunk.total)", label: "classes logged", tint: .scholrPrimary)
        }
      }
    }
  }

  private func verdictStat(value: String, label: String, tint: Color) -> some View {
    VStack(spacing: 2) {
      Text(value).font(.scholrStat(26)).foregroundStyle(tint)
      Text(label).font(.scholrCaption).foregroundStyle(Color.scholrMutedForeground)
    }
    .frame(maxWidth: .infinity)
  }

  // MARK: Mark today

  private var markCard: some View {
    ScholrCard {
      VStack(alignment: .leading, spacing: 12) {
        Text("Mark today").font(.scholrHeadline).foregroundStyle(Color.scholrForeground)
        HStack(spacing: 10) {
          ForEach(AttendanceStatus.allCases, id: \.self) { status in
            Button {
              Task { await vm.mark(status) }
            } label: {
              Text(status.label)
                .font(.scholrCaption.weight(.semibold))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 10)
                .background(status.tint.opacity(0.15))
                .foregroundStyle(status.tint)
                .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
            }
            .disabled(vm.marking)
          }
        }
        if let error = vm.actionError {
          Text(error).font(.scholrCaption).foregroundStyle(Color.scholrDestructive)
        }
      }
    }
  }

  // MARK: Projection

  private func projection(_ bunk: BunkResult) -> some View {
    ScholrCard {
      VStack(alignment: .leading, spacing: 10) {
        Text("What if I skip more?").font(.scholrHeadline).foregroundStyle(Color.scholrForeground)
        Stepper("Skip \(projectionBunks) more", value: $projectionBunks, in: 1...30)
          .font(.scholrBody)
        let projected = bunk.projectedPercentage(futureBunks: projectionBunks)
        HStack {
          Text("Projected attendance")
            .font(.scholrCaption).foregroundStyle(Color.scholrMutedForeground)
          Spacer()
          Text(Fmt.percent(projected, decimals: 1))
            .font(.scholrHeadline)
            .foregroundStyle(projected >= bunk.threshold ? Color.scholrTertiary : Color.scholrDestructive)
        }
      }
    }
  }

  // MARK: History

  @ViewBuilder
  private var history: some View {
    if let records = vm.response?.records, !records.isEmpty {
      ScholrCard {
        VStack(alignment: .leading, spacing: 10) {
          Text("Recent").font(.scholrHeadline).foregroundStyle(Color.scholrForeground)
          ForEach(records.prefix(12)) { record in
            HStack {
              Circle().fill(record.status.tint).frame(width: 8, height: 8)
              Text(Fmt.mediumDate(record.date))
                .font(.scholrBody).foregroundStyle(Color.scholrForeground)
              Spacer()
              Text(record.status.label)
                .font(.scholrCaption.weight(.semibold))
                .foregroundStyle(record.status.tint)
            }
          }
        }
      }
    }
  }
}

// MARK: - Attendance tab: list of subjects

struct AttendanceOverviewView: View {
  @State private var vm = SubjectsViewModel()

  var body: some View {
    NavigationStack {
      Group {
        switch vm.state {
        case .loading:
          ProgressView().tint(.scholrPrimary).frame(maxWidth: .infinity, maxHeight: .infinity)
        case let .failed(message):
          ErrorStateView(message: message) { Task { await vm.load() } }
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
                    AttendanceSubjectRow(subject: subject)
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
      .scholrBackground()
      .navigationTitle("Attendance")
      .task { await vm.load() }
      .refreshable { await vm.load() }
    }
  }
}

/// A subject row that lazily loads its own attendance % ring.
struct AttendanceSubjectRow: View {
  let subject: Subject
  @State private var bunk: BunkResult?

  var body: some View {
    ScholrCard {
      HStack(spacing: 14) {
        if let bunk {
          ProgressRing(
            progress: bunk.percentage / 100,
            tint: bunk.isSafe ? .scholrTertiary : .scholrDestructive,
            lineWidth: 6,
            size: 48,
            label: Fmt.percent(bunk.percentage)
          )
        } else {
          ProgressRing(progress: 0, tint: .scholrBorder, lineWidth: 6, size: 48, label: "–")
        }
        VStack(alignment: .leading, spacing: 3) {
          Text(subject.name).font(.scholrHeadline).foregroundStyle(Color.scholrForeground)
          if let bunk {
            Text(bunk.total == 0
                 ? "No classes logged yet"
                 : (bunk.isSafe ? "Can skip \(bunk.canBunk) more" : "Attend \(bunk.mustAttend) more"))
              .font(.scholrCaption)
              .foregroundStyle(Color.scholrMutedForeground)
          }
        }
        Spacer()
        Image(systemName: "chevron.right")
          .font(.system(size: 13, weight: .semibold))
          .foregroundStyle(Color.scholrMutedForeground)
      }
    }
    .task {
      if bunk == nil {
        do {
          let r: AttendanceResponse = try await APIClient.shared.get(
            "/api/attendance", query: ["subjectId": subject.id]
          )
          bunk = BunkCalculator.from(records: r.records, threshold: r.threshold)
        } catch { /* leave placeholder ring */ }
      }
    }
  }
}
