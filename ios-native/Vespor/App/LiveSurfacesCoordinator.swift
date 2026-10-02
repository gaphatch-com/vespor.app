import ActivityKit
import Foundation
import UserNotifications
import WidgetKit

/// Keeps everything outside the app in step with today's data: the widget
/// snapshot, the class Live Activity, and local reminders. Called after Today
/// refreshes; cleared when the account changes.
@MainActor
enum LiveSurfaces {
  // MARK: Widgets

  static func publish(_ today: WidgetToday) {
    WidgetSnapshotStore.save(today)
    WidgetCenter.shared.reloadAllTimelines()
    syncLiveActivity(today)
  }

  static func publishSubjects(_ subjects: [WidgetSubject]) {
    WidgetSnapshotStore.saveSubjects(subjects)
    WidgetCenter.shared.reloadAllTimelines()
  }

  // MARK: Live Activity

  static func syncLiveActivity(_ today: WidgetToday, now: Date = AppClock.now) {
    guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
    let target = LiveClassPlanner.target(classes: today.classes, day: today.date, now: now)
    let running = Activity<ClassActivityAttributes>.activities

    for activity in running where activity.attributes.classId != target?.classItem.id {
      Task { await activity.end(nil, dismissalPolicy: .immediate) }
    }
    guard let target else { return }

    // Countdowns run on the real clock. When Debug pins the time for
    // screenshots, move the class by the same offset so they still count.
    let shift = Date().timeIntervalSince(now)
    let state = ClassActivityAttributes.ContentState(
      phase: target.phase,
      start: target.start.addingTimeInterval(shift),
      end: target.end.addingTimeInterval(shift)
    )
    let content = ActivityContent(state: state, staleDate: state.end)
    if let existing = running.first(where: { $0.attributes.classId == target.classItem.id }) {
      if existing.content.state != state { Task { await existing.update(content) } }
      return
    }
    let attributes = ClassActivityAttributes(
      classId: target.classItem.id,
      subjectId: target.classItem.subjectId,
      subject: target.classItem.subject,
      room: target.classItem.room,
      startTime: target.classItem.startTime,
      endTime: target.classItem.endTime
    )
    _ = try? Activity.request(attributes: attributes, content: content, pushType: nil)
  }

  // MARK: Reminders

  /// Ask once there is a timetable to remind about, not at first launch.
  static func requestNotificationsIfUseful(hasClasses: Bool) async {
    guard hasClasses else { return }
    let center = UNUserNotificationCenter.current()
    let settings = await center.notificationSettings()
    guard settings.authorizationStatus == .notDetermined else { return }
    _ = try? await center.requestAuthorization(options: [.alert, .sound, .badge])
    await PushToken.registerIfAuthorized()
  }

  /// Replace Vespor's pending reminders with a fresh plan.
  static func scheduleReminders(slots: [ClassSlot], tasks: [TaskItem], now: Date = Date()) async {
    let center = UNUserNotificationCenter.current()
    let settings = await center.notificationSettings()
    guard settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional else { return }

    let pending = await center.pendingNotificationRequests()
    let ours = pending.map(\.identifier).filter { $0.hasPrefix(ReminderPlanner.idPrefix) }
    center.removePendingNotificationRequests(withIdentifiers: ours)

    for reminder in ReminderPlanner.plan(slots: slots, tasks: tasks, now: now) {
      let content = UNMutableNotificationContent()
      content.title = reminder.title
      content.body = reminder.body
      content.sound = .default
      content.threadIdentifier = reminder.id.hasPrefix("\(ReminderPlanner.idPrefix)class") ? "classes" : "tasks"
      content.userInfo = ["link": reminder.link]
      let parts = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: reminder.fireDate)
      let trigger = UNCalendarNotificationTrigger(dateMatching: parts, repeats: false)
      try? await center.add(UNNotificationRequest(identifier: reminder.id, content: content, trigger: trigger))
    }
  }

  // MARK: Account change

  static func clear() {
    WidgetSnapshotStore.clear()
    WidgetSnapshotStore.clearSubjects()
    WidgetCenter.shared.reloadAllTimelines()
    for activity in Activity<ClassActivityAttributes>.activities {
      Task { await activity.end(nil, dismissalPolicy: .immediate) }
    }
    let center = UNUserNotificationCenter.current()
    center.getPendingNotificationRequests { requests in
      let ours = requests.map(\.identifier).filter { $0.hasPrefix(ReminderPlanner.idPrefix) }
      center.removePendingNotificationRequests(withIdentifiers: ours)
    }
  }
}

/// Shows reminders while the app is open and routes taps to their screen.
final class NotificationRouter: NSObject, UNUserNotificationCenterDelegate {
  /// Set once the app's UI exists. A tap that arrives earlier (the app was
  /// launched by it) waits in `pending` and is delivered when this is set.
  @MainActor var open: ((DeepLink) -> Void)? {
    didSet {
      guard let open, let link = pending else { return }
      pending = nil
      open(link)
    }
  }

  @MainActor private var pending: DeepLink?

  @MainActor func deliver(_ link: DeepLink) {
    if let open { open(link) } else { pending = link }
  }

  /// Local reminders and APNs pushes carry `link` (a vespor:// URL); a push
  /// written for the web may carry only `url`, a site path.
  static func link(from userInfo: [AnyHashable: Any]) -> DeepLink? {
    if let raw = userInfo["link"] as? String, let url = URL(string: raw), let link = DeepLink(url: url) {
      return link
    }
    guard let path = userInfo["url"] as? String else { return nil }
    return DeepLink(webPath: path)
  }

  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    willPresent notification: UNNotification
  ) async -> UNNotificationPresentationOptions {
    [.banner, .list, .sound]
  }

  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    didReceive response: UNNotificationResponse
  ) async {
    guard let link = Self.link(from: response.notification.request.content.userInfo) else { return }
    await MainActor.run { deliver(link) }
  }
}
