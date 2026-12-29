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

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

/** UTC midnight for a date string, matching the @db.Date convention used
 * elsewhere (see lib/sessions.ts). */
function parseDateParam(value: string | null): Date | null {
  if (!value || !DATE_RE.test(value)) return null
  const d = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

// GET /api/schedule?date=YYYY-MM-DD — a day's blocks (generated + manual).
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
    `${userId}:schedule:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const date = parseDateParam(new URL(req.url).searchParams.get("date"))
  if (!date) {
    return NextResponse.json(
      { error: "Invalid or missing date" },
      { status: 400 }
    )
  }

  const blocks = await prisma.scheduleBlock.findMany({
    where: { userId, date },
    orderBy: { startTime: "asc" },
    include: { subject: { select: { name: true, color: true } } },
  })
  return NextResponse.json(blocks)
}

// .strict() rejects any field not listed here.
const BlockBody = z
  .object({
    date: z.string().regex(DATE_RE),
    label: z.string().trim().min(1).max(200),
    startTime: z.string().regex(TIME_RE),
    endTime: z.string().regex(TIME_RE),
    subjectId: z.string().trim().max(100).optional(),
    taskId: z.string().trim().max(100).optional(),
  })
  .strict()
  .refine((b) => b.startTime < b.endTime, "End time must be after start time")

// POST /api/schedule — add a manual block (source=MANUAL). Generated blocks
// only ever come from /api/schedule/generate.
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
    `${userId}:schedule:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "schedule:create", () =>
    createBlock(req, userId)
  )
}

async function createBlock(req: Request, userId: string) {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = BlockBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const body = parsed.data
  const date = parseDateParam(body.date)
  if (!date) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 })
  }

  if (body.subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: body.subjectId, userId },
      select: { id: true },
    })
    if (!owned)
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }
  if (body.taskId) {
    const owned = await prisma.task.findFirst({
      where: { id: body.taskId, userId },
      select: { id: true },
    })
    if (!owned)
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
  }

  const block = await prisma.scheduleBlock.create({
    data: {
      userId,
      date,
      label: body.label.trim(),
      startTime: body.startTime,
      endTime: body.endTime,
      subjectId: body.subjectId || null,
      taskId: body.taskId || null,
      source: "MANUAL",
    },
  })
  return NextResponse.json(block, { status: 201 })
}
