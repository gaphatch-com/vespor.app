package com.vespor.android.core

import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.round

// The bunk calculator — the ⭐ hero feature. 1:1 port of
// frontend/src/lib/bunk-calculator.ts (and ios-native BunkCalculator.swift).
//
// THE COUNTING RULES:
//   PRESENT / LATE / EXCUSED  → attended AND total
//   ABSENT                    → total only
//   sessionStatus CANCELLED   → neither (the class did not happen)
//   status null (unmarked)    → neither — unmarked is UNKNOWN, never an
//                               absence. Counting it against the student
//                               would punish them for the app's own gaps.

data class BunkResult(
  val attended: Int,
  val total: Int,
  val percentage: Double,
  val threshold: Double,
  /** How many MORE classes you can skip and stay >= threshold. */
  val canBunk: Int,
  /** How many you must attend in a row to recover to threshold. */
  val mustAttend: Int,
) {
  /** Projected percentage if you bunk [futureBunks] more classes. */
  fun projectedPercentage(futureBunks: Int): Double {
    val denom = total + futureBunks
    return if (denom > 0) attended.toDouble() / denom * 100 else 0.0
  }
}

enum class AttendanceState { SAFE, CAUTION, CRITICAL, NONE }

data class AttendanceSummary(
  val attended: Int,
  val total: Int,
  /** null when no class has been held yet — 0% would read as "you failed". */
  val percentage: Double?,
  /** null when the institution sets no requirement. */
  val requiredPct: Double?,
  val canBunk: Int?,
  val mustAttend: Int?,
  val state: AttendanceState,
)

object BunkCalculator {
  private val attendedStatuses = setOf("PRESENT", "LATE", "EXCUSED")

  // The caution band. Sitting exactly on the requirement is not safe — one
  // more absence drops you below it — so the five points above read as a
  // warning.
  private const val CAUTION_BAND = 5.0

  fun calculate(attended: Int, total: Int, threshold: Double = 75.0): BunkResult {
    val percentage = if (total > 0) attended.toDouble() / total * 100 else 0.0

    // (attended) / (total + n) >= threshold/100  →  n <= attended/(threshold/100) - total
    val canBunk = if (threshold > 0) {
      maxOf(0, floor(attended / (threshold / 100) - total).toInt())
    } else 0

    // (attended + m) / (total + m) >= threshold/100
    val mustAttend = if (percentage < threshold && threshold < 100) {
      ceil((threshold * total - 100 * attended) / (100 - threshold)).toInt()
    } else 0

    return BunkResult(attended, total, percentage, threshold, canBunk, maxOf(0, mustAttend))
  }

  /** The counting rules above, applied to rows. Manual adjustments are added
   *  on top — how a subject carries attendance from before Vespor. */
  fun countSessions(
    statuses: List<String?>,
    sessionStatuses: List<String?> = emptyList(),
    adjustAttended: Int = 0,
    adjustTotal: Int = 0,
  ): Pair<Int, Int> {
    var counted = 0
    var attended = 0
    for (i in statuses.indices) {
      val sessionStatus = sessionStatuses.getOrNull(i)
      val status = statuses[i]
      if (sessionStatus == "CANCELLED" || status == null) continue
      counted++
      if (status in attendedStatuses) attended++
    }
    return attended + adjustAttended to counted + adjustTotal
  }

  fun summarize(attended: Int, total: Int, requiredPct: Double?): AttendanceSummary {
    val percentage =
      if (total == 0) null
      else round(attended.toDouble() / total * 10000) / 100

    if (requiredPct == null) {
      return AttendanceSummary(attended, total, percentage, null, null, null, AttendanceState.NONE)
    }

    val p = requiredPct / 100

    // attended / (total + x) >= p  →  x <= attended/p - total
    val canBunk = if (p > 0) maxOf(0, floor(attended / p - total).toInt()) else 0

    // (attended + y) / (total + y) >= p  →  y >= (p·total - attended) / (1 - p)
    val mustAttend: Int? = when {
      p >= 1 -> null // a 100% requirement can never be recovered by attending
      (percentage ?: 0.0) >= requiredPct -> 0
      else -> ceil((p * total - attended) / (1 - p)).toInt()
    }

    val state = when {
      percentage == null -> AttendanceState.NONE
      percentage < requiredPct -> AttendanceState.CRITICAL
      percentage < requiredPct + CAUTION_BAND -> AttendanceState.CAUTION
      else -> AttendanceState.SAFE
    }

    return AttendanceSummary(attended, total, percentage, requiredPct, canBunk, mustAttend, state)
  }

  /** The status in words. Colour alone never carries the message — it is
   *  invisible to a screen reader and ambiguous to a colour-blind reader. */
  fun marginSentence(s: AttendanceSummary): String {
    val required = s.requiredPct ?: return "No attendance requirement set"
    // The tick strip already says nothing has been counted; this line carries
    // the fact that strip cannot — what the student is actually held to.
    if (s.total == 0) return "Requirement ${required.toInt()}% — nothing counted yet"
    if (s.state == AttendanceState.CRITICAL) {
      return s.mustAttend?.let { "Below requirement — attend $it in a row to recover" }
        ?: "Below requirement"
    }
    if (s.canBunk == 0) return "0 classes to spare — next absence drops you below"
    val n = s.canBunk ?: 0
    return "$n ${if (n == 1) "class" else "classes"} to spare"
  }
}
