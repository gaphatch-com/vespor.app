import SwiftUI

/// What a subject card leads with: the number that answers "can I skip?".
struct SubjectAnswer: Equatable {
  let figure: String
  let caption: String

  init(_ s: SubjectAttendance) {
    if s.threshold == nil || s.total == 0 {
      figure = AttendanceLine.short(s.percentage)
      caption = s.total == 0 ? "nothing counted yet" : "attended, no rule set"
    } else if s.state == .critical, let must = s.mustAttend {
      figure = "\(must)"
      caption = must == 1 ? "class to attend to recover" : "classes in a row to recover"
    } else if s.state == .critical {
      figure = AttendanceLine.short(s.percentage)
      caption = "below your requirement"
    } else {
      let spare = s.canBunk ?? 0
      figure = "\(spare)"
      caption = spare == 0 ? "to skip, the next one costs you" : spare == 1 ? "class you can skip" : "classes you can skip"
    }
  }
}

/// A subject under its requirement: full width, first on the page.
struct SubjectAlertCard: View {
  let subject: SubjectAttendance
  let nextClass: String?

  @Environment(\.dynamicTypeSize) private var dynamicTypeSize

  var body: some View {
    let answer = SubjectAnswer(subject)
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      HStack(alignment: .firstTextBaseline) {
        Text(subject.subjectName).vesporFont(.title).foregroundStyle(VesporColor.ink)
        Spacer(minLength: VesporSpace.sm)
        Text(AttendanceLine.short(subject.percentage)).vesporFont(.title).monospacedDigit().foregroundStyle(subject.state.color)
      }
      let layout = dynamicTypeSize.isAccessibilitySize
        ? AnyLayout(VStackLayout(alignment: .leading, spacing: VesporSpace.xs))
        : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: VesporSpace.sm))
      layout {
        Text(answer.figure).font(.system(size: 52, weight: .bold)).monospacedDigit().foregroundStyle(VesporColor.ink)
        Text(answer.caption).vesporFont(.heading).foregroundStyle(VesporColor.ink)
          .fixedSize(horizontal: false, vertical: true)
      }
      AttendanceBar(percentage: subject.percentage, required: subject.threshold, state: subject.state, height: 12)
      if let nextClass {
        Label("Next class \(nextClass)", systemImage: "clock").vesporFont(.callout).foregroundStyle(VesporColor.ink)
      }
    }
    .multilineTextAlignment(.leading)
    .padding(VesporSpace.xl)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(subject.state.tint, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(
      "\(subject.subjectName). \(subject.state.label), \(AttendanceLine.short(subject.percentage)). \(answer.figure) \(answer.caption)."
        + (nextClass.map { " Next class \($0)." } ?? "")
    )
  }
}

/// A subject in the grid: the number first, then whose it is.
struct SubjectTile: View {
  let subject: SubjectAttendance
  let nextClass: String?
  let grade: String?

  var body: some View {
    let answer = SubjectAnswer(subject)
    VStack(alignment: .leading, spacing: 0) {
      HStack(alignment: .firstTextBaseline) {
        Text(answer.figure).font(.system(size: 44, weight: .bold)).monospacedDigit()
          .lineLimit(1).minimumScaleFactor(0.5)
        Spacer(minLength: 0)
        if let grade {
          Text(grade).vesporFont(.callout, weight: .heavy)
            .padding(.horizontal, VesporSpace.sm).padding(.vertical, 3)
            .background(VesporColor.raised, in: Capsule())
        }
      }
      .foregroundStyle(VesporColor.ink)
      Text(answer.caption).vesporFont(.caption)
        .foregroundStyle(subject.state == .caution ? VesporColor.caution : VesporColor.inkMuted)
      Spacer(minLength: VesporSpace.lg)
      Text(subject.subjectName).vesporFont(.heading).foregroundStyle(VesporColor.ink).lineLimit(3)
      Text(nextClass ?? "No class this week").vesporFont(.caption).foregroundStyle(VesporColor.inkMuted).padding(.top, 2)
      HStack(spacing: VesporSpace.sm) {
        AttendanceBar(percentage: subject.percentage, required: subject.threshold, state: subject.state, height: 6)
        Text(AttendanceLine.short(subject.percentage)).vesporFont(.caption, weight: .bold).monospacedDigit()
          .foregroundStyle(VesporColor.ink)
      }
      .padding(.top, VesporSpace.md)
    }
    .multilineTextAlignment(.leading)
    .padding(VesporSpace.lg)
    .frame(maxWidth: .infinity, minHeight: 200, maxHeight: .infinity, alignment: .topLeading)
    .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous))
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(
      "\(subject.subjectName). \(answer.figure) \(answer.caption). \(AttendanceLine.short(subject.percentage)) attendance, \(subject.state.label)."
        + (grade.map { " Grade \($0)." } ?? "") + (nextClass.map { " Next class \($0)." } ?? "")
    )
  }
}

/// The whole term in two figures: attendance over every class, and CGPA.
struct TermSummary: View {
  let subjects: [SubjectAttendance]
  let overview: MarksOverview?

  var body: some View {
    HStack(spacing: 0) {
      Figure(value: AttendanceLine.short(SubjectAttendance.overall(subjects)), caption: "attendance overall")
        .frame(maxWidth: .infinity, alignment: .leading)
      Rectangle().fill(VesporColor.line).frame(width: 1, height: 36)
      NavigationLink { MarksListView() } label: {
        HStack {
          Figure(value: overview?.cgpa.map { MarksFormat.cgpa($0) } ?? "Add", caption: overview?.cgpa == nil ? "your first grade" : "CGPA")
          Spacer(minLength: 0)
          Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(VesporColor.inkMuted)
            .accessibilityHidden(true)
        }
        .padding(.leading, VesporSpace.xl)
        .contentShape(Rectangle())
      }
      .buttonStyle(PressScale())
      .accessibilityHint("Opens marks and grades")
      .frame(maxWidth: .infinity)
    }
  }
}
