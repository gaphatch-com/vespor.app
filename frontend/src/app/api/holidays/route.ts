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

// GET /api/holidays — the current user's holidays.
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
    `${userId}:holidays:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const holidays = await prisma.holiday.findMany({
    where: { userId },
    orderBy: { date: "asc" },
  })
  return NextResponse.json(holidays)
}

// .strict() rejects any field not listed here.
const HolidayBody = z
  .object({
    title: z.string().trim().min(1).max(120),
    date: z.string().date(), // yyyy-mm-dd
  })
  .strict()

// POST /api/holidays — mark a day off.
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
    `${userId}:holidays:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "holidays:create", async () => {
    const parsed = HolidayBody.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 })
    }
    const holiday = await prisma.holiday.create({
      data: {
        userId,
        title: parsed.data.title,
        date: new Date(`${parsed.data.date}T00:00:00.000Z`),
      },
    })
    return NextResponse.json(holiday, { status: 201 })
  })
}
