import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/rate-limit"

// GET /api/attendance/summary — attendance % + bunk stats for ALL of the
// current user's subjects in a single round-trip.  This eliminates the N+1
// lazy-load pattern where the mobile apps fired one request per subject row.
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
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Subjects first (settings needs their ids), then records + settings in
  // parallel — 3 queries total regardless of how many subjects the user has.
  const subjects = await prisma.subject.findMany({
    where: { userId },
    select: { id: true, name: true, code: true, color: true },
  })
  const [records, allSettings] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: { userId },
      select: { subjectId: true, status: true, date: true },
    }),
    prisma.attendanceSetting.findMany({
      where: { subjectId: { in: subjects.map((s) => s.id) } },
    }),
  ])
  const thresholdMap: Record<string, number> = {}
  for (const s of allSettings) {
    thresholdMap[s.subjectId] = s.minThreshold
  }

  // Build per-subject summary.
  const summary = subjects.map((subject) => {
    const subjectRecords = records.filter((r) => r.subjectId === subject.id)
    const threshold = thresholdMap[subject.id] ?? 75
    const total = subjectRecords.length
    const attended = subjectRecords.filter((r) => r.status === "PRESENT").length
    const percentage = total === 0 ? 100 : Math.round((attended / total) * 100)
    const canBunk = Math.max(0, attended - Math.ceil((threshold / 100) * total))

    return {
      subjectId: subject.id,
      subjectName: subject.name,
      percentage,
      threshold,
      total,
      attended,
      isSafe: percentage >= threshold,
      canBunk,
      mustAttend: Math.max(
        0,
        Math.ceil((threshold / 100) * (total + 1)) - attended
      ),
    }
  })

  return NextResponse.json(summary, {
    headers: {
      "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
    },
  })
}
