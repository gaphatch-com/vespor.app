import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { isPro } from "@/lib/auth/plan-gate"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { aiConfigured, generateJson } from "@/lib/ai/client"
import {
  checkAiLimit,
  checkGlobalAiBudget,
  logAiUsage,
  recordAiTokens,
  releaseAiUsage,
} from "@/lib/ai/ai-rate-limit"
import {
  PlanBody,
  buildPlanPrompt,
  sanitizePlan,
  validatePlanRequest,
  addDaysStr,
  type Interval,
} from "@/lib/ai/study-plan"
import { slotAppliesOn } from "@/lib/schedule/today-slots"
import { dayOfWeekFor } from "@/lib/time/day-of-week"
import { localDate } from "@/lib/notifications/digest"
import { parseHm } from "@/lib/notifications/reminders"
import { loadSubjectSummaries } from "@/lib/attendance/subject-summaries"

// POST /api/ai/study-plan — Student Pro. Builds a revision plan around the
// student's classes and exam dates and stores it as ScheduleBlock rows with
// source AI_PLAN. Regenerating replaces only AI_PLAN blocks in the plan's date
// range; the student's own (MANUAL) blocks and the free optimizer's
// (GENERATED) blocks are never touched.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Pro gate first, so a Free user never spends an AI usage row or a model call.
  if (!isPro(user.plan)) {
    return NextResponse.json(
      { error: "pro_required", message: "Study plans are part of Student Pro." },
      { status: 403 }
    )
  }
  if (!aiConfigured()) {
    return NextResponse.json(
      { error: "AI isn't set up yet (missing key)." },
      { status: 503 }
    )
  }

  const burst = checkRateLimit(
    `${user.id}:ai:study-plan`,
    RATE_LIMITS.ai.limit,
    RATE_LIMITS.ai.windowMs
  )
  if (!burst.allowed) return rateLimitResponse(burst)

  const daily = await checkAiLimit(user.id, user.plan)
  if (!daily.allowed) {
    return NextResponse.json(
      { error: "You've reached today's AI limit." },
      { status: 429 }
    )
  }
  const budget = await checkGlobalAiBudget()
  if (!budget.allowed) {
    return NextResponse.json(
      { error: "AI is temporarily unavailable (usage cap reached)." },
      { status: 503 }
    )
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = PlanBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: { timezone: true },
  })
  const today = localDate(new Date(), profile?.timezone ?? "Asia/Kolkata")
  const range = validatePlanRequest(body, today)
  if (!range.ok) {
    return NextResponse.json({ error: range.error }, { status: 400 })
  }
  const { startDate, endDate } = range
  const startAt = new Date(`${startDate}T00:00:00.000Z`)
  const endAt = new Date(`${endDate}T00:00:00.000Z`)

  // Every selected subject must belong to this user.
  const subjectIds = Array.from(new Set(body.subjectIds))
  const subjects = await prisma.subject.findMany({
    where: { userId: user.id, id: { in: subjectIds } },
    select: { id: true, name: true, masteryScore: true },
  })
  if (subjects.length !== subjectIds.length) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const [slots, existingBlocks, openTasks, summaries] = await Promise.all([
    prisma.classSlot.findMany({
      where: { userId: user.id },
      select: {
        day: true,
        startTime: true,
        endTime: true,
        effectiveFrom: true,
        effectiveTo: true,
      },
    }),
    prisma.scheduleBlock.findMany({
      where: {
        userId: user.id,
        date: { gte: startAt, lte: endAt },
        // AI_PLAN blocks are about to be replaced, so they do not count as busy.
        source: { not: "AI_PLAN" },
      },
      select: { date: true, startTime: true, endTime: true },
    }),
    prisma.task.findMany({
      where: {
        userId: user.id,
        completed: false,
        dueAt: {
          not: null,
          lte: new Date(`${addDaysStr(endDate, 1)}T00:00:00.000Z`),
        },
      },
      orderBy: { dueAt: "asc" },
      take: 20,
      select: { title: true, dueAt: true, subject: { select: { name: true } } },
    }),
    loadSubjectSummaries(user.id, subjectIds),
  ])

  // Busy intervals per date: the weekly timetable expanded over the range, plus
  // the student's own blocks.
  const busyByDate = new Map<string, Interval[]>()
  const busyLines: string[] = []
  const addBusy = (date: string, start: string, end: string) => {
    const list = busyByDate.get(date) ?? []
    list.push({ start: parseHm(start), end: parseHm(end) })
    busyByDate.set(date, list)
    busyLines.push(`${date} ${start}-${end}`)
  }
  for (let d = startDate; d <= endDate; d = addDaysStr(d, 1)) {
    const day = dayOfWeekFor(d)
    for (const s of slots) {
      if (s.day === day && slotAppliesOn(s, d)) addBusy(d, s.startTime, s.endTime)
    }
  }
  for (const b of existingBlocks) {
    addBusy(b.date.toISOString().slice(0, 10), b.startTime, b.endTime)
  }

  const examBySubject = new Map(body.examDates.map((e) => [e.subjectId, e.date]))
  const attendanceBySubject = new Map(
    summaries.map((s) => [s.subjectId, s.sentence])
  )
  const prompt = buildPlanPrompt({
    startDate,
    endDate,
    hoursPerDay: body.hoursPerDay,
    subjects: subjects.map((s) => ({
      id: s.id,
      name: s.name,
      examDate: examBySubject.get(s.id) ?? "no exam date",
      mastery: s.masteryScore,
      attendance: attendanceBySubject.get(s.id) ?? "unknown",
    })),
    tasks: openTasks.map((t) => ({
      title: t.title,
      subject: t.subject?.name ?? null,
      dueAt: (t.dueAt as Date).toISOString().slice(0, 10),
    })),
    busy: busyLines.slice(0, 300),
  })

  // Reserve the usage row before the (slow) model call so the daily count
  // cannot be raced, then backfill real tokens afterwards.
  const usage = await logAiUsage(user.id, "study-plan", 0)
  if (!usage) {
    return NextResponse.json(
      { error: "Daily AI limit reached.", upgradeRequired: true },
      { status: 429 }
    )
  }

  let result
  try {
    result = await generateJson<unknown>(prompt.system, prompt.user, 4096)
  } catch {
    await releaseAiUsage(usage.id)
    return NextResponse.json(
      { error: "AI generation failed. Please try again." },
      { status: 502 }
    )
  }
  await recordAiTokens(usage.id, result.tokens)

  const { blocks, dropped } = sanitizePlan(result.data, {
    startDate,
    endDate,
    subjectIds: new Set(subjectIds),
    busyByDate,
    maxMinutesPerDay: body.hoursPerDay * 60,
  })
  if (blocks.length === 0) {
    await releaseAiUsage(usage.id)
    return NextResponse.json(
      { error: "Couldn't build a plan. Try again." },
      { status: 502 }
    )
  }

  await prisma.$transaction([
    prisma.scheduleBlock.deleteMany({
      where: {
        userId: user.id,
        source: "AI_PLAN",
        date: { gte: startAt, lte: endAt },
      },
    }),
    prisma.scheduleBlock.createMany({
      data: blocks.map((b) => ({
        userId: user.id,
        date: new Date(`${b.date}T00:00:00.000Z`),
        label: b.label,
        startTime: b.startTime,
        endTime: b.endTime,
        subjectId: b.subjectId,
        source: "AI_PLAN" as const,
      })),
    }),
  ])

  const created = await prisma.scheduleBlock.findMany({
    where: {
      userId: user.id,
      source: "AI_PLAN",
      date: { gte: startAt, lte: endAt },
    },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
    include: { subject: { select: { name: true, color: true } } },
  })
  return NextResponse.json({ blocks: created, dropped })
}
