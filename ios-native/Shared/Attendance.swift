import Foundation

/// Attendance status for display. A Swift port of `summarize()` and
/// `marginSentence()` in frontend/src/lib/attendance/bunk-calculator.ts —
/// same arithmetic, same words, same test vectors (AttendanceTests). The
/// server's per-session counting rules are not duplicated here: the app gets
/// counts from the API and only turns them into states and sentences.
enum Attendance {
  enum State: String, Codable, Equatable {
    case safe, caution, critical
    /// No requirement, or nothing counted yet. Wire value "none"; named
    /// `neutral` because `.none` collides with Optional.none in comparisons.
    case neutral = "none"

    /// Tolerant decoding: an unknown future state reads as neutral rather than
    /// failing the whole payload.
    init(from decoder: Decoder) throws {
      let raw = try decoder.singleValueContainer().decode(String.self)
      self = State(rawValue: raw) ?? .neutral
    }
  }

  struct Summary: Equatable {
    let attended: Int
    let total: Int
    /// nil before any class has been counted — 0% would read as "you failed".
    let percentage: Double?
    /// nil when there is no requirement.
    let requiredPct: Double?
    let canBunk: Int?
    let mustAttend: Int?
    let state: State
  }

  /// Sitting exactly on the requirement is not safe (one more absence drops
  /// you below), so the five points above it read as a warning.
  static let cautionBand = 5.0

  static func summarize(attended: Int, total: Int, requiredPct: Double?) -> Summary {
    let percentage: Double? =
      total == 0 ? nil : (Double(attended) / Double(total) * 10000).rounded() / 100

    guard let requiredPct else {
      return Summary(
        attended: attended, total: total, percentage: percentage,
        requiredPct: nil, canBunk: nil, mustAttend: nil, state: .neutral
      )
    }

    let p = requiredPct / 100
    let canBunk = p > 0 ? max(0, Int(floor(Double(attended) / p - Double(total)))) : 0

    let mustAttend: Int?
    if p >= 1 {
      mustAttend = nil // a 100% requirement can never be recovered by attending
    } else if (percentage ?? 0) >= requiredPct {
      mustAttend = 0
    } else {
      mustAttend = Int(ceil((p * Double(total) - Double(attended)) / (1 - p)))
    }

    let state: State
    if let percentage {
      if percentage < requiredPct {
        state = .critical
      } else if percentage < requiredPct + cautionBand {
        state = .caution
      } else {
        state = .safe
      }
    } else {
      state = .neutral
    }

    return Summary(
      attended: attended, total: total, percentage: percentage,
      requiredPct: requiredPct, canBunk: canBunk, mustAttend: mustAttend, state: state
    )
  }

  /// The status in words. Color alone never carries the message.
  static func marginSentence(_ s: Summary) -> String {
    guard let required = s.requiredPct else { return "No attendance requirement set" }
    if s.total == 0 { return "Requirement \(Int(required))% — nothing counted yet" }
    if s.state == .critical {
      if let must = s.mustAttend { return "Below requirement — attend \(must) in a row to recover" }
      return "Below requirement"
    }
    if s.canBunk == 0 { return "0 classes to spare — next absence drops you below" }
    let n = s.canBunk ?? 0
    return "\(n) \(n == 1 ? "class" : "classes") to spare"
  }
}
