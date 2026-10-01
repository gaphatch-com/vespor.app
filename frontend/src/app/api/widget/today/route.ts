import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { loadTodaySlots } from "@/lib/schedule/today-slots"
import { loadSubjectSummaries } from "@/lib/attendance/subject-summaries"
import { localMinutes } from "@/lib/notifications/reminders"
import { buildWidgetPayload, etagFor, matchesEtag } from "@/lib/widget/today"

const DAY_MS = 86_400_000

// GET /api/widget/today — the small payload the home-screen widgets render.
// Conditional: send If-None-Match and an unchanged day answers 304.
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
    `${userId}:widget-today:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const now = new Date()
  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { timezone: true },
  })
  const timezone = profile?.timezone ?? "Asia/Kolkata"

  const [{ date, slots }, tasks] = await Promise.all([
    loadTodaySlots(userId, now, timezone),
    prisma.task.findMany({
      where: {
        userId,
        completed: false,
        dueAt: { not: null, lte: new Date(now.getTime() + DAY_MS) },
      },
      orderBy: { dueAt: "asc" },
      take: 20,
      select: { id: true, title: true, dueAt: true },
    }),
  ])

  const summaries = await loadSubjectSummaries(
    userId,
    Array.from(new Set(slots.map((s) => s.subjectId)))
  )

  const payload = buildWidgetPayload({
    date,
    nowMinutes: localMinutes(now, timezone),
    now,
    slots,
    summaries,
    tasks: tasks.map((t) => ({
      id: t.id,
      title: t.title,
      dueAt: t.dueAt as Date,
    })),
  })

  const etag = etagFor(payload)
  const headers = {
    ETag: etag,
    "Cache-Control": "private, max-age=60",
    Vary: "Authorization",
  }
  if (matchesEtag(req.headers.get("if-none-match"), etag)) {
    return new NextResponse(null, { status: 304, headers })
  }
  return NextResponse.json(payload, { headers })
}
