import SwiftUI

/// The month: exams, deadlines and days off on a calendar, and what the
/// chosen day holds underneath.
struct MonthView: View {
  let plan: PlanModel
  let dates: DatesModel
  let onOpenExam: (Assessment) -> Void

  @Environment(AppModel.self) private var app
  @State private var selected = DayKey.today()
  @State private var shown: (year: Int, month: Int) = {
    let parts = DayKey.today().split(separator: "-").compactMap { Int($0) }
    return (parts[0], parts[1])
  }()

  var body: some View {
    let exams = Dictionary(grouping: (dates.assessments.value ?? []).filter(\.isExamType)) { $0.dayKey ?? "" }
    let tasks = Dictionary(grouping: (plan.tasks.value ?? []).filter { !$0.completed && $0.dueAt != nil }) {
      DayKey.key(of: $0.dueAt ?? .now, calendar: .current)
    }
    let breaks = HolidayBreak.group(dates.holidays.value ?? [])
    let off = Dictionary(breaks.flatMap { b in b.days.map { ($0.dayKey, b) } }, uniquingKeysWith: { a, _ in a })

    VStack(alignment: .leading, spacing: VesporSpace.xl) {
      header
      grid(exams: exams, tasks: tasks, off: off)
      legend
      dayDetail(exams: exams[selected] ?? [], tasks: tasks[selected] ?? [], off: off[selected])
    }
  }

  private var header: some View {
    HStack {
      Text(title).vesporFont(.title).foregroundStyle(VesporColor.ink).accessibilityAddTraits(.isHeader)
      Spacer()
      Button("Today") { go(to: DayKey.today()) }
        .vesporFont(.callout, weight: .bold).foregroundStyle(VesporColor.ink).frame(minHeight: 44)
      step(-1, "chevron.left", "Previous month")
      step(1, "chevron.right", "Next month")
    }
  }

  private func step(_ by: Int, _ icon: String, _ label: String) -> some View {
    Button {
      let index = shown.year * 12 + shown.month - 1 + by
      shown = (index / 12, index % 12 + 1)
    } label: {
      Image(systemName: icon).frame(width: 44, height: 44).foregroundStyle(VesporColor.ink)
    }
    .accessibilityLabel(label)
  }

  private var title: String {
    let first = ClassTime.date(day: String(format: "%04d-%02d-01", shown.year, shown.month), hm: "12:00", calendar: .current) ?? .now
    return first.formatted(.dateTime.month(.wide).year())
  }

  private func go(to day: String) {
    let parts = day.split(separator: "-").compactMap { Int($0) }
    shown = (parts[0], parts[1])
    selected = day
  }

  private func grid(exams: [String: [Assessment]], tasks: [String: [TaskItem]], off: [String: HolidayBreak]) -> some View {
    let month = String(format: "%04d-%02d", shown.year, shown.month)
    return LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 2), count: 7), spacing: 2) {
      ForEach(Weekday.allCases) { day in
        Text(String(day.short.prefix(1))).vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
          .frame(height: 24).accessibilityHidden(true)
      }
      ForEach(MonthGrid.days(year: shown.year, month: shown.month), id: \.self) { day in
        cell(
          day, inMonth: day.hasPrefix(month), exams: exams[day]?.count ?? 0, tasks: tasks[day]?.count ?? 0, off: off[day]
        )
      }
    }
    .sensoryFeedback(.selection, trigger: selected)
  }

  private func cell(_ day: String, inMonth: Bool, exams: Int, tasks: Int, off: HolidayBreak?) -> some View {
    let isSelected = day == selected
    let isToday = day == DayKey.today()
    return Button { selected = day } label: {
      VStack(spacing: 3) {
        Text(String(Int(day.suffix(2)) ?? 0))
          .vesporFont(.body, weight: isToday || isSelected ? .heavy : .medium)
          .monospacedDigit()
          .lineLimit(1).minimumScaleFactor(0.5)
          .foregroundStyle(isSelected ? VesporColor.bg : isToday ? VesporColor.accent : inMonth && off == nil ? VesporColor.ink : VesporColor.inkMuted)
        HStack(spacing: 3) {
          if exams > 0 { RoundedRectangle(cornerRadius: 1.5).frame(width: 7, height: 7) }
          if tasks > 0 { Circle().frame(width: 6, height: 6) }
        }
        .foregroundStyle(isSelected ? VesporColor.bg : VesporColor.ink)
        .frame(height: 7)
      }
      .frame(maxWidth: .infinity, minHeight: 48)
      .background {
        if isSelected {
          RoundedRectangle(cornerRadius: 14, style: .continuous).fill(VesporColor.ink)
        } else if off != nil {
          RoundedRectangle(cornerRadius: 14, style: .continuous).fill(VesporColor.raised)
        }
      }
      .opacity(inMonth ? 1 : 0.45)
      .contentShape(Rectangle())
    }
    .buttonStyle(.plain)
    .accessibilityLabel([
      SessionRow.dayText(day), isToday ? "today" : nil, off?.title,
      exams > 0 ? "\(exams) \(exams == 1 ? "exam" : "exams")" : nil,
      tasks > 0 ? "\(tasks) \(tasks == 1 ? "task" : "tasks") due" : nil,
    ].compactMap { $0 }.joined(separator: ", "))
    .accessibilityAddTraits(isSelected ? .isSelected : [])
  }

  private var legend: some View {
    HStack(spacing: VesporSpace.lg) {
      key("Exam") { RoundedRectangle(cornerRadius: 1.5).fill(VesporColor.ink).frame(width: 7, height: 7) }
      key("Task due") { Circle().fill(VesporColor.ink).frame(width: 6, height: 6) }
      key("Holiday") { RoundedRectangle(cornerRadius: 4).fill(VesporColor.raised).frame(width: 16, height: 12) }
    }
    .accessibilityHidden(true)
  }

  private func key<Mark: View>(_ text: String, @ViewBuilder _ mark: () -> Mark) -> some View {
    HStack(spacing: VesporSpace.xs) {
      mark()
      Text(text).vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
    }
  }

  @ViewBuilder private func dayDetail(exams: [Assessment], tasks: [TaskItem], off: HolidayBreak?) -> some View {
    let classes = off == nil ? Timetable.slots(on: selected, from: plan.slots.value ?? []) : []
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      SectionHeader(title: selected == DayKey.today() ? "Today" : SessionRow.dayText(selected))
      if let off {
        HStack {
          Label("\(off.title), no classes", systemImage: "sun.max").vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
          Spacer()
          Button("Remove") { Task { await dates.remove(off, using: app); await plan.load(using: app) } }
            .vesporFont(.callout, weight: .bold).foregroundStyle(VesporColor.inkMuted).frame(minHeight: 44)
            .accessibilityLabel(off.days.count > 1 ? "Remove the whole break, \(off.days.count) days" : "Remove \(off.title)")
        }
      }
      ForEach(exams) { exam in
        Button { onOpenExam(exam) } label: { ExamRow(exam: exam, subject: dates.subjectName(exam.subjectId)) }
          .buttonStyle(PressScale())
      }
      ForEach(tasks) { task in
        Label {
          VStack(alignment: .leading, spacing: 2) {
            Text(task.title).vesporFont(.body, weight: .bold)
            if let due = task.dueAt {
              Text("Due \(due.formatted(date: .omitted, time: .shortened))").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
            }
          }
        } icon: { Image(systemName: "checklist").foregroundStyle(VesporColor.inkMuted) }
          .foregroundStyle(VesporColor.ink)
      }
      ForEach(classes) { slot in
        HStack(spacing: VesporSpace.md) {
          Text(slot.startTime).vesporFont(.callout, weight: .bold).monospacedDigit().foregroundStyle(VesporColor.inkMuted)
          Text(slot.subject?.name ?? plan.subjectName(slot.subjectId) ?? "Class").vesporFont(.body).foregroundStyle(VesporColor.ink)
        }
        .accessibilityElement(children: .combine)
      }
      if off == nil, exams.isEmpty, tasks.isEmpty, classes.isEmpty {
        Text("Nothing on this day.").vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
      }
    }
  }
}
