import Foundation

// Marks arithmetic — 1:1 port of `frontend/src/lib/marks.ts`. The server
// returns computed columns from /api/marks; this runs client-side for
// optimistic recalculation while typing marks. Rules must not drift:
//
//   Pool, then scale — sum every graded item's score and maximum within the
//   category, take that ratio, scale to the category's own maximum. No
//   per-item weighting (a 5-mark quiz must not count the same as a 100-mark
//   paper).
//   Ungraded items are ignored entirely, never counted as zero — an exam
//   that has not happened is not a mark of nought.
//   A split subject's total stays null until BOTH sides are graded.
//   GPA reads `creditsSnapshot` (frozen at grade entry), never live credits.

enum MarksCalculator {
  struct CountableAssessment {
    let category: String // "INTERNAL" | "EXTERNAL"
    let maxMarks: Double
    let marksObtained: Double?
  }

  struct MarksColumn {
    /// Raw sum of what was scored across graded items.
    let scoredRaw: Double
    /// Raw sum of what was available across those same items.
    let availableRaw: Double
    /// scoredRaw/availableRaw scaled to this category's maximum.
    let marks: Double?
    let max: Double?
    let percent: Double?
    let gradedCount: Int
  }

  static func column(rows: [CountableAssessment], max: Double?) -> MarksColumn {
    let graded = rows.filter { $0.marksObtained != nil && $0.maxMarks > 0 }
    let scoredRaw = graded.reduce(0) { $0 + ($1.marksObtained ?? 0) }
    let availableRaw = graded.reduce(0) { $0 + $1.maxMarks }
    let percent: Double? =
      availableRaw == 0
      ? nil
      : (scoredRaw / availableRaw * 10000).rounded() / 100

    return MarksColumn(
      scoredRaw: scoredRaw,
      availableRaw: availableRaw,
      marks:
        percent == nil || max == nil
        ? nil
        : (percent! / 100 * max! * 100).rounded() / 100,
      max: max,
      percent: percent,
      gradedCount: graded.count
    )
  }

  struct SubjectMarks {
    let internalColumn: MarksColumn
    let externalColumn: MarksColumn
    /// Whether this subject has an internal/external division at all.
    let splitEnabled: Bool
    let totalMarks: Double?
    let totalMax: Double?
    let totalPercent: Double?
    /// The percentage a grade suggestion should be based on.
    let basisPercent: Double?
    let basis: String? // "total" | "internal" | null
  }

  static func summarizeMarks(
    rows: [CountableAssessment],
    internalMax: Double?,
    externalMax: Double?
  ) -> SubjectMarks {
    let internalColumn = column(rows: rows.filter { $0.category == "INTERNAL" }, max: internalMax)
    let externalColumn = column(rows: rows.filter { $0.category == "EXTERNAL" }, max: externalMax)

    let splitEnabled = internalMax != nil && externalMax != nil

    // The total stays null until BOTH sides are graded. Showing 34/100 the
    // day the internals close — before the exam has been sat — reads as a
    // failing grade rather than an incomplete one.
    let complete = internalColumn.marks != nil && externalColumn.marks != nil
    let totalMax = splitEnabled ? internalMax! + externalMax! : nil
    let totalMarks: Double? =
      complete && splitEnabled
      ? ((internalColumn.marks! + externalColumn.marks!) * 100).rounded() / 100
      : nil
    let totalPercent: Double? =
      totalMarks == nil || totalMax == nil || totalMax == 0
      ? nil
      : (totalMarks! / totalMax! * 10000).rounded() / 100

    let basisPercent = totalPercent ?? internalColumn.percent
    let basis: String? =
      totalPercent != nil
      ? "total"
      : internalColumn.percent != nil
        ? "internal"
        : nil

    return SubjectMarks(
      internalColumn: internalColumn,
      externalColumn: externalColumn,
      splitEnabled: splitEnabled,
      totalMarks: totalMarks,
      totalMax: totalMax,
      totalPercent: totalPercent,
      basisPercent: basisPercent,
      basis: basis
    )
  }

  /// Credit-weighted mean of grade values, scale-agnostic. Reads
  /// `creditsSnapshot` — frozen when the grade was recorded — so correcting a
  /// subject's credits next term cannot silently rewrite a published GPA.
  static func gpa(
    results: [(creditsSnapshot: Double, gradeValue: Double?, countsTowardGpa: Bool)]
  ) -> Double? {
    let counted = results.filter { $0.countsTowardGpa && $0.gradeValue != nil }
    let credits = counted.reduce(0) { $0 + $1.creditsSnapshot }
    if credits == 0 { return nil }
    let points = counted.reduce(0) { $0 + $1.creditsSnapshot * ($1.gradeValue ?? 0) }
    return (points / credits * 100).rounded() / 100
  }

  /// Total credits actually contributing to the GPA — the honest denominator.
  static func gradedCredits(
    results: [(creditsSnapshot: Double, gradeValue: Double?, countsTowardGpa: Bool)]
  ) -> Double {
    results
      .filter { $0.countsTowardGpa && $0.gradeValue != nil }
      .reduce(0) { $0 + $1.creditsSnapshot }
  }
}
