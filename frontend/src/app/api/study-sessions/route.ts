import { NextResponse } from "next/server"
import { z } from "zod"
import { withIdempotency } from "@/lib/idempotency"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

const HEATMAP_DAYS = 105 // ~15 weeks

// GET /api/study-sessions — day-bucketed focus minutes for the heatmap.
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
    `${userId}:study-sessions:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const since = new Date()
  since.setDate(since.getDate() - HEATMAP_DAYS)

  const sessions = await prisma.studySession.findMany({
    where: { userId, date: { gte: since } },
    select: { date: true, minutes: true },
    orderBy: { date: "asc" },
  })

  // Return raw timestamps; the client buckets by the VIEWER'S local calendar
  // day. Bucketing here would use UTC (serverless runs in UTC) and paint
  // late-night IST sessions on the previous day — Vespor is India-first, so a
  // session logged at 02:00 IST must count toward that day, not the day before.
  const rows = sessions.map((s) => ({
    date: s.date.toISOString(),
    minutes: s.minutes,
  }))

  return NextResponse.json(rows, {
    headers: {
      "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
    },
  })
}

// .strict() rejects any field not listed here.
const StudySessionBody = z
  .object({
    minutes: z.number().int().min(1).max(600),
    subjectId: z.string().trim().max(100).nullable().optional(),
  })
  .strict()

// POST /api/study-sessions — log a focus session.
export async function POST(req: Request) {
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
    `${userId}:study-sessions:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "study-sessions:create", () =>
    createStudySession(req, userId)
  )
}

async function createStudySession(req: Request, userId: string) {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = StudySessionBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  // Ownership: if linking to a subject, it must belong to the current user.
  if (body.subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: body.subjectId, userId },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
  }

  const session = await prisma.studySession.create({
    data: {
      userId,
      minutes: body.minutes,
      subjectId: body.subjectId || null,
    },
  })
  return NextResponse.json(session, { status: 201 })
}
