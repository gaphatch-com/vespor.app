import Foundation

// The bunk calculator — the ⭐ hero feature. 1:1 port of
// `frontend/src/lib/bunk-calculator.ts` — the counting rules live in exactly
// one place per platform and must not drift:
//
//   PRESENT / LATE / EXCUSED  → attended AND total
//   ABSENT                    → total only
//   sessionStatus CANCELLED   → neither (the class did not happen)
//   status null (unmarked)    → neither — unmarked is UNKNOWN, never an
//                               absence. Counting it against the student
//                               would punish them for the app's own gaps.

enum BunkCalculator {
  struct BunkResult {
    let attended: Int
    let total: Int
    let percentage: Double
    let threshold: Double
    let canBunk: Int // how many MORE classes you can skip and stay >= threshold
    let mustAttend: Int // how many you must attend in a row to recover

    func projectedPercentage(futureBunks: Int) -> Double {
      total + futureBunks > 0
        ? (Double(attended) / Double(total + futureBunks)) * 100
        : 0
    }
  }

  enum AttendanceState: String {
    case safe, caution, critical, none
  }

  struct AttendanceSummary {
    let attended: Int
    let total: Int
    /// nil when no class has been held yet — 0% would read as "you failed".
    let percentage: Double?
    /// nil when the institution sets no requirement.
    let requiredPct: Double?
    /// Classes skippable while staying at or above the requirement.
    let canBunk: Int?
    /// Consecutive classes needed to climb back to the requirement.
    let mustAttend: Int?
    let state: AttendanceState
  }

  static func calculateBunk(
    attended: Int,
    total: Int,
    threshold: Double = 75
  ) -> BunkResult {
    let percentage = total > 0 ? (Double(attended) / Double(total)) * 100 : 0

    // (attended) / (total + n) >= threshold/100  →  n <= attended/(threshold/100) - total
    let canBunk =
      threshold > 0
      ? max(0, Int(floor(Double(attended) / (threshold / 100) - Double(total))))
      : 0

    // (attended + m) / (total + m) >= threshold/100
    let mustAttend =
      percentage < threshold && threshold < 100
      ? Int(
        ceil(
          (threshold * Double(total) - 100 * Double(attended))
            / (100 - threshold)
        )
      )
      : 0

    return BunkResult(
      attended: attended,
      total: total,
      percentage: percentage,
      threshold: threshold,
      canBunk: canBunk,
      mustAttend: mustAttend
    )
  }

  // MARK: Session-level summary

  private static let attendedStatuses: Set<String> = ["PRESENT", "LATE", "EXCUSED"]

  /// The counting rules above, applied to rows. Manual adjustments are added
  /// on top — how a subject carries attendance from before Vespor.
  static func countSessions(
    statuses: [String?],
    sessionStatuses: [String?],
    adjustAttended: Int = 0,
    adjustTotal: Int = 0
  ) -> (attended: Int, total: Int) {
    var counted = 0
    var attended = 0
    for i in 0..<statuses.count {
      let sessionStatus = i < sessionStatuses.count ? sessionStatuses[i] : nil
      let status = statuses[i]
      if sessionStatus == "CANCELLED" || status == nil { continue }
      counted += 1
      if let status, attendedStatuses.contains(status) { attended += 1 }
    }
    return (attended + adjustAttended, counted + adjustTotal)
  }

  // The caution band. Sitting exactly on the requirement is not safe — one
  // more absence drops you below it — so the five points above it read as a
  // warning.
  private static let cautionBand = 5.0

  static func summarize(
    attended: Int,
    total: Int,
    requiredPct: Double?
  ) -> AttendanceSummary {
    let percentage =
      total == 0
      ? nil
      : (Double(attended) / Double(total) * 10000).rounded() / 100

    guard let requiredPct else {
      return AttendanceSummary(
        attended: attended,
        total: total,
        percentage: percentage,
        requiredPct: nil,
        canBunk: nil,
        mustAttend: nil,
        state: .none
      )
    }

    let p = requiredPct / 100

    // attended / (total + x) >= p  →  x <= attended/p - total
    let canBunk = p > 0 ? max(0, Int(floor(Double(attended) / p - Double(total)))) : 0

    // (attended + y) / (total + y) >= p  →  y >= (p·total - attended) / (1 - p)
    let mustAttend: Int?
    if p >= 1 {
      mustAttend = nil // a 100% requirement can never be recovered by attending
    } else if (percentage ?? 0) >= requiredPct {
      mustAttend = 0
    } else {
      mustAttend = Int(
        ceil((p * Double(total) - Double(attended)) / (1 - p))
      )
    }

    let state: AttendanceState
    if percentage == nil {
      state = .none
    } else if percentage! < requiredPct {
      state = .critical
    } else if percentage! < requiredPct + cautionBand {
      state = .caution
    } else {
      state = .safe
    }

    return AttendanceSummary(
      attended: attended,
      total: total,
      percentage: percentage,
      requiredPct: requiredPct,
      canBunk: canBunk,
      mustAttend: mustAttend,
      state: state
    )
  }

  /// The status in words. Colour alone never carries the message — it is
  /// invisible to a screen reader and ambiguous to a colour-blind reader.
  static func marginSentence(_ s: AttendanceSummary) -> String {
    // "none" covers two different facts: no requirement exists, or a
    // requirement exists but nothing has been counted yet. Only the first is
    // "no requirement set" — telling a student with a 75% rule and no marked
    // classes that they have no requirement is simply wrong, and it is exactly
    // what every subject says the day they finish onboarding.
    guard let required = s.requiredPct else {
      return "No attendance requirement set"
    }
    // The tick strip already says nothing has been counted; this line carries
    // the fact that strip cannot — what the student is actually being held to.
    if s.total == 0 {
      return "Requirement \(Int(required))% — nothing counted yet"
    }
    if s.state == .critical {
      if let must = s.mustAttend {
        return "Below requirement — attend \(must) in a row to recover"
      }
      return "Below requirement"
    }
    if s.canBunk == 0 {
      return "0 classes to spare — next absence drops you below"
    }
    let n = s.canBunk ?? 0
    return "\(n) \(n == 1 ? "class" : "classes") to spare"
  }
}
