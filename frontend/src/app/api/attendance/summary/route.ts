import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { cancelOnHolidays, holidayDays } from "@/lib/attendance/holidays"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import {
  countSessions,
  marginSentence,
  summarize,
} from "@/lib/attendance/bunk-calculator"
import { generateRecentSessions } from "@/lib/attendance/sessions"

// GET /api/attendance/summary — attendance % + bunk stats for ALL of the
// current user's subjects in a single round-trip.  This eliminates the N+1
// lazy-load pattern where the mobile apps fired one request per subject row.
//
// This route is also where sessions get materialised from the timetable: it is
// on the path of every attendance surface, so generating here means no extra
// cron. See lib/sessions.ts.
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

  // Fill in any classes the timetable says happened but that have no row yet.
  // Best-effort: a student with no timetable, or a transient write failure,
  // must not lose the ability to read their attendance.
  try {
    await generateRecentSessions(userId)
  } catch (err) {
    console.error("[attendance/summary] session generation failed", err)
  }

  // Subjects first (settings needs their ids), then records + settings in
  // parallel — 3 queries total regardless of how many subjects the user has.
  const subjects = await prisma.subject.findMany({
    where: { userId },
    select: {
      id: true,
      name: true,
      code: true,
      color: true,
      minAttendancePct: true,
      manualAttendedAdjust: true,
      manualTotalAdjust: true,
    },
  })
  const [rows, off, allSettings, profile] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: { userId },
      select: {
        subjectId: true,
        status: true,
        sessionStatus: true,
        date: true,
      },
    }),
    holidayDays(userId),
    prisma.attendanceSetting.findMany({
      where: { subjectId: { in: subjects.map((s) => s.id) } },
    }),
    prisma.studentProfile.findUnique({
      where: { userId },
      select: { minAttendancePct: true },
    }),
  ])
  const records = cancelOnHolidays(rows, off)
  const thresholdMap: Record<string, number> = {}
  for (const s of allSettings) {
    thresholdMap[s.subjectId] = s.minThreshold
  }

  // Build per-subject summary. The requirement resolves most-specific-first:
  // the per-subject setting, then the subject's own override, then the
  // profile-wide rule. null anywhere down that chain means "no requirement",
  // which is a real answer — not every institution mandates attendance.
  const summary = subjects.map((subject) => {
    const subjectRecords = records.filter((r) => r.subjectId === subject.id)
    const requiredPct =
      thresholdMap[subject.id] ??
      subject.minAttendancePct ??
      profile?.minAttendancePct ??
      null

    const { attended, total } = countSessions(subjectRecords, {
      attended: subject.manualAttendedAdjust,
      total: subject.manualTotalAdjust,
    })
    const s = summarize(attended, total, requiredPct)

    return {
      subjectId: subject.id,
      subjectName: subject.name,
      subjectCode: subject.code,
      color: subject.color,
      percentage: s.percentage,
      threshold: s.requiredPct,
      total: s.total,
      attended: s.attended,
      state: s.state,
      isSafe: s.state === "safe" || s.state === "none",
      canBunk: s.canBunk,
      mustAttend: s.mustAttend,
      margin: marginSentence(s),
      // Classes carried over from before the student started using Vespor,
      // echoed back so the UI can show and edit what it already stored.
      carriedAttended: subject.manualAttendedAdjust,
      carriedTotal: subject.manualTotalAdjust,
    }
  })

  return NextResponse.json(summary, {
    headers: {
      "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
    },
  })
}
