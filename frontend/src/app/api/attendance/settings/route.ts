import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/rate-limit"

// .strict() rejects any field not listed here.
const Body = z
  .object({
    subjectId: z.string().trim().min(1).max(100),
    minThreshold: z.number(),
  })
  .strict()

// POST /api/attendance/settings — set the min attendance % for a subject.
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
      { error: "subjectId and minThreshold required" },
      { status: 400 }
    )
  }
  const body = parsed.data

  const subject = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId },
    select: { id: true },
  })
  if (!subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const threshold = Math.min(100, Math.max(0, body.minThreshold))

  const setting = await prisma.attendanceSetting.upsert({
    where: { subjectId: body.subjectId },
    update: { minThreshold: threshold },
    create: { userId, subjectId: body.subjectId, minThreshold: threshold },
  })
  return NextResponse.json(setting)
}
