import Foundation

/// "Now" for anything time-of-day dependent (greeting, next class, widgets,
/// Live Activity). Release builds always use the real clock.
///
/// Debug builds can pin the time for store and website screenshots: launch
/// with `-VesporScreenshotTime 12:20` and the app, its widgets and its Live
/// Activity all behave as if it were 12:20 today. The app copies the value
/// into the App Group so the widget extension sees it too; launching without
/// the argument clears it.
enum AppClock {
  static var now: Date {
    #if DEBUG
    if let hm = pinnedTime,
       let pinned = ClassTime.date(day: ClassTime.dayKey(Date(), calendar: .current), hm: hm, calendar: .current) {
      return pinned
    }
    #endif
    return Date()
  }

  #if DEBUG
  private static let key = "vespor.debug.pinnedTime"

  static var pinnedTime: String? {
    UserDefaults(suiteName: WidgetSnapshotStore.appGroup)?.string(forKey: key)
  }

  /// Called once at app launch.
  static func configureFromLaunchArguments(_ arguments: [String] = CommandLine.arguments) {
    let defaults = UserDefaults(suiteName: WidgetSnapshotStore.appGroup)
    if let i = arguments.firstIndex(of: "-VesporScreenshotTime"), i + 1 < arguments.count,
       ClassTime.minutes(arguments[i + 1]) != nil {
      defaults?.set(arguments[i + 1], forKey: key)
    } else {
      defaults?.removeObject(forKey: key)
    }
  }
  #endif
}
