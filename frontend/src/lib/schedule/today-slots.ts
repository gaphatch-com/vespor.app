import { prisma } from "@/lib/prisma"
import { holidayDays } from "@/lib/attendance/holidays"
import { localDate } from "@/lib/notifications/digest"
import { dayOfWeekFor } from "@/lib/time/day-of-week"

export type TodaySlot = {
  id: string
  startTime: string
  endTime: string
  room: string | null
  subjectId: string
  subjectName: string
  cancelled: boolean
}

function utcMidnight(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

/** A slot only produces classes inside its own window (inclusive), so dropping
 *  a subject mid-term stops future classes without erasing past ones. */
export function slotAppliesOn(
  slot: { effectiveFrom: Date | null; effectiveTo: Date | null },
  dateStr: string
): boolean {
  const day = new Date(`${dateStr}T00:00:00.000Z`).getTime()
  if (slot.effectiveFrom && day < utcMidnight(slot.effectiveFrom)) return false
  if (slot.effectiveTo && day > utcMidnight(slot.effectiveTo)) return false
  return true
}

/** The user's timetable for their local "today", with cancelled sessions
 *  flagged. Shared by the reminders cron and the widget endpoint. */
export async function loadTodaySlots(
  userId: string,
  now: Date,
  timezone: string
): Promise<{ date: string; slots: TodaySlot[] }> {
  const date = localDate(now, timezone)
  const rows = await prisma.classSlot.findMany({
    where: { userId, day: dayOfWeekFor(date) },
    orderBy: { startTime: "asc" },
    select: {
      id: true,
      startTime: true,
      endTime: true,
      room: true,
      subjectId: true,
      effectiveFrom: true,
      effectiveTo: true,
      subject: { select: { name: true } },
    },
  })
  const applicable = rows.filter((r) => slotAppliesOn(r, date))
  if (applicable.length === 0) return { date, slots: [] }
  if ((await holidayDays(userId)).has(date)) return { date, slots: [] }

  const cancelledRows = await prisma.attendanceRecord.findMany({
    where: {
      userId,
      date: new Date(`${date}T00:00:00.000Z`),
      sessionStatus: "CANCELLED",
      slotId: { in: applicable.map((r) => r.id) },
    },
    select: { slotId: true },
  })
  const cancelled = new Set(cancelledRows.map((c) => c.slotId))

  return {
    date,
    slots: applicable.map((r) => ({
      id: r.id,
      startTime: r.startTime,
      endTime: r.endTime,
      room: r.room,
      subjectId: r.subjectId,
      subjectName: r.subject.name,
      cancelled: cancelled.has(r.id),
    })),
  }
}
