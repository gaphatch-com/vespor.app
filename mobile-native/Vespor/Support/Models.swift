import Foundation
import SwiftUI

// Codable models mirroring the JSON returned by the Next.js API routes under
// frontend/src/app/api/*. Extra keys (e.g. Note.content) are ignored by the
// decoder, so we only declare what the UI needs.

// MARK: - User / profile / subscription

struct CurrentUser: Codable, Identifiable {
  let id: String
  let email: String
  var name: String?
  var avatarUrl: String?
  var storageUsed: Double?
  var studentProfile: StudentProfile?
  var subscription: Subscription?

  var displayName: String {
    if let name, !name.isEmpty { return name }
    return email.components(separatedBy: "@").first ?? email
  }

  var isPro: Bool { subscription?.plan.uppercased() == "PRO" }
}

struct StudentProfile: Codable {
  var stream: String?
  var branch: String?
  var year: Int?
}

struct Subscription: Codable {
  var plan: String
  var status: String
}

enum StudentStream: String, CaseIterable {
  case engineering = "ENGINEERING"
  case medical = "MEDICAL"
  case commerce = "COMMERCE"
  case other = "OTHER"

  var label: String {
    switch self {
    case .engineering: return "Engineering"
    case .medical: return "Medical"
    case .commerce: return "Commerce"
    case .other: return "Other"
    }
  }
}

// MARK: - Subject

struct Subject: Codable, Identifiable, Hashable {
  let id: String
  var name: String
  var code: String?
  var color: String?
  var creditHours: Int?
  var masteryScore: Double
  var createdAt: Date
  var updatedAt: Date

  var accent: Color {
    if let color, color.hasPrefix("#") { return Color(hex: color) }
    return .vesporPrimary
  }

  var initials: String {
    let words = name.split(separator: " ").prefix(2)
    let letters = words.compactMap { $0.first.map(String.init) }.joined()
    return letters.isEmpty ? "S" : letters.uppercased()
  }
}

// MARK: - Note

struct Note: Codable, Identifiable, Hashable {
  let id: String
  var title: String
  var subjectId: String?
  var pinned: Bool
  var tags: [String]
  var updatedAt: Date
}

// MARK: - Task

enum TaskPriority: String, Codable, CaseIterable {
  case low = "LOW"
  case medium = "MEDIUM"
  case high = "HIGH"

  var label: String { rawValue.capitalized }

  var tint: Color {
    switch self {
    case .low: return .vesporTertiary
    case .medium: return .vesporSecondary
    case .high: return .vesporDestructive
    }
  }
}

struct TaskItem: Codable, Identifiable, Hashable {
  let id: String
  var title: String
  var details: String?
  var dueAt: Date?
  var priority: TaskPriority
  var completed: Bool
  var subjectId: String?
  var createdAt: Date
}

// MARK: - Attendance

enum AttendanceStatus: String, Codable, CaseIterable {
  case present = "PRESENT"
  case absent = "ABSENT"
  case late = "LATE"

  var label: String { rawValue.capitalized }

  /// PRESENT and LATE both count as attended (matches bunk-calculator.ts).
  var counfsAsAttended: Bool { self != .absent }

  var tint: Color {
    switch self {
    case .present: return .vesporTertiary
    case .late: return .vesporSecondary
    case .absent: return .vesporDestructive
    }
  }
}

struct AttendanceRecord: Codable, Identifiable, Hashable {
  let id: String
  var subjectId: String
  var status: AttendanceStatus
  var date: Date
  var note: String?
}

struct AttendanceResponse: Codable {
  var records: [AttendanceRecord]
  var threshold: Double
}

/// Single-item summary from GET /api/attendance/summary (batch endpoint).
struct AttendanceSummary: Codable, Identifiable {
  let subjectId: String
  let subjectName: String
  let percentage: Double
  let threshold: Double
  let total: Int
  let attended: Int
  let isSafe: Bool
  let canBunk: Int
  let mustAttend: Int

  var id: String { subjectId }
}
