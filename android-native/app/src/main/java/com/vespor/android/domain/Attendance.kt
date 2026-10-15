package com.vespor.android.domain

import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.roundToLong

/**
 * Attendance status for display. A Kotlin port of `summarize()` and
 * `marginSentence()` in frontend/src/lib/attendance/bunk-calculator.ts — same
 * arithmetic, same words, same test vectors (AttendanceTest). The server's
 * per-session counting is not re-derived here except [Counting], which exists
 * only to recount a subject after a local mark.
 */
object Attendance {
  enum class State(val wire: String) {
    SAFE("safe"),
    CAUTION("caution"),
    CRITICAL("critical"),

    /** No requirement, or nothing counted yet. Wire value "none". */
    NEUTRAL("none");

    companion object {
      /** Tolerant: an unknown future state reads as neutral, never fails a payload. */
      fun fromWire(raw: String?): State = entries.firstOrNull { it.wire == raw } ?: NEUTRAL
    }
  }

  data class Summary(
    val attended: Int,
    val total: Int,
    /** null before any class has been counted — 0% would read as "you failed". */
    val percentage: Double?,
    /** null when there is no requirement. */
    val requiredPct: Double?,
    val canBunk: Int?,
    val mustAttend: Int?,
    val state: State,
  )

  /**
   * Sitting exactly on the requirement is not safe (one more absence drops you
   * below), so the five points above it read as a warning.
   */
  const val CAUTION_BAND = 5.0

  fun summarize(attended: Int, total: Int, requiredPct: Double?): Summary {
    val percentage: Double? =
      if (total == 0) null else (attended.toDouble() / total * 10000).roundToLong() / 100.0

    if (requiredPct == null) {
      return Summary(attended, total, percentage, null, null, null, State.NEUTRAL)
    }

    val p = requiredPct / 100
    val canBunk = if (p > 0) max(0, floor(attended / p - total).toInt()) else 0

    val mustAttend: Int? = when {
      p >= 1 -> null // a 100% requirement can never be recovered by attending
      (percentage ?: 0.0) >= requiredPct -> 0
      else -> ceil((p * total - attended) / (1 - p)).toInt()
    }

    val state = when {
      percentage == null -> State.NEUTRAL
      percentage < requiredPct -> State.CRITICAL
      percentage < requiredPct + CAUTION_BAND -> State.CAUTION
      else -> State.SAFE
    }

    return Summary(attended, total, percentage, requiredPct, canBunk, mustAttend, state)
  }

  /** The status in words. Color alone never carries the message. */
  fun marginSentence(s: Summary): String {
    val required = s.requiredPct ?: return "No attendance requirement set"
    if (s.total == 0) return "Requirement ${required.toInt()}% — nothing counted yet"
    if (s.state == State.CRITICAL) {
      val must = s.mustAttend
      return if (must != null) "Below requirement — attend $must in a row to recover"
      else "Below requirement"
    }
    if (s.canBunk == 0) return "0 classes to spare — next absence drops you below"
    val n = s.canBunk ?: 0
    return "$n ${if (n == 1) "class" else "classes"} to spare"
  }
}

/** "What if I skip N more?" for the subject detail stepper. */
object BunkWhatIf {
  fun project(attended: Int, total: Int, required: Double?, skips: Int): Attendance.Summary =
    Attendance.summarize(attended, total + max(0, skips), required)

  /** The projection in words; the stepper never relies on the ring colour alone. */
  fun sentence(skips: Int, projected: Attendance.Summary): String {
    val lead = "Skip $skips more and you're at ${percentText(projected.percentage)}"
    return when (projected.state) {
      Attendance.State.CRITICAL -> "$lead, below your requirement."
      Attendance.State.CAUTION -> "$lead, right on the edge."
      Attendance.State.SAFE -> "$lead, still safe."
      Attendance.State.NEUTRAL -> "$lead."
    }
  }

  /** 75 → "75%", 69.23 → "69.23%", null → "—". */
  fun percentText(value: Double?): String {
    if (value == null) return "—"
    if (value == floor(value)) return "${value.toInt()}%"
    // `%g` in Swift: up to six significant digits, trailing zeros dropped.
    val text = java.math.BigDecimal(value).round(java.math.MathContext(6)).stripTrailingZeros().toPlainString()
    return "$text%"
  }
}

/**
 * Port of `countSessions()` in frontend/src/lib/attendance/bunk-calculator.ts.
 * Present, late and excused count as attended and held; absent counts as held
 * only; cancelled and unmarked (null) count toward neither.
 */
object AttendanceCounting {
  enum class Mark(val wire: String) {
    PRESENT("PRESENT"), ABSENT("ABSENT"), LATE("LATE"), EXCUSED("EXCUSED");

    companion object {
      fun fromWire(raw: String?): Mark? = entries.firstOrNull { it.wire == raw }
    }
  }

  enum class SessionStatus(val wire: String) {
    SCHEDULED("SCHEDULED"), HELD("HELD"), CANCELLED("CANCELLED");

    companion object {
      fun fromWire(raw: String?): SessionStatus = entries.firstOrNull { it.wire == raw } ?: HELD
    }
  }

  data class Counts(val attended: Int, val total: Int)

  fun count(
    sessions: List<Pair<Mark?, SessionStatus>>,
    carriedAttended: Int = 0,
    carriedTotal: Int = 0,
  ): Counts {
    val counted = sessions.filter { it.second != SessionStatus.CANCELLED && it.first != null }
    val attended = counted.count { it.first != Mark.ABSENT }
    return Counts(attended + carriedAttended, counted.size + carriedTotal)
  }
}
