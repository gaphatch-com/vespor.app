import Foundation

/// The bunk calculator — Scholr's ⭐ hero feature. Direct port of
/// frontend/src/lib/bunk-calculator.ts so the native app matches the web math.
/// "attended" counts PRESENT or LATE; ABSENT does not.
struct BunkResult {
  let attended: Int
  let total: Int
  let percentage: Double
  let threshold: Double
  /// How many MORE classes you can skip and stay >= threshold.
  let canBunk: Int
  /// How many you must attend in a row to recover to threshold.
  let mustAttend: Int

  var isSafe: Bool { percentage >= threshold }

  /// Projected percentage if you bunk `futureBunks` more classes.
  func projectedPercentage(futureBunks: Int) -> Double {
    let denom = total + futureBunks
    return denom > 0 ? (Double(attended) / Double(denom)) * 100 : 0
  }
}

enum BunkCalculator {
  static func calculate(attended: Int, total: Int, threshold: Double = 75) -> BunkResult {
    let percentage = total > 0 ? (Double(attended) / Double(total)) * 100 : 0

    // attended / (total + n) >= threshold/100  →  n <= attended/(threshold/100) - total
    let canBunk = threshold > 0
      ? max(0, Int((Double(attended) / (threshold / 100) - Double(total)).rounded(.down)))
      : 0

    // (attended + m) / (total + m) >= threshold/100
    let mustAttend = (percentage < threshold && threshold < 100)
      ? Int(((threshold * Double(total) - 100 * Double(attended)) / (100 - threshold)).rounded(.up))
      : 0

    return BunkResult(
      attended: attended,
      total: total,
      percentage: percentage,
      threshold: threshold,
      canBunk: canBunk,
      mustAttend: max(0, mustAttend)
    )
  }

  static func from(records: [AttendanceRecord], threshold: Double) -> BunkResult {
    let attended = records.filter { $0.status.counfsAsAttended }.count
    return calculate(attended: attended, total: records.count, threshold: threshold)
  }
}
