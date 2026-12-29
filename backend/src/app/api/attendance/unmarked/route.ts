import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { asDates, holidayDays } from "@/lib/attendance/holidays"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { generateRecentSessions } from "@/lib/attendance/sessions"

// GET /api/attendance/unmarked — classes that have already happened but that
// the student never answered for. These count toward neither side of the
// attendance percentage, so this list is the only thing standing between an
// honest number and a stale one. It powers the catch-up strip.

const MAX_ROWS = 30

export async function GET() {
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

  try {
    await generateRecentSessions(userId)
  } catch (err) {
    console.error("[attendance/unmarked] session generation failed", err)
  }

  // Today counts as answerable — a morning class is over by the afternoon, and
  // making students wait until tomorrow to mark it is how backlogs start.
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  const off = await holidayDays(userId)
  const sessions = await prisma.attendanceRecord.findMany({
    where: {
      userId,
      status: null,
      sessionStatus: { not: "CANCELLED" },
      date: { lte: today, notIn: asDates(off) },
    },
    orderBy: [{ date: "desc" }, { startTime: "asc" }],
    take: MAX_ROWS,
    select: {
      id: true,
      subjectId: true,
      date: true,
      startTime: true,
      endTime: true,
      subject: { select: { name: true, code: true, color: true } },
    },
  })

  return NextResponse.json(
    sessions.map((s) => ({
      id: s.id,
      subjectId: s.subjectId,
      subjectName: s.subject.name,
      subjectCode: s.subject.code,
      color: s.subject.color,
      date: s.date,
      startTime: s.startTime,
      endTime: s.endTime,
    })),
    { headers: { "Cache-Control": "private, max-age=15" } }
  )
}
