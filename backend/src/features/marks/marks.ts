// Marks arithmetic. Kept pure so the same functions run on the server (the
// API routes) and in the browser (optimistic recalculation while typing).

export type AssessmentCategory = "INTERNAL" | "EXTERNAL"

export type CountableAssessment = {
  category: AssessmentCategory
  maxMarks: number
  marksObtained: number | null
}

export type MarksColumn = {
  /** Raw sum of what was scored across graded items. */
  scoredRaw: number
  /** Raw sum of what was available across those same items. */
  availableRaw: number
  /** scoredRaw/availableRaw scaled to this category's maximum. */
  marks: number | null
  max: number | null
  percent: number | null
  gradedCount: number
}

/**
 * Pool, then scale.
 *
 * Sum every graded item's score and maximum within the category, take that
 * ratio, and scale it to the category's own maximum. Weighting by item is
 * deliberately NOT done: a 5-mark quiz must not count the same as a 100-mark
 * paper, and pooling gives that for free without asking the student to enter a
 * weight for every row. (`Assessment.weightPct` exists in the schema for a
 * future per-item weighting mode; nothing reads it today.)
 *
 * Ungraded items are ignored entirely rather than counted as zero — an exam
 * that has not happened is not a mark of nought.
 */
export function column(
  rows: CountableAssessment[],
  max: number | null | undefined
): MarksColumn {
  const graded = rows.filter((a) => a.marksObtained !== null && a.maxMarks > 0)
  const scoredRaw = graded.reduce(
    (acc, a) => acc + (a.marksObtained as number),
    0
  )
  const availableRaw = graded.reduce((acc, a) => acc + a.maxMarks, 0)
  const percent =
    availableRaw === 0
      ? null
      : Math.round((scoredRaw / availableRaw) * 10000) / 100

  return {
    scoredRaw,
    availableRaw,
    marks:
      percent === null || max == null
        ? null
        : Math.round((percent / 100) * max * 100) / 100,
    max: max ?? null,
    percent,
    gradedCount: graded.length,
  }
}

export type SubjectMarks = {
  internal: MarksColumn
  external: MarksColumn
  /** Whether this subject has an internal/external division at all. */
  splitEnabled: boolean
  totalMarks: number | null
  totalMax: number | null
  totalPercent: number | null
  /** The percentage a grade suggestion should be based on. */
  basisPercent: number | null
  basis: "total" | "internal" | null
}

export function summarizeMarks(
  rows: CountableAssessment[],
  internalMax: number | null | undefined,
  externalMax: number | null | undefined
): SubjectMarks {
  const internal = column(
    rows.filter((a) => a.category === "INTERNAL"),
    internalMax
  )
  const external = column(
    rows.filter((a) => a.category === "EXTERNAL"),
    externalMax
  )

  const splitEnabled = internalMax != null && externalMax != null

  // The total stays null until BOTH sides are graded. Showing 34/100 the day
  // the internals close — before the exam has been sat — reads as a failing
  // grade rather than an incomplete one.
  const complete = internal.marks !== null && external.marks !== null
  const totalMax = splitEnabled
    ? (internalMax as number) + (externalMax as number)
    : null
  const totalMarks =
    complete && splitEnabled
      ? Math.round(
          ((internal.marks as number) + (external.marks as number)) * 100
        ) / 100
      : null
  const totalPercent =
    totalMarks === null || totalMax === null || totalMax === 0
      ? null
      : Math.round((totalMarks / totalMax) * 10000) / 100

  const basisPercent = totalPercent ?? internal.percent
  const basis =
    totalPercent !== null
      ? "total"
      : internal.percent !== null
        ? "internal"
        : null

  return {
    internal,
    external,
    splitEnabled,
    totalMarks,
    totalMax,
    totalPercent,
    basisPercent,
    basis,
  }
}

export type GpaResult = {
  countsSnapshot: { creditsSnapshot: number; gradeValue: number }[]
  credits: number
  points: number
  gpa: number | null
}

/**
 * Credit-weighted mean of grade values, scale-agnostic.
 *
 * Reads `creditsSnapshot` — the credits frozen when the grade was recorded —
 * and not the subject's live credit count, so correcting a subject's credits
 * next term cannot silently rewrite a GPA that has already been published.
 */
export function gpa(
  results: {
    creditsSnapshot: number
    gradeValue: number | null
    countsTowardGpa: boolean
  }[]
): number | null {
  const counted = results.filter(
    (r) => r.countsTowardGpa && r.gradeValue !== null
  )
  const credits = counted.reduce((a, r) => a + r.creditsSnapshot, 0)
  if (credits === 0) return null
  const points = counted.reduce(
    (a, r) => a + r.creditsSnapshot * (r.gradeValue as number),
    0
  )
  return Math.round((points / credits) * 100) / 100
}

/** Total credits actually contributing to the GPA — the honest denominator. */
export function gradedCredits(
  results: {
    creditsSnapshot: number
    gradeValue: number | null
    countsTowardGpa: boolean
  }[]
): number {
  return results
    .filter((r) => r.countsTowardGpa && r.gradeValue !== null)
    .reduce((a, r) => a + r.creditsSnapshot, 0)
}
