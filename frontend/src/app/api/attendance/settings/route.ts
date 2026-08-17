import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// .strict() rejects any field not listed here.
//
// The manual adjustments let a subject carry attendance from before the
// student found Vespor: both are *added* to the counts derived from real
// records (see countSessions in lib/bunk-calculator.ts). They live on Subject
// rather than AttendanceSetting, but they are attendance settings, so they are
// set from here.
const Body = z
  .object({
    subjectId: z.string().trim().min(1).max(100),
    minThreshold: z.number().optional(),
    manualAttendedAdjust: z.number().int().min(0).max(1000).optional(),
    manualTotalAdjust: z.number().int().min(0).max(1000).optional(),
  })
  .strict()
  .refine(
    (b) =>
      b.minThreshold !== undefined ||
      b.manualAttendedAdjust !== undefined ||
      b.manualTotalAdjust !== undefined,
    { message: "Nothing to update" }
  )

// POST /api/attendance/settings — set the attendance rule and/or the carried-
// over class counts for a subject.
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
    `${userId}:attendance:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = Body.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "subjectId and something to update are required" },
      { status: 400 }
    )
  }
  const body = parsed.data

  const subject = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId },
    select: {
      id: true,
      manualAttendedAdjust: true,
      manualTotalAdjust: true,
    },
  })
  if (!subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  if (
    body.manualAttendedAdjust !== undefined ||
    body.manualTotalAdjust !== undefined
  ) {
    const attended = body.manualAttendedAdjust ?? subject.manualAttendedAdjust
    const total = body.manualTotalAdjust ?? subject.manualTotalAdjust
    // Attending more classes than were held is not a state the app can
    // represent — it would report over 100% attendance.
    if (attended > total) {
      return NextResponse.json(
        { error: "Classes attended can't exceed classes held" },
        { status: 400 }
      )
    }
    await prisma.subject.update({
      where: { id: subject.id },
      data: { manualAttendedAdjust: attended, manualTotalAdjust: total },
    })
  }

  if (body.minThreshold === undefined) {
    return NextResponse.json({ ok: true })
  }

  const threshold = Math.min(100, Math.max(0, body.minThreshold))

  const setting = await prisma.attendanceSetting.upsert({
    where: { subjectId: body.subjectId },
    update: { minThreshold: threshold },
    create: { userId, subjectId: body.subjectId, minThreshold: threshold },
  })
  return NextResponse.json(setting)
}
