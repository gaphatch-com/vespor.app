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

// GET /api/habits — the current user's active habits, each with its logged
// dates flattened to a plain YYYY-MM-DD string array so features/habits/habit-tracker.ts
// (framework-agnostic) can build the loggedDateKeys Set client-side.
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
    `${userId}:habits:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const habits = await prisma.habit.findMany({
    where: { userId, archived: false },
    orderBy: { createdAt: "asc" },
    include: { logs: { select: { date: true } } },
  })

  const payload = habits.map(({ logs, ...habit }) => ({
    ...habit,
    logDates: logs.map((l) => l.date.toISOString().slice(0, 10)),
  }))

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
    },
  })
}

// .strict() rejects any field not listed here.
const HabitBody = z
  .object({
    title: z.string().trim().min(1).max(120),
    icon: z.string().trim().max(50).nullable().optional(),
    frequencyType: z.enum(["DAILY", "WEEKDAYS", "TIMES_PER_WEEK"]).optional(),
    daysOfWeek: z.array(z.enum(DAYS)).max(7).optional(),
    timesPerWeek: z.number().int().min(1).max(7).nullable().optional(),
  })
  .strict()

// POST /api/habits — create a habit.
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
    `${userId}:habits:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "habits:create", () =>
    createHabit(req, userId)
  )
}

async function createHabit(req: Request, userId: string) {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = HabitBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data
  const frequencyType = body.frequencyType ?? "DAILY"

  // Cadence-specific fields must actually be set for their cadence — a
  // WEEKDAYS habit with no days, or a TIMES_PER_WEEK habit with no target,
  // would silently never be "outstanding" per features/habits/habit-tracker.ts.
  if (frequencyType === "WEEKDAYS" && (body.daysOfWeek?.length ?? 0) === 0) {
    return NextResponse.json(
      { error: "Select at least one day" },
      { status: 400 }
    )
  }
  if (frequencyType === "TIMES_PER_WEEK" && !body.timesPerWeek) {
    return NextResponse.json({ error: "Set a weekly target" }, { status: 400 })
  }

  const habit = await prisma.habit.create({
    data: {
      userId,
      title: body.title,
      icon: body.icon?.trim() || null,
      frequencyType,
      daysOfWeek: frequencyType === "WEEKDAYS" ? (body.daysOfWeek ?? []) : [],
      timesPerWeek:
        frequencyType === "TIMES_PER_WEEK" ? (body.timesPerWeek ?? null) : null,
    },
  })

  return NextResponse.json({ ...habit, logDates: [] }, { status: 201 })
}
