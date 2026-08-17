import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"
import { generateSchedule, type SchedulableTask } from "@/features/schedule/schedule-optimizer"
import type { DayOfWeek } from "@prisma/client"

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// JS getUTCDay() is 0 = Sunday; the Prisma enum starts at Monday (see lib/sessions.ts).
const DAY_BY_INDEX: DayOfWeek[] = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

// .strict() rejects any field not listed here.
const GenerateBody = z
  .object({
    date: z.string().regex(DATE_RE),
    // Defaults true: a "Generate" click is expected to replace the day's
    // prior suggestions. Manually added blocks are never touched either way.
    clearExisting: z.boolean().optional(),
  })
  .strict()

// POST /api/schedule/generate — run the heuristic optimizer for one day and
// persist its suggestions as GENERATED blocks.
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

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = GenerateBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const { date: dateStr, clearExisting = true } = parsed.data
  const date = new Date(`${dateStr}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime())) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 })
  }
  const day = DAY_BY_INDEX[date.getUTCDay()]

  if (clearExisting) {
    await prisma.scheduleBlock.deleteMany({
      where: { userId, date, source: "GENERATED" },
    })
  }

  const [slots, existingBlocks, tasks, subjects] = await Promise.all([
    prisma.classSlot.findMany({
      where: { userId, day },
      select: { startTime: true, endTime: true, effectiveFrom: true, effectiveTo: true },
    }),
    prisma.scheduleBlock.findMany({
      where: { userId, date },
      select: { startTime: true, endTime: true },
    }),
    prisma.task.findMany({
      where: { userId, completed: false },
      select: { id: true, title: true, subjectId: true, dueAt: true, priority: true },
    }),
    prisma.subject.findMany({
      where: { userId },
      select: { id: true, name: true, masteryScore: true },
    }),
  ])

  const todaysSlots = slots
    .filter((s) => !s.effectiveFrom || s.effectiveFrom <= date)
    .filter((s) => !s.effectiveTo || s.effectiveTo >= date)
    .map((s) => ({ startTime: s.startTime, endTime: s.endTime }))

  const schedulableTasks: SchedulableTask[] = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    subjectId: t.subjectId,
    dueAt: t.dueAt ? t.dueAt.toISOString() : null,
    priority: t.priority,
  }))

  const masteryBySubject = new Map(subjects.map((s) => [s.id, s.masteryScore]))
  const nameBySubject = new Map(subjects.map((s) => [s.id, s.name]))

  const proposed = generateSchedule(
    todaysSlots,
    existingBlocks,
    schedulableTasks,
    masteryBySubject,
    nameBySubject,
    {},
    date
  )

  if (proposed.length === 0) {
    return NextResponse.json([])
  }

  await prisma.scheduleBlock.createMany({
    data: proposed.map((b) => ({
      userId,
      date,
      label: b.label,
      startTime: b.startTime,
      endTime: b.endTime,
      subjectId: b.subjectId,
      taskId: b.taskId,
      source: "GENERATED" as const,
    })),
  })

  const created = await prisma.scheduleBlock.findMany({
    where: { userId, date, source: "GENERATED" },
    orderBy: { startTime: "asc" },
    include: { subject: { select: { name: true, color: true } } },
  })
  return NextResponse.json(created)
}
