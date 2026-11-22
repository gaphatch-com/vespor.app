import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const

// .strict() rejects any field not listed here.
const HabitBody = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    icon: z.string().trim().max(50).nullable().optional(),
    frequencyType: z.enum(["DAILY", "WEEKDAYS", "TIMES_PER_WEEK"]).optional(),
    daysOfWeek: z.array(z.enum(DAYS)).max(7).optional(),
    timesPerWeek: z.number().int().min(1).max(7).nullable().optional(),
    archived: z.boolean().optional(),
  })
  .strict()

// PUT /api/habits/[id] — update a habit the current user owns.
export async function PUT(req: Request, { params: routeParams }: Params) {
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
    `${userId}:habits:write`,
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
  const parsed = HabitBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  if (
    body.frequencyType === "WEEKDAYS" &&
    body.daysOfWeek !== undefined &&
    body.daysOfWeek.length === 0
  ) {
    return NextResponse.json(
      { error: "Select at least one day" },
      { status: 400 }
    )
  }
  if (
    body.frequencyType === "TIMES_PER_WEEK" &&
    body.timesPerWeek !== undefined &&
    !body.timesPerWeek
  ) {
    return NextResponse.json(
      { error: "Set a weekly target" },
      { status: 400 }
    )
  }

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.habit.updateMany({
    where: { id: params.id, userId },
    data: {
      title: body.title?.trim() || undefined,
      icon: body.icon !== undefined ? body.icon?.trim() || null : undefined,
      frequencyType: body.frequencyType ?? undefined,
      daysOfWeek: body.daysOfWeek !== undefined ? body.daysOfWeek : undefined,
      timesPerWeek:
        body.timesPerWeek !== undefined ? body.timesPerWeek : undefined,
      archived: body.archived ?? undefined,
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const habit = await prisma.habit.findUnique({
    where: { id: params.id },
    include: { logs: { select: { date: true } } },
  })
  if (!habit) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const { logs, ...rest } = habit
  return NextResponse.json({
    ...rest,
    logDates: logs.map((l) => l.date.toISOString().slice(0, 10)),
  })
}

// DELETE /api/habits/[id] — cascades to its HabitLog rows (onDelete: Cascade).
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
    `${userId}:habits:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.habit.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
