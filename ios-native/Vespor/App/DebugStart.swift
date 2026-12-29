import Foundation

/// Debug builds only: open a page straight from launch arguments, to check
/// or photograph it, e.g. `-VesporTab plan -VesporPlanMode Month`. Release
/// builds always start on Today.
enum DebugStart {
  static func value(_ key: String) -> String? {
    #if DEBUG
    UserDefaults.standard.string(forKey: "Vespor\(key)")
    #else
    nil
    #endif
  }

  static var tab: AppTab {
    switch value("Tab") {
    case "plan": return .plan
    case "subjects": return .subjects
    case "study": return .study
    case "me": return .me
    default: return .today
    }
  }

  static var todayPath: [TasksRoute] {
    switch value("Open") {
    case "tasks": return [.all]
    case "exams": return [.exams]
    default: return []
    }
  }

  static var studyPath: [StudyRoute] {
    switch value("Open") {
    case "notes": return [.notes]
    case "newDeck": return [.newDeck]
    case "review": return [.review]
    case "library": return [.library]
    default: return []
    }
  }
}
