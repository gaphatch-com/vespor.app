// Asia/Kolkata calendar helpers — the single way day-dependent UI computes
// "what day is it".
//
// Vercel SSRs in UTC while students' browsers run in IST, a 5.5-hour split
// that made `new Date().getDate()` / `toLocaleDateString(undefined, …)`
// render different values on the server and the client — React hydration
// error #425 on the dashboard, planner, and digest. Everything date-shaped
// on those surfaces must go through here: both sides compute the IST
// calendar day from the same instant, so they agree.

const IST = "Asia/Kolkata"

export interface IstDateParts {
  year: number
  month: number // 1–12
  day: number // 1–31
  weekday: number // 0 = Sunday, matches JS getDay() order
}

export function istDateParts(date = new Date()): IstDateParts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: IST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  })
  const parts: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {}
  for (const p of fmt.formatToParts(date)) parts[p.type] = p.value
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  }
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    weekday: weekdayMap[parts.weekday ?? "Sun"],
  }
}

/** Calendar-day difference in IST — "due later today" counts as today. */
export function daysUntil(iso: string): number {
  const due = istDateParts(new Date(iso))
  const now = istDateParts()
  const dueDay = Date.UTC(due.year, due.month - 1, due.day)
  const today = Date.UTC(now.year, now.month - 1, now.day)
  return Math.round((dueDay - today) / 86_400_000)
}

/** Short IST-aware day label, e.g. "Aug 17" — stable across SSR/hydration. */
export function istDayLabel(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST,
    day: "numeric",
    month: "short",
  }).format(new Date(iso))
}
