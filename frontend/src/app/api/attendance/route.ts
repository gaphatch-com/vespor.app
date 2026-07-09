import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/rate-limit"

// GET /api/attendance?subjectId=xxx — records for a subject + its threshold.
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
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const subjectId = new URL(req.url).searchParams.get("subjectId")
  if (!subjectId || subjectId.length > 100) {
    return NextResponse.json({ error: "subjectId required" }, { status: 400 })
  }

  const [records, setting] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: { userId, subjectId },
      orderBy: { date: "desc" },
    }),
    prisma.attendanceSetting.findUnique({ where: { subjectId } }),
  ])

  return NextResponse.json(
    { records, threshold: setting?.minThreshold ?? 75 },
    { headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" } }
  )
}

// .strict() rejects any field not listed here.
const MarkBody = z
  .object({
    subjectId: z.string().trim().min(1).max(100),
    status: z.enum(["PRESENT", "ABSENT", "LATE"]),
    date: z.string().trim().max(30).optional(), // yyyy-mm-dd
    note: z.string().trim().max(1000).nullable().optional(),
  })
  .strict()

// POST /api/attendance — mark attendance for a day (one record per subject+date).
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
  const parsed = MarkBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "subjectId and status required" },
      { status: 400 }
    )
  }
  const body = parsed.data

  // Ownership: the subject must belong to the current user.
  const subject = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId },
    select: { id: true },
  })
  if (!subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const date = new Date(body.date ?? new Date().toISOString().slice(0, 10))

  // One record per subject+date — update if it already exists.
  const existing = await prisma.attendanceRecord.findFirst({
    where: { userId, subjectId: body.subjectId, date },
    select: { id: true },
  })

  const record = existing
    ? await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: { status: body.status, note: body.note ?? null },
      })
    : await prisma.attendanceRecord.create({
        data: {
          userId,
          subjectId: body.subjectId,
          status: body.status,
          date,
          note: body.note ?? null,
        },
      })

  return NextResponse.json(record, { status: existing ? 200 : 201 })
}
