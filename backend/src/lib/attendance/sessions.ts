import { prisma } from "@/lib/prisma"
import { dateKey, holidayDays } from "@/lib/attendance/holidays"
import type { DayOfWeek } from "@prisma/client"

// Class sessions are materialised from the user's weekly ClassSlots rather than
// computed on read, so a class can exist in an *unmarked* state. That is the
// whole point: a session the student never told us about is unknown, not an
// absence, and it has to be a row for the catch-up prompt to have something to
// point at.
//
// Generation is idempotent — attendance_records carries a unique index on
// (user_id, slot_id, date), so re-running only ever fills gaps. That lets this
// be called lazily on read instead of needing its own cron.

// JS getDay() is 0 = Sunday; the Prisma enum starts at Monday.
const DAY_BY_INDEX: DayOfWeek[] = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
]

/** UTC midnight for a date, so a @db.Date column never drifts by a timezone. */
function utcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

function addDays(d: Date, n: number): Date {
  const out = new Date(d)
  out.setUTCDate(out.getUTCDate() + n)
  return out
}

/** How far back a lazy generation reaches. Two weeks is enough to catch a
 *  student returning after a break without replaying a whole semester on every
 *  page load. */
export const BACKFILL_DAYS = 14

/**
 * Materialise sessions for every slot the user has, over [from, to] inclusive.
 * Returns how many rows were created. Existing rows — marked or not — are left
 * untouched.
 */
export async function generateSessions(
  userId: string,
  from: Date,
  to: Date
): Promise<number> {
  const slots = await prisma.classSlot.findMany({
    where: { userId },
    select: {
      id: true,
      subjectId: true,
      day: true,
      startTime: true,
      endTime: true,
      effectiveFrom: true,
      effectiveTo: true,
    },
  })
  if (slots.length === 0) return 0

  const off = await holidayDays(userId)
  const start = utcDay(from)
  const end = utcDay(to)

  const rows: {
    userId: string
    subjectId: string
    slotId: string
    date: Date
    startTime: string
    endTime: string
  }[] = []

  for (let d = start; d <= end; d = addDays(d, 1)) {
    if (off.has(dateKey(d))) continue
    const day = DAY_BY_INDEX[d.getUTCDay()]
    for (const slot of slots) {
      if (slot.day !== day) continue
      // A slot only produces classes inside its own window, so dropping a
      // subject mid-term stops future sessions without erasing past ones.
      if (slot.effectiveFrom && d < utcDay(slot.effectiveFrom)) continue
      if (slot.effectiveTo && d > utcDay(slot.effectiveTo)) continue
      rows.push({
        userId,
        subjectId: slot.subjectId,
        slotId: slot.id,
        date: d,
        startTime: slot.startTime,
        endTime: slot.endTime,
      })
    }
  }
  if (rows.length === 0) return 0

  // skipDuplicates leans on the (user_id, slot_id, date) unique index, so
  // concurrent requests racing to generate the same day cannot double up.
  const result = await prisma.attendanceRecord.createMany({
    data: rows,
    skipDuplicates: true,
  })
  return result.count
}

/** The common case: fill in the recent past up to today. */
export async function generateRecentSessions(
  userId: string,
  now: Date = new Date()
): Promise<number> {
  return generateSessions(userId, addDays(utcDay(now), -BACKFILL_DAYS), now)
}
