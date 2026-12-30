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

// .strict() rejects any field not listed here.
const HolidayBody = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    date: z.string().date().optional(),
  })
  .strict()

// PATCH /api/holidays/[id] — rename or move a holiday the user owns.
export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params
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
    `${userId}:holidays:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const parsed = HolidayBody.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const { title, date } = parsed.data

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.holiday.updateMany({
    where: { id, userId },
    data: {
      title,
      date: date ? new Date(`${date}T00:00:00.000Z`) : undefined,
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}

// DELETE /api/holidays/[id]
export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params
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
    `${userId}:holidays:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const { count } = await prisma.holiday.deleteMany({ where: { id, userId } })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
