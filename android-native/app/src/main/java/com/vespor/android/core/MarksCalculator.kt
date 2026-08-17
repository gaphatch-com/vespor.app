package com.vespor.android.core

import kotlin.math.round

// Marks arithmetic — 1:1 port of frontend/src/lib/marks.ts (and ios-native
// MarksCalculator.swift). The server returns computed columns from /api/marks;
// this runs client-side for optimistic recalculation while typing marks.
//
//   Pool, then scale — sum every graded item's score and maximum within the
//   category, take that ratio, scale to the category's own maximum. No
//   per-item weighting (a 5-mark quiz must not count the same as a 100-mark
//   paper).
//   Ungraded items are ignored entirely, never counted as zero — an exam
//   that has not happened is not a mark of nought.
//   A split subject's total stays null until BOTH sides are graded.
//   GPA reads `creditsSnapshot` (frozen at grade entry), never live credits.

data class CountableAssessment(val category: String, val maxMarks: Double, val marksObtained: Double?)

data class SubjectMarksCalc(
  val internalColumn: MarksColumn,
  val externalColumn: MarksColumn,
  val splitEnabled: Boolean,
  val totalMarks: Double?,
  val totalMax: Double?,
  val totalPercent: Double?,
  val basisPercent: Double?,
  val basis: String?,
)

object MarksCalculator {
  fun column(rows: List<CountableAssessment>, max: Double?): MarksColumn {
    val graded = rows.filter { it.marksObtained != null && it.maxMarks > 0 }
    val scoredRaw = graded.sumOf { it.marksObtained ?: 0.0 }
    val availableRaw = graded.sumOf { it.maxMarks }
    val percent = if (availableRaw == 0.0) null else round(scoredRaw / availableRaw * 10000) / 100

    return MarksColumn(
      scoredRaw = scoredRaw,
      availableRaw = availableRaw,
      marks = if (percent == null || max == null) null else round(percent / 100 * max * 100) / 100,
      max = max,
      percent = percent,
      gradedCount = graded.size,
    )
  }

  fun summarizeMarks(
    rows: List<CountableAssessment>,
    internalMax: Double?,
    externalMax: Double?,
  ): SubjectMarksCalc {
    val internalColumn = column(rows.filter { it.category == "INTERNAL" }, internalMax)
    val externalColumn = column(rows.filter { it.category == "EXTERNAL" }, externalMax)

    val splitEnabled = internalMax != null && externalMax != null

    // The total stays null until BOTH sides are graded. Showing 34/100 the
    // day the internals close — before the exam has been sat — reads as a
    // failing grade rather than an incomplete one.
    val complete = internalColumn.marks != null && externalColumn.marks != null
    val totalMax = if (splitEnabled) internalMax!! + externalMax!! else null
    val totalMarks = if (complete && splitEnabled) {
      round((internalColumn.marks!! + externalColumn.marks!!) * 100) / 100
    } else null
    val totalPercent = if (totalMarks == null || totalMax == null || totalMax == 0.0) {
      null
    } else round(totalMarks / totalMax * 10000) / 100

    val basisPercent = totalPercent ?: internalColumn.percent
    val basis = when {
      totalPercent != null -> "total"
      internalColumn.percent != null -> "internal"
      else -> null
    }

    return SubjectMarksCalc(internalColumn, externalColumn, splitEnabled, totalMarks, totalMax, totalPercent, basisPercent, basis)
  }

  /** Credit-weighted mean of grade values, scale-agnostic. Reads
   *  `creditsSnapshot` — frozen when the grade was recorded — so correcting a
   *  subject's credits next term cannot silently rewrite a published GPA. */
  fun gpa(results: List<Triple<Double, Double?, Boolean>>): Double? {
    val counted = results.filter { it.third && it.second != null }
    val credits = counted.sumOf { it.first }
    if (credits == 0.0) return null
    val points = counted.sumOf { it.first * (it.second ?: 0.0) }
    return round(points / credits * 100) / 100
  }

  /** Total credits actually contributing to the GPA — the honest denominator. */
  fun gradedCredits(results: List<Triple<Double, Double?, Boolean>>): Double =
    results.filter { it.third && it.second != null }.sumOf { it.first }
}
