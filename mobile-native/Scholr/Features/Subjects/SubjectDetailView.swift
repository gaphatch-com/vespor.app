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
    .scholrBackground()
    .navigationTitle(subject.name)
    .navigationBarTitleDisplayMode(.inline)
    .task { await attendance.load() }
  }

  private var header: some View {
    ScholrCard {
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
          Text(subject.name).font(.scholrTitle).foregroundStyle(Color.scholrForeground)
          HStack(spacing: 8) {
            if let code = subject.code, !code.isEmpty { Chip(text: code, tint: subject.accent) }
            if let credits = subject.creditHours { Chip(text: "\(credits) credits", tint: .scholrMutedForeground) }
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
      ScholrCard {
        HStack(spacing: 16) {
          if let bunk = attendance.bunk {
            ProgressRing(
              progress: bunk.percentage / 100,
              tint: bunk.isSafe ? .scholrTertiary : .scholrDestructive,
              lineWidth: 8,
              size: 60,
              label: Fmt.percent(bunk.percentage)
            )
            VStack(alignment: .leading, spacing: 3) {
              Text("Attendance & bunk").font(.scholrHeadline).foregroundStyle(Color.scholrForeground)
              Text(bunk.total == 0
                   ? "Log your first class"
                   : (bunk.isSafe ? "Safe · can skip \(bunk.canBunk) more" : "Attend \(bunk.mustAttend) more"))
                .font(.scholrCaption)
                .foregroundStyle(Color.scholrMutedForeground)
            }
          } else {
            ProgressView().tint(.scholrPrimary).frame(width: 60, height: 60)
            Text("Attendance & bunk").font(.scholrHeadline).foregroundStyle(Color.scholrForeground)
          }
          Spacer()
          Image(systemName: "chevron.right")
            .font(.system(size: 13, weight: .semibold))
            .foregroundStyle(Color.scholrMutedForeground)
        }
      }
    }
    .buttonStyle(.plain)
  }

  private var links: some View {
    NavigationLink {
      NotesView(subjectId: subject.id, embedded: true)
    } label: {
      ScholrCard {
        HStack(spacing: 12) {
          Image(systemName: "note.text").foregroundStyle(Color.scholrPrimary).frame(width: 24)
          Text("Notes for this subject").font(.scholrBody.weight(.medium)).foregroundStyle(Color.scholrForeground)
          Spacer()
          Image(systemName: "chevron.right")
            .font(.system(size: 13, weight: .semibold))
            .foregroundStyle(Color.scholrMutedForeground)
        }
      }
    }
    .buttonStyle(.plain)
  }
}
