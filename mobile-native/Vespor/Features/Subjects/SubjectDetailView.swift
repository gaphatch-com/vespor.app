import SwiftUI

struct SubjectDetailView: View {
  let subject: Subject
  @State private var attendance: AttendanceViewModel

  init(subject: Subject) {
    self.subject = subject
    _attendance = State(initialValue: AttendanceViewModel(subject: subject))
  }

  var body: some View {
    ScrollView {
      VStack(spacing: Metric.gap) {
        header
        attendanceSummary
        links
      }
      .padding(16)
    }
    .vesporBackground()
    .navigationTitle(subject.name)
    .navigationBarTitleDisplayMode(.inline)
    .task { await attendance.load() }
  }

  private var header: some View {
    VesporCard {
      HStack(spacing: 16) {
        RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
          .fill(subject.accent.opacity(0.18))
          .frame(width: 60, height: 60)
          .overlay(
            Text(subject.initials)
              .font(.display(22, .heavy))
              .foregroundStyle(subject.accent)
          )
        VStack(alignment: .leading, spacing: 4) {
          Text(subject.name).font(.vesporTitle).foregroundStyle(Color.vesporForeground)
          HStack(spacing: 8) {
            if let code = subject.code, !code.isEmpty { Chip(text: code, tint: subject.accent) }
            if let credits = subject.creditHours { Chip(text: "\(credits) credits", tint: .vesporMutedForeground) }
          }
        }
        Spacer()
      }
    }
  }

  @ViewBuilder
  private var attendanceSummary: some View {
    NavigationLink {
      AttendanceDetailView(subject: subject)
    } label: {
      VesporCard {
        HStack(spacing: 16) {
          if let bunk = attendance.bunk {
            ProgressRing(
              progress: bunk.percentage / 100,
              tint: bunk.isSafe ? .vesporTertiary : .vesporDestructive,
              lineWidth: 8,
              size: 60,
              label: Fmt.percent(bunk.percentage)
            )
            VStack(alignment: .leading, spacing: 3) {
              Text("Attendance & bunk").font(.vesporHeadline).foregroundStyle(Color.vesporForeground)
              Text(bunk.total == 0
                   ? "Log your first class"
                   : (bunk.isSafe ? "Safe · can skip \(bunk.canBunk) more" : "Attend \(bunk.mustAttend) more"))
                .font(.vesporCaption)
                .foregroundStyle(Color.vesporMutedForeground)
            }
          } else {
            ProgressView().tint(.vesporPrimary).frame(width: 60, height: 60)
            Text("Attendance & bunk").font(.vesporHeadline).foregroundStyle(Color.vesporForeground)
          }
          Spacer()
          Image(systemName: "chevron.right")
            .font(.system(size: 13, weight: .semibold))
            .foregroundStyle(Color.vesporMutedForeground)
        }
      }
    }
    .buttonStyle(.plain)
  }

  private var links: some View {
    NavigationLink {
      NotesView(subjectId: subject.id, embedded: true)
    } label: {
      VesporCard {
        HStack(spacing: 12) {
          Image(systemName: "note.text").foregroundStyle(Color.vesporPrimary).frame(width: 24)
          Text("Notes for this subject").font(.vesporBody.weight(.medium)).foregroundStyle(Color.vesporForeground)
          Spacer()
          Image(systemName: "chevron.right")
            .font(.system(size: 13, weight: .semibold))
            .foregroundStyle(Color.vesporMutedForeground)
        }
      }
    }
    .buttonStyle(.plain)
  }
}
