import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { cancelOnHolidays, holidayDays } from "@/lib/attendance/holidays"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// GET /api/attendance/day?date=yyyy-mm-dd — every session row on one day,
// across all subjects, in one round-trip.
//
// The Today screen used to call /api/attendance?subjectId=… once per distinct
// subject on the timetable, and each of those returned that subject's ENTIRE
// attendance history just so the row could find the single record for today.
// N requests and a full history download to render N tick marks. This is the
// same information for one day, once.
//
// Read-only on purpose: session rows are materialized lazily by the summary
// and unmarked endpoints (lib/sessions.ts), both of which the Today screen
// already renders, so there is nothing to backfill here.
export async function GET(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${userId}:attendance:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const raw = new URL(req.url).searchParams.get("date")
  if (raw !== null && !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return NextResponse.json(
      { error: "date must be yyyy-mm-dd" },
      { status: 400 }
    )
  }

  // `date` is a Postgres DATE column, so the day is pinned at UTC midnight —
  // the same convention lib/sessions.ts writes with.
  const day = raw ? new Date(`${raw}T00:00:00.000Z`) : new Date()
  if (Number.isNaN(day.getTime())) {
    return NextResponse.json({ error: "invalid date" }, { status: 400 })
  }
  day.setUTCHours(0, 0, 0, 0)

  const records = await prisma.attendanceRecord.findMany({
    where: { userId, date: day },
    orderBy: { startTime: "asc" },
    select: {
      id: true,
      subjectId: true,
      slotId: true,
      status: true,
      sessionStatus: true,
      date: true,
      startTime: true,
      endTime: true,
      note: true,
    },
  })

  return NextResponse.json(
    { records: cancelOnHolidays(records, await holidayDays(userId)) },
    { headers: { "Cache-Control": "private, max-age=15" } }
  )
}
