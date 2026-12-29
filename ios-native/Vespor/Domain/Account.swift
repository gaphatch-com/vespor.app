import Foundation

/// GET /api/user/me (the fields the app uses).
struct UserMe: Codable, Equatable {
  struct Profile: Codable, Equatable {
    struct University: Codable, Equatable { var name: String }

    var stream: StudentStream?
    var branch: String?
    var year: Int?
    var rollNumber: String?
    var university: University?
  }

  var name: String?
  let email: String
  let plan: String
  let storageUsed: Int
  var studentProfile: Profile?
  /// False until payments are connected: Student Pro is not offered before.
  var paymentsAvailable: Bool?

  var isPro: Bool { plan != "FREE" }

  /// 1 GB on Free, 10 GB on Pro (lib/auth/plan-gate.ts).
  var storageLimit: Int { isPro ? 10 * 1024 * 1024 * 1024 : 1024 * 1024 * 1024 }

  var storageFraction: Double { min(1, Double(storageUsed) / Double(storageLimit)) }

  var storageText: String {
    let fmt = ByteCountFormatter()
    fmt.countStyle = .binary
    fmt.allowsNonnumericFormatting = false
    fmt.allowedUnits = [.useKB, .useMB, .useGB]
    return "\(fmt.string(fromByteCount: Int64(storageUsed))) of \(fmt.string(fromByteCount: Int64(storageLimit)))"
      .replacingOccurrences(of: "iB", with: "B")
  }
}

/// What a student studies; it tunes the AI's examples and the library.
/// COMMERCE is reserved on the server and not offered yet.
enum StudentStream: String, Codable, CaseIterable, Identifiable {
  case engineering = "ENGINEERING", medical = "MEDICAL", commerce = "COMMERCE", other = "OTHER"

  var id: Self { self }
  static let offered: [StudentStream] = [.engineering, .medical, .other]

  var label: String {
    switch self {
    case .engineering: return "Engineering"
    case .medical: return "Medical"
    case .commerce: return "Commerce"
    case .other: return "Something else"
    }
  }
}

/// GET/PUT /api/notification-prefs.
struct NotificationPrefs: Codable, Equatable {
  var digestEnabled: Bool
  var digestTime: String
  var emailEnabled: Bool
  var pushEnabled: Bool
  var attendanceAlerts: Bool
  var taskReminders: Bool
  var reminderLeadMinutes: Int

  /// The fields PUT accepts; unknown fields would be rejected.
  struct Write: Encodable {
    let digestEnabled: Bool
    let digestTime: String
    let emailEnabled: Bool
    let pushEnabled: Bool
    let attendanceAlerts: Bool
    let taskReminders: Bool
    let reminderLeadMinutes: Int
  }

  var write: Write {
    Write(
      digestEnabled: digestEnabled, digestTime: digestTime, emailEnabled: emailEnabled,
      pushEnabled: pushEnabled, attendanceAlerts: attendanceAlerts, taskReminders: taskReminders,
      reminderLeadMinutes: reminderLeadMinutes
    )
  }

  /// The usual choices plus whatever is saved, so the picker is never blank.
  static func leadChoices(including saved: Int) -> [Int] {
    Set([15, 30, 60, 120, 1440, saved]).sorted()
  }

  static func briefingTimes(including saved: String) -> [String] {
    Set((5..<12).map { String(format: "%02d:00", $0) } + [saved]).sorted()
  }

  static func leadLabel(_ minutes: Int) -> String {
    switch minutes {
    case 1440: return "A day before"
    case let m where m >= 60 && m % 60 == 0: return "\(m / 60) \(m == 60 ? "hour" : "hours") before"
    default: return "\(minutes) minutes before"
    }
  }
}

/// Typed confirmation for deleting an account.
enum AccountDeletion {
  static let phrase = "DELETE"
  static func isConfirmed(_ typed: String) -> Bool {
    typed.trimmingCharacters(in: .whitespaces) == phrase
  }
}
