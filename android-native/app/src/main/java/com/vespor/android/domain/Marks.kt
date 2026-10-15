package com.vespor.android.domain

import kotlin.math.roundToLong

/** One band of a grade scale. `minPercent` is null on scales with no percent bands. */
data class GradeEntry(
  val letter: String,
  val value: Double,
  val minPercent: Double?,
  val maxPercent: Double?,
  val isFailing: Boolean,
  val sort: Int,
)

/** GET /api/grade-scales. */
data class GradeScale(
  val id: String,
  val key: String,
  val name: String,
  val maxValue: Double,
  val entries: List<GradeEntry>,
) {
  /** The grade a percentage falls in: the highest band whose floor it reaches. */
  fun suggest(percent: Double?): GradeEntry? {
    if (percent == null) return null
    return entries
      .mapNotNull { e -> e.minPercent?.let { e to it } }
      .sortedByDescending { it.second }
      .firstOrNull { percent >= it.second }
      ?.first
  }

  companion object {
    const val DEFAULT_KEY = "10-point"
  }
}

/**
 * Port of `gpa()` in frontend/src/features/marks/marks.ts: credit-weighted,
 * counted results with a grade only, rounded to two places.
 */
object Gpa {
  data class Input(val credits: Double, val value: Double?, val counts: Boolean)

  fun compute(results: List<Input>): Double? {
    val counted = results.filter { it.counts && it.value != null }
    val credits = counted.sumOf { it.credits }
    if (credits <= 0.0) return null
    val points = counted.sumOf { it.credits * (it.value ?: 0.0) }
    return (points / credits * 100).roundToLong() / 100.0
  }
}
