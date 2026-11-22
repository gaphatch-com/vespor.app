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

// .strict() rejects any field not listed here. Both fields are optional so a
// caller can cancel a class without asserting attendance, or vice versa.
const PatchBody = z
  .object({
    status: z
      .enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"])
      .nullable()
      .optional(),
    sessionStatus: z.enum(["SCHEDULED", "HELD", "CANCELLED"]).optional(),
    note: z.string().trim().max(1000).nullable().optional(),
  })
  .strict()

// PATCH /api/attendance/[id] — mark, re-mark, un-mark or cancel one session.
// This is what the catch-up strip calls: it already knows the session's id,
// so it does not need to re-derive subject + date the way POST does.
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
  const parsed = PatchBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  // Ownership is enforced by the compound where clause, not by a prior read —
  // updateMany with userId in the filter cannot touch another user's row.
  const { count } = await prisma.attendanceRecord.updateMany({
    where: { id: params.id, userId },
    data: {
      ...(body.status !== undefined
        ? {
            status: body.status,
            markedAt: body.status === null ? null : new Date(),
          }
        : {}),
      ...(body.sessionStatus !== undefined
        ? { sessionStatus: body.sessionStatus }
        : {}),
      ...(body.note !== undefined ? { note: body.note } : {}),
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const record = await prisma.attendanceRecord.findFirst({
    where: { id: params.id, userId },
  })
  return NextResponse.json(record)
}

// DELETE /api/attendance/[id] — remove a record the current user owns.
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
    `${userId}:attendance:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.attendanceRecord.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
