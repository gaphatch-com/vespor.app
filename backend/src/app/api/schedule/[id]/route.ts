import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

// .strict() rejects any field not listed here.
const BlockBody = z
  .object({
    label: z.string().trim().min(1).max(200).optional(),
    startTime: z.string().regex(TIME_RE).optional(),
    endTime: z.string().regex(TIME_RE).optional(),
    completed: z.boolean().optional(),
  })
  .strict()

// PATCH /api/schedule/[id] — edit (reschedule/rename) or toggle complete.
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
    `${userId}:schedule:write`,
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
  const parsed = BlockBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const body = parsed.data

  const existing = await prisma.scheduleBlock.findFirst({
    where: { id: params.id, userId },
    select: { startTime: true, endTime: true },
  })
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (
    (body.startTime ?? existing.startTime) >= (body.endTime ?? existing.endTime)
  ) {
    return NextResponse.json(
      { error: "End time must be after start time" },
      { status: 400 }
    )
  }

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.scheduleBlock.updateMany({
    where: { id: params.id, userId },
    data: {
      label: body.label?.trim() || undefined,
      startTime: body.startTime ?? undefined,
      endTime: body.endTime ?? undefined,
      completed: body.completed ?? undefined,
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const row = await prisma.scheduleBlock.findFirst({
    where: { id: params.id, userId },
  })
  return NextResponse.json(row)
}

// DELETE /api/schedule/[id]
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
    `${userId}:schedule:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.scheduleBlock.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
