import SwiftUI
import UserNotifications

/// A focus countdown. The timer lives on wall-clock time and is saved, so it
/// keeps going while the app is in the background or the sheet is closed.
/// A finished session (or one stopped after a minute or more) is logged.
struct FocusView: View {
  let subjects: [SubjectRef]
  let sessions: [StudySessionEntry]
  let onLog: (Int, String?) -> Void

  @AppStorage(FocusTimerStore.timerKey) private var saved = Data()
  @AppStorage(FocusTimerStore.subjectKey) private var savedSubjectId = ""
  @State private var minutes = 25
  @Environment(\.dismiss) private var dismiss
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  private var timer: FocusTimer? {
    get { try? JSONDecoder().decode(FocusTimer.self, from: saved) }
  }

  private func store(_ timer: FocusTimer?) {
    saved = timer.flatMap { try? JSONEncoder().encode($0) } ?? Data()
    FocusTimerStore.scheduleEnd(of: timer)
  }

  private var subjectId: String? { savedSubjectId.isEmpty ? nil : savedSubjectId }

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: VesporSpace.xxl) {
          if let timer {
            running(timer)
          } else {
            setup
          }
          stats
        }
        .padding(VesporSpace.gutter)
      }
      .background(VesporColor.bg)
      .navigationTitle("Focus")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } }
      }
    }
  }

  // MARK: Setup

  private var setup: some View {
    VStack(spacing: VesporSpace.lg) {
      Text(StudyStats.text(minutes)).vesporFont(.number).foregroundStyle(VesporColor.ink)
      HStack(spacing: VesporSpace.sm) {
        ForEach([25, 50], id: \.self) { preset in
          Button { minutes = preset } label: {
            Chip(text: "\(preset) min", tone: minutes == preset ? .selected : .neutral)
              .frame(minHeight: 44)
          }
          .accessibilityAddTraits(minutes == preset ? .isSelected : [])
        }
      }
      Stepper("Minutes: \(minutes)", value: $minutes, in: 5...180, step: 5)
        .vesporFont(.body)
      Picker("Subject", selection: $savedSubjectId) {
        Text("No subject").tag("")
        ForEach(subjects) { Text($0.name).tag($0.id) }
      }
      .pickerStyle(.menu)
      PillButton(title: "Start", systemImage: "play.fill", fullWidth: true) {
        store(.start(minutes: minutes, at: .now))
      }
    }
  }

  // MARK: Running

  private func running(_ timer: FocusTimer) -> some View {
    TimelineView(.periodic(from: .now, by: 1)) { context in
      let now = context.date
      let remaining = timer.remaining(at: now)
      let progress = 1 - remaining / timer.duration
      VStack(spacing: VesporSpace.lg) {
        ZStack {
          Circle().stroke(VesporColor.line, lineWidth: 14)
          Circle()
            .trim(from: 0, to: progress)
            .stroke(VesporColor.accent, style: StrokeStyle(lineWidth: 14, lineCap: .round))
            .rotationEffect(.degrees(-90))
            .animation(reduceMotion ? nil : .linear(duration: 1), value: progress)
          VStack(spacing: VesporSpace.xs) {
            Text(clock(remaining)).vesporFont(.number).monospacedDigit().foregroundStyle(VesporColor.ink)
            Text(timer.isFinished(at: now) ? "Done" : timer.isRunning ? "Focusing" : "Paused")
              .vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
          }
        }
        .frame(width: 220, height: 220)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(clock(remaining)) left, \(timer.isRunning ? "running" : "paused")")

        if let name = subjects.first(where: { $0.id == subjectId })?.name {
          Chip(text: name, systemImage: "books.vertical")
        }

        if timer.isFinished(at: now) {
          PillButton(title: "Log \(StudyStats.text(Int(timer.duration / 60)))", systemImage: "checkmark", fullWidth: true) {
            finish(minutes: Int(timer.duration / 60))
          }
        } else {
          HStack(spacing: VesporSpace.md) {
            PillButton(
              title: timer.isRunning ? "Pause" : "Resume",
              systemImage: timer.isRunning ? "pause.fill" : "play.fill", fullWidth: true
            ) {
              var t = timer
              if t.isRunning { t.pause(at: .now) } else { t.resume(at: .now) }
              store(t)
            }
            PillButton(title: "Stop", systemImage: "stop.fill", style: .secondary, fullWidth: true) {
              finish(minutes: timer.elapsedMinutes(at: .now))
            }
          }
          Text("Stopping logs the minutes you've done, if there's at least one.")
            .vesporFont(.caption).foregroundStyle(VesporColor.inkMuted).multilineTextAlignment(.center)
        }
      }
    }
  }

  private func finish(minutes done: Int) {
    if done >= 1 {
      onLog(done, subjectId)
    }
    store(nil)
  }

  private func clock(_ seconds: TimeInterval) -> String {
    let s = Int(seconds.rounded(.up))
    return String(format: "%02d:%02d", s / 60, s % 60)
  }

  // MARK: Stats

  private var stats: some View {
    let today = StudyStats.minutes(on: .now, in: sessions, calendar: StudyStats.calendar)
    let week = StudyStats.minutesInWeek(of: .now, in: sessions, calendar: StudyStats.calendar)
    return HStack(spacing: VesporSpace.md) {
      stat(StudyStats.text(today), "Today")
      stat(StudyStats.text(week), "This week")
    }
  }

  private func stat(_ value: String, _ caption: String) -> some View {
    Card {
      VStack(alignment: .leading, spacing: VesporSpace.xs) {
        Text(value).vesporFont(.heading).foregroundStyle(VesporColor.ink)
        Text(caption).vesporFont(.callout).foregroundStyle(VesporColor.inkMuted)
      }
    }
    .accessibilityElement(children: .combine)
  }
}

/// Where the running timer is kept, and the notification for when it ends:
/// a countdown nobody hears finish is not much use with the phone face down.
enum FocusTimerStore {
  static let timerKey = "focus.timer"
  static let subjectKey = "focus.subjectId"
  private static let notificationId = "focus.end"

  static func scheduleEnd(of timer: FocusTimer?, now: Date = .now) {
    let center = UNUserNotificationCenter.current()
    center.removePendingNotificationRequests(withIdentifiers: [notificationId])
    guard let timer, timer.isRunning else { return }
    let remaining = timer.remaining(at: now)
    guard remaining >= 1 else { return }
    let content = UNMutableNotificationContent()
    content.title = "Focus session done"
    content.body = "\(StudyStats.text(Int(timer.duration / 60))) finished. Open Vespor to log it."
    content.sound = .default
    content.userInfo = ["link": "vespor://plan"]
    let trigger = UNTimeIntervalNotificationTrigger(timeInterval: remaining, repeats: false)
    center.add(UNNotificationRequest(identifier: notificationId, content: content, trigger: trigger))
  }

  /// Another account must not inherit a running timer.
  static func clear() {
    UserDefaults.standard.removeObject(forKey: timerKey)
    UserDefaults.standard.removeObject(forKey: subjectKey)
    scheduleEnd(of: nil)
  }
}

/// The focus timer with its own data, for screens that aren't Plan.
struct FocusSheet: View {
  @Environment(AppModel.self) private var app
  @State private var plan = PlanModel()

  var body: some View {
    FocusView(subjects: plan.subjectList, sessions: plan.sessions.value ?? []) { minutes, subjectId in
      Task { await plan.logFocus(minutes: minutes, subjectId: subjectId, using: app) }
    }
    .task {
      async let s: Void = plan.subjects.load(api: app.api, cache: app.cache)
      await plan.sessions.load(api: app.api, cache: app.cache)
      await s
    }
  }
}
