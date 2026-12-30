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

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/ // HH:MM, 00:00-23:59

// GET /api/class-slots — the current user's personal timetable.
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
    `${userId}:class-slots:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const slots = await prisma.classSlot.findMany({
    where: { userId },
    orderBy: [{ day: "asc" }, { startTime: "asc" }],
    include: { subject: { select: { id: true, name: true, color: true } } },
  })
  return NextResponse.json(slots)
}

// .strict() rejects any field not listed here.
const ClassSlotBody = z
  .object({
    subjectId: z.string().trim().min(1).max(100),
    day: z.enum(DAYS),
    startTime: z.string().trim().regex(TIME_RE, "Expected HH:MM"),
    endTime: z.string().trim().regex(TIME_RE, "Expected HH:MM"),
    room: z.string().trim().max(100).nullable().optional(),
  })
  .strict()

// POST /api/class-slots — add a timetable slot.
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
    `${userId}:class-slots:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "class-slots:create", () =>
    createClassSlot(req, userId)
  )
}

async function createClassSlot(req: Request, userId: string) {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = ClassSlotBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  if (body.endTime <= body.startTime) {
    return NextResponse.json(
      { error: "endTime must be after startTime" },
      { status: 400 }
    )
  }

  // Ownership: the subject must belong to the current user.
  const owned = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const slot = await prisma.classSlot.create({
    data: {
      userId,
      subjectId: body.subjectId,
      day: body.day,
      startTime: body.startTime,
      endTime: body.endTime,
      room: body.room?.trim() || null,
    },
    include: { subject: { select: { id: true, name: true, color: true } } },
  })
  return NextResponse.json(slot, { status: 201 })
}
