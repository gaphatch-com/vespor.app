import Observation
import SwiftUI
import UserNotifications

/// What Today's cards read beyond the day itself. Loaded after the day, so
/// they never hold it up.
@MainActor
@Observable
final class TodayCardsModel {
  let dates = DatesModel()
  let slots = CachedResource<[ClassSlot]>(path: "api/class-slots")
  let tasks = CachedResource<[TaskItem]>(path: "api/tasks")
  let habits = CachedResource<[Habit]>(path: "api/habits")
  let sessions = CachedResource<[StudySessionEntry]>(path: "api/study-sessions")
  private(set) var remindersOn = true

  func load(using app: AppModel) async {
    async let a: Void = dates.load(using: app)
    async let b: Void = slots.load(api: app.api, cache: app.cache)
    async let c: Void = tasks.load(api: app.api, cache: app.cache)
    async let d: Void = habits.load(api: app.api, cache: app.cache)
    async let e: Void = sessions.load(api: app.api, cache: app.cache)
    _ = await (a, b, c, d, e)
    let status = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus
    remindersOn = status == .authorized || status == .provisional
  }

  var nextExam: Assessment? {
    let today = DayKey.today()
    return Exams.upcoming(dates.assessments.value ?? [], today: today).first {
      DayKey.days(from: today, to: $0.dayKey ?? today) <= 30
    }
  }

  /// nil until everything it reads has arrived, so it never flashes up for
  /// someone who is already set up.
  var checklist: SetupChecklist? {
    guard let subjects = dates.subjects.value, let slots = slots.value, let tasks = tasks.value,
          let assessments = dates.assessments.value else { return nil }
    var done: Set<SetupChecklist.Step> = []
    if !subjects.isEmpty { done.insert(.subjects) }
    if !slots.isEmpty { done.insert(.timetable) }
    if !tasks.isEmpty { done.insert(.task) }
    if assessments.contains(where: \.isExamType) { done.insert(.exam) }
    if remindersOn { done.insert(.reminders) }
    return SetupChecklist(done: done)
  }

  /// (done, planned) for today's habits.
  var habitsToday: (done: Int, planned: Int)? {
    let today = DayKey.today()
    let due = (habits.value ?? []).filter { HabitProgress.isScheduled($0, on: today) }
    return due.isEmpty ? nil : (due.filter { HabitProgress.isDone($0, on: today) }.count, due.count)
  }

  var focusThisWeek: Int {
    StudyStats.minutesInWeek(of: .now, in: sessions.value ?? [], calendar: StudyStats.calendar)
  }
}

/// The next exam, counted in days.
struct ExamCard: View {
  let exam: Assessment
  let subject: String?

  var body: some View {
    let day = exam.dayKey ?? DayKey.today()
    let left = DayKey.days(from: DayKey.today(), to: day)
    HStack(alignment: .center, spacing: VesporSpace.xl) {
      VStack(spacing: 0) {
        if left > 1 {
          Text("\(left)").vesporFont(.number).foregroundStyle(VesporColor.ink)
          Text("days").vesporFont(.caption).foregroundStyle(VesporColor.inkMuted)
        } else {
          Text(Exams.countdown(to: day, from: DayKey.today())).vesporFont(.heading)
            .foregroundStyle(left == 0 ? VesporColor.accent : VesporColor.ink)
        }
      }
      .frame(minWidth: 56)
      VStack(alignment: .leading, spacing: 2) {
        Text(subject ?? exam.title).vesporFont(.heading).foregroundStyle(VesporColor.ink)
        Text([subject == nil ? nil : exam.title, SessionRow.dayText(day), exam.startTime()].compactMap { $0 }.joined(separator: ", "))
          .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
      }
      .multilineTextAlignment(.leading)
      Spacer(minLength: 0)
      Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
    }
    .padding(VesporSpace.xl)
    .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
    .accessibilityElement(children: .combine)
  }
}

/// Setup steps left, one tap each. Gone once done or dismissed.
struct ChecklistCard: View {
  let list: SetupChecklist
  let onStep: (SetupChecklist.Step) -> Void
  let onDismiss: () -> Void

  var body: some View {
    VStack(alignment: .leading, spacing: VesporSpace.md) {
      HStack {
        Text("Finish setting up").vesporFont(.title).foregroundStyle(VesporColor.ink)
        Spacer()
        Button(action: onDismiss) {
          Image(systemName: "xmark").foregroundStyle(VesporColor.inkMuted).frame(width: 44, height: 44)
        }
        .accessibilityLabel("Hide this checklist")
      }
      HStack(spacing: VesporSpace.xs) {
        ForEach(SetupChecklist.Step.allCases) { step in
          Capsule().fill(list.done.contains(step) ? VesporColor.ink : VesporColor.raised).frame(height: 5)
        }
      }
      .accessibilityLabel("\(list.done.count) of \(SetupChecklist.Step.allCases.count) done")
      // Only what is left: finished steps are the filled segments above.
      ForEach(SetupChecklist.Step.allCases.filter { !list.done.contains($0) }) { step in
        Button { onStep(step) } label: {
          HStack(spacing: VesporSpace.md) {
            Text(step.title).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
            Spacer(minLength: 0)
            Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(VesporColor.inkMuted)
              .accessibilityHidden(true)
          }
          .frame(minHeight: 44)
          .contentShape(Rectangle())
        }
        .buttonStyle(PressScale())
      }
    }
    .padding(VesporSpace.xl)
    .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.card, style: .continuous))
  }
}

/// A small figure that opens its screen.
struct GlanceTile: View {
  let value: String
  let caption: String
  let systemImage: String
  /// 0...1 when there is something to finish.
  var progress: Double?

  var body: some View {
    VStack(alignment: .leading, spacing: VesporSpace.md) {
      Image(systemName: systemImage).font(.title3).foregroundStyle(VesporColor.inkMuted).accessibilityHidden(true)
      VStack(alignment: .leading, spacing: 2) {
        Text(value).vesporFont(.title, weight: .heavy).monospacedDigit().foregroundStyle(VesporColor.ink)
        Text(caption).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
      }
      .multilineTextAlignment(.leading)
      if let progress {
        GeometryReader { geo in
          Capsule().fill(VesporColor.raised)
            .overlay(alignment: .leading) { Capsule().fill(VesporColor.ink).frame(width: geo.size.width * min(max(progress, 0), 1)) }
        }
        .frame(height: 5)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .padding(VesporSpace.lg)
    .background(VesporColor.surface, in: RoundedRectangle(cornerRadius: VesporRadius.control, style: .continuous))
    .accessibilityElement(children: .combine)
  }
}
