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
    // Last day of a longer break, inclusive. Each day is stored on its own.
    until: z.string().date().optional(),
  })
  .strict()
  .refine((b) => !b.until || b.until >= b.date, "Ends before it starts")

const DAY_MS = 86_400_000
const MAX_DAYS = 90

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
    const { title, date, until } = parsed.data
    const first = new Date(`${date}T00:00:00.000Z`)
    if (until) {
      const last = new Date(`${until}T00:00:00.000Z`)
      const days = Math.round((last.getTime() - first.getTime()) / DAY_MS) + 1
      if (days > MAX_DAYS) {
        return NextResponse.json(
          { error: `A break can be up to ${MAX_DAYS} days` },
          { status: 400 }
        )
      }
      await prisma.holiday.createMany({
        data: Array.from({ length: days }, (_, i) => ({
          userId,
          title,
          date: new Date(first.getTime() + i * DAY_MS),
        })),
      })
      return NextResponse.json({ ok: true, days }, { status: 201 })
    }
    const holiday = await prisma.holiday.create({
      data: {
        userId,
        title,
        date: first,
      },
    })
    return NextResponse.json(holiday, { status: 201 })
  })
}
