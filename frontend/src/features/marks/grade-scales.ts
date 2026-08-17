// Grading is per-user data. The scales themselves live in the database (seeded
// by database/prisma/seed.ts, keyed by a stable slug); this file holds the
// pure logic and the country defaults that pick a starting scale.
//
// GPA is a credit-weighted average of `value` regardless of scale, so a
// 10-point, a 4.0, a 4.3 and an inverted German scale all work unchanged —
// only the value domain and the display label differ.

export type ScaleKind = "POINTS" | "GPA" | "PERCENTAGE" | "CLASSIFICATION"

export type GradeEntry = {
  letter: string
  value: number
  /** Percentage band used to suggest a letter. null on scales with no
   *  nationally published bands — those simply offer no suggestion. */
  minPercent: number | null
  maxPercent: number | null
  isFailing: boolean
  sort: number
}

export type GradeScale = {
  id: string
  key: string | null
  name: string
  kind: ScaleKind
  maxValue: number
  regionHint: string | null
  /** true where a LOWER number is a better grade (Germany). Presentation only. */
  inverted: boolean
  entries: GradeEntry[]
}

/** Country → the scale slug and attendance rule to start from. Only a default:
 *  every scale stays one tap away in settings. */
export const COUNTRIES: {
  code: string
  label: string
  scaleKey: string
  minAttendance: number | null
}[] = [
  { code: "IN", label: "India", scaleKey: "10-point", minAttendance: 75 },
  {
    code: "US",
    label: "United States",
    scaleKey: "gpa-4",
    minAttendance: null,
  },
  { code: "GB", label: "United Kingdom", scaleKey: "uk", minAttendance: null },
  { code: "CA", label: "Canada", scaleKey: "gpa-43", minAttendance: null },
  { code: "DE", label: "Germany", scaleKey: "german", minAttendance: null },
  {
    code: "AU",
    label: "Australia",
    scaleKey: "percentage",
    minAttendance: null,
  },
  {
    code: "AE",
    label: "United Arab Emirates",
    scaleKey: "gpa-4",
    minAttendance: 75,
  },
  { code: "SG", label: "Singapore", scaleKey: "gpa-4", minAttendance: null },
  // The catch-all, deliberately last: `defaultsForCountry` falls back to it.
  {
    code: "ZZ",
    label: "Somewhere else",
    scaleKey: "percentage",
    minAttendance: null,
  },
]

export function defaultsForCountry(code: string | null | undefined) {
  return (
    COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[COUNTRIES.length - 1]
  )
}

export function scaleByKey(
  scales: GradeScale[],
  key: string | null | undefined
): GradeScale | undefined {
  return scales.find((s) => s.key === key)
}

export function scaleById(
  scales: GradeScale[],
  id: string | null | undefined
): GradeScale | undefined {
  return scales.find((s) => s.id === id) ?? scales[0]
}

/**
 * Suggest a letter for a raw percentage. A suggestion only — never applied
 * automatically, because moderation, curves and grace marks mean the published
 * grade routinely differs from the arithmetic.
 *
 * Entries are ordered best-first and bands share their boundaries, so the first
 * match wins and a mark sitting exactly on a boundary lands in the higher band.
 */
export function suggestGrade(
  scale: GradeScale,
  percentage: number
): GradeEntry | null {
  if (scale.kind === "PERCENTAGE" || scale.entries.length === 0) return null
  return (
    scale.entries.find(
      (e) =>
        e.minPercent !== null &&
        e.maxPercent !== null &&
        percentage >= e.minPercent &&
        percentage <= e.maxPercent
    ) ?? null
  )
}

/** Formats a grade value against its scale, noting inversion where it applies. */
export function formatGradeValue(scale: GradeScale, value: number): string {
  const base = `${value} / ${scale.maxValue}`
  return scale.inverted ? `${base} (lower is better)` : base
}
