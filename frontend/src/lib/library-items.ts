// Pure helpers for the library due-date tracker (FEAT-116). Kept dependency-free
// so they can be unit tested and reused between the API layer (fine display on
// the record) and the UI (due-soon/overdue banners, summary totals) without any
// duplication of the date math.

const DAY_MS = 24 * 60 * 60 * 1000
const DEFAULT_RENEWAL_DAYS = 14
// Most campus libraries stop letting you renew after 2 renewals — this is a
// soft warning threshold in the UI, not an enforced limit (some libraries
// allow more, and we don't want to hard-block a real renewal on a guess).
export const SOFT_RENEWAL_LIMIT = 2

function startOfDay(d: Date) {
  const copy = new Date(d)
  copy.setHours(0, 0, 0, 0)
  return copy
}

/** Whole days between today and dueDate. Negative means overdue. */
export function daysUntilDue(dueDate: string | Date, today: Date = new Date()) {
  const due = startOfDay(new Date(dueDate))
  const now = startOfDay(today)
  return Math.round((due.getTime() - now.getTime()) / DAY_MS)
}

export type DueBadge = "wishlist" | "returned" | "lost" | "overdue" | "due-soon" | "ok"

/** Classifies a book's urgency for badge/highlight rendering. "due-soon" is <=3 days out. */
export function dueBadge(
  status: "WISHLIST" | "BORROWED" | "RETURNED" | "LOST",
  dueDate: string | Date | null,
  today: Date = new Date()
): DueBadge {
  if (status === "WISHLIST") return "wishlist"
  if (status === "RETURNED") return "returned"
  if (status === "LOST") return "lost"
  if (!dueDate) return "ok"
  const days = daysUntilDue(dueDate, today)
  if (days < 0) return "overdue"
  if (days <= 3) return "due-soon"
  return "ok"
}

/**
 * Estimated fine in the same currency unit as ratePerDay. Uses the returned
 * date if the book has been returned (fine stopped accruing then), otherwise
 * today. Never negative — a book returned early or not yet due owes nothing.
 */
export function estimateFine(
  dueDate: string | Date | null,
  ratePerDay: number | null | undefined,
  returnedDate: string | Date | null,
  today: Date = new Date()
): number {
  if (!dueDate || !ratePerDay || ratePerDay <= 0) return 0
  const end = returnedDate ? new Date(returnedDate) : today
  const overdueDays = -daysUntilDue(dueDate, end)
  return overdueDays > 0 ? overdueDays * ratePerDay : 0
}

/** Pushes a due date forward by the standard renewal period (default 14 days). */
export function renewedDueDate(
  currentDueDate: string | Date,
  days: number = DEFAULT_RENEWAL_DAYS
) {
  const next = new Date(currentDueDate)
  next.setDate(next.getDate() + days)
  return next
}
