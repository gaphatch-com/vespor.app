package com.scholr.android.core

import kotlin.math.ceil
import kotlin.math.floor

/**
 * The bunk calculator — Scholr's ⭐ hero feature. Direct port of
 * frontend/src/lib/bunk-calculator.ts (and mobile-native's BunkCalculator.swift)
 * so the native app matches the web math. "attended" counts PRESENT or LATE;
 * ABSENT does not.
 */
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
  val isSafe: Boolean get() = percentage >= threshold

  /** Projected percentage if you bunk [futureBunks] more classes. */
  fun projectedPercentage(futureBunks: Int): Double {
    val denom = total + futureBunks
    return if (denom > 0) attended.toDouble() / denom * 100 else 0.0
  }
}

object BunkCalculator {
  fun calculate(attended: Int, total: Int, threshold: Double = 75.0): BunkResult {
    val percentage = if (total > 0) attended.toDouble() / total * 100 else 0.0

    // attended / (total + n) >= threshold/100  →  n <= attended/(threshold/100) - total
    val canBunk = if (threshold > 0) {
      maxOf(0, floor(attended / (threshold / 100) - total).toInt())
    } else 0

    // (attended + m) / (total + m) >= threshold/100
    val mustAttend = if (percentage < threshold && threshold < 100) {
      ceil((threshold * total - 100 * attended) / (100 - threshold)).toInt()
    } else 0

    return BunkResult(
      attended = attended,
      total = total,
      percentage = percentage,
      threshold = threshold,
      canBunk = canBunk,
      mustAttend = maxOf(0, mustAttend),
    )
  }

  fun from(records: List<AttendanceRecord>, threshold: Double): BunkResult {
    val attended = records.count { it.status.countsAsAttended }
    return calculate(attended = attended, total = records.size, threshold = threshold)
  }
}
