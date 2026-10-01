import type { DayOfWeek } from "@prisma/client"

// JS getUTCDay() is 0 = Sunday; the Prisma enum lists Monday first, so index by
// position in this array rather than by enum order.
export const DAY_BY_INDEX: DayOfWeek[] = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
]

/** Weekday of a YYYY-MM-DD calendar date, independent of the server timezone.
 *  Noon UTC keeps the date stable whichever way an offset would push it. */
export function dayOfWeekFor(dateStr: string): DayOfWeek {
  return DAY_BY_INDEX[new Date(`${dateStr}T12:00:00.000Z`).getUTCDay()]
}
