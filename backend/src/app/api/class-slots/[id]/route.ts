import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/ // HH:MM, 00:00-23:59

// .strict() rejects any field not listed here.
const ClassSlotBody = z
  .object({
    subjectId: z.string().trim().min(1).max(100).optional(),
    day: z.enum(DAYS).optional(),
    startTime: z.string().trim().regex(TIME_RE, "Expected HH:MM").optional(),
    endTime: z.string().trim().regex(TIME_RE, "Expected HH:MM").optional(),
    room: z.string().trim().max(100).nullable().optional(),
  })
  .strict()

// PATCH /api/class-slots/[id] — partial update of a timetable slot the user owns.
export async function PATCH(req: Request, { params: routeParams }: Params) {
  const params = await routeParams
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

  const existing = await prisma.classSlot.findFirst({
    where: { id: params.id, userId },
    select: { startTime: true, endTime: true },
  })
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const finalStart = body.startTime ?? existing.startTime
  const finalEnd = body.endTime ?? existing.endTime
  if (finalEnd <= finalStart) {
    return NextResponse.json(
      { error: "endTime must be after startTime" },
      { status: 400 }
    )
  }

  // Ownership: if reassigning to a different subject, it must belong to the user.
  if (body.subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: body.subjectId, userId },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
  }

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.classSlot.updateMany({
    where: { id: params.id, userId },
    data: {
      subjectId: body.subjectId ?? undefined,
      day: body.day ?? undefined,
      startTime: body.startTime ?? undefined,
      endTime: body.endTime ?? undefined,
      room: body.room !== undefined ? body.room?.trim() || null : undefined,
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const slot = await prisma.classSlot.findUnique({
    where: { id: params.id },
    include: { subject: { select: { id: true, name: true, color: true } } },
  })
  return NextResponse.json(slot)
}

// DELETE /api/class-slots/[id]
export async function DELETE(_req: Request, { params: routeParams }: Params) {
  const params = await routeParams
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

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.classSlot.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
