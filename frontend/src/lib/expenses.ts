// Pure aggregation helpers for the expense tracker (FEAT-107). Framework-
// agnostic — no Prisma/Next imports — so the API routes and the AI
// spend-summary route can share the same bucketing logic without
// re-deriving it, and it stays trivially unit-testable.

export type ExpenseRow = {
  amount: number
  category: string
  date: string // ISO date (YYYY-MM-DD) or full ISO datetime
}

export type Bucket = {
  label: string
  total: number
  byCategory: Record<string, number>
}

export type Granularity = "weekly" | "monthly"

// ISO-8601 week label, e.g. "2026-W31". Matches the definition used by
// most calendar apps (week containing the year's first Thursday is week 1).
function isoWeekLabel(input: Date): string {
  const date = new Date(
    Date.UTC(input.getFullYear(), input.getMonth(), input.getDate())
  )
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(
    ((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7
  )
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`
}

function monthLabel(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

/** Groups expense rows into weekly or monthly buckets, sorted chronologically. */
export function bucketExpenses(
  rows: ExpenseRow[],
  granularity: Granularity
): Bucket[] {
  const map = new Map<string, Bucket>()
  for (const row of rows) {
    const d = new Date(row.date)
    const label = granularity === "weekly" ? isoWeekLabel(d) : monthLabel(d)
    const bucket = map.get(label) ?? { label, total: 0, byCategory: {} }
    bucket.total += row.amount
    bucket.byCategory[row.category] =
      (bucket.byCategory[row.category] ?? 0) + row.amount
    map.set(label, bucket)
  }
  // Array.from rather than [...map.values()] — this repo's tsconfig has no
  // explicit `target`/downlevelIteration, so spreading a Map iterator fails
  // to compile (TS2802); Array.from doesn't hit that check.
  return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label))
}

/** Grand total per category across all given rows. */
export function totalsByCategory(rows: ExpenseRow[]): Record<string, number> {
  const totals: Record<string, number> = {}
  for (const row of rows) {
    totals[row.category] = (totals[row.category] ?? 0) + row.amount
  }
  return totals
}

/** Sum of `amount` across all given rows. */
export function grandTotal(rows: ExpenseRow[]): number {
  return rows.reduce((sum, r) => sum + r.amount, 0)
}
