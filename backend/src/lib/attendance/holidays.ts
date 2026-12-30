import { prisma } from "@/lib/prisma"

// A holiday means no class was held, so its sessions count toward neither
// attended nor total. Readers pass their records through
// `cancelOnHolidays()`, which reports those sessions as CANCELLED: the one
// state every counter and every app already leaves out. The stored rows are
// not changed, so removing a holiday brings the marks back.

export const dateKey = (d: Date) => d.toISOString().slice(0, 10)

/** The user's days off as yyyy-mm-dd. */
export async function holidayDays(userId: string): Promise<Set<string>> {
  const rows = await prisma.holiday.findMany({
    where: { userId },
    select: { date: true },
  })
  return new Set(rows.map((r) => dateKey(r.date)))
}

export function cancelOnHolidays<
  T extends { date: Date; sessionStatus: string },
>(records: T[], days: Set<string>): T[] {
  if (days.size === 0) return records
  return records.map((r) =>
    days.has(dateKey(r.date)) ? { ...r, sessionStatus: "CANCELLED" } : r
  )
}

/** Holidays as dates, for `notIn` filters on @db.Date columns. */
export const asDates = (days: Set<string>) =>
  Array.from(days, (d) => new Date(`${d}T00:00:00.000Z`))
