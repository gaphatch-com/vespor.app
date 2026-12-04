import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import type { StudentStream, UserMode } from "@prisma/client"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

const MODE_MAP: Record<string, UserMode> = {
  student: "STUDENT",
  teacher: "TEACHER",
  institution: "INSTITUTION_ADMIN",
}

const STREAM_MAP: Record<string, StudentStream> = {
  ENGINEERING: "ENGINEERING",
  MEDICAL: "MEDICAL",
  COMMERCE: "COMMERCE",
  OTHER: "OTHER",
}

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const
const LABEL_TYPES = [
  "semester",
  "trimester",
  "quarter",
  "term",
  "year",
] as const
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/ // HH:MM, 00:00-23:59

const MAX_SUBJECTS = 30
const MAX_SLOTS = 80

const TermInput = z
  .object({
    name: z.string().trim().min(1).max(100),
    number: z.number().int().min(1).max(20),
    labelType: z.enum(LABEL_TYPES).default("semester"),
    startDate: z.string().trim().max(30),
    endDate: z.string().trim().max(30),
  })
  .strict()

const SubjectInput = z
  .object({
    name: z.string().trim().min(1).max(200),
    code: z.string().trim().max(50).nullable().optional(),
    creditHours: z.number().int().min(0).max(30).nullable().optional(),
  })
  .strict()

// Slots name their subject by position in `subjects`, because the ids do not
// exist until this request creates them.
const SlotInput = z
  .object({
    subjectIndex: z
      .number()
      .int()
      .min(0)
      .max(MAX_SUBJECTS - 1),
    day: z.enum(DAYS),
    startTime: z.string().trim().regex(TIME_RE, "Expected HH:MM"),
    endTime: z.string().trim().regex(TIME_RE, "Expected HH:MM"),
    room: z.string().trim().max(100).nullable().optional(),
  })
  .strict()

// .strict() rejects any field not listed here.
const Body = z
  .object({
    mode: z.string().trim().max(30).optional(),
    stream: z.string().trim().max(30).nullable().optional(),
    universityId: z.string().trim().max(100).nullable().optional(),
    universityName: z.string().trim().max(200).nullable().optional(),
    branch: z.string().trim().max(200).nullable().optional(),
    year: z.number().min(1).max(10).nullable().optional(),
    batch: z.string().trim().max(50).nullable().optional(),
    // Everything below is what makes the app usable on arrival: a grading
    // system, an attendance rule, a term, subjects and a timetable. Without
    // them onboarding only captures demographics and drops the student into
    // an empty app.
    gradeScaleId: z.string().trim().max(100).nullable().optional(),
    minAttendancePct: z.number().min(0).max(100).nullable().optional(),
    term: TermInput.optional(),
    subjects: z.array(SubjectInput).max(MAX_SUBJECTS).optional(),
    slots: z.array(SlotInput).max(MAX_SLOTS).optional(),
  })
  .strict()

// Persists onboarding answers to the user + student_profiles, and creates the
// starting term, subjects and timetable so the student lands on a working app
// rather than an empty one.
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

  const limit = checkRateLimit(
    `${user.id}:onboarding:write`,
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
  const parsed = Body.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  const mode = MODE_MAP[(body.mode ?? "student").toLowerCase()] ?? "STUDENT"

  const stream = body.stream ? STREAM_MAP[body.stream] : undefined
  if (body.stream && !stream) {
    return NextResponse.json({ error: "Invalid stream" }, { status: 400 })
  }

  // A scale the caller does not own is not theirs to attach — system scales
  // are shared, everything else belongs to exactly one user.
  if (body.gradeScaleId) {
    const scale = await prisma.gradeScale.findFirst({
      where: {
        id: body.gradeScaleId,
        OR: [{ isSystem: true }, { userId: user.id }],
      },
      select: { id: true },
    })
    if (!scale) {
      return NextResponse.json(
        { error: "Invalid grade scale" },
        { status: 400 }
      )
    }
  }

  const subjects = body.subjects ?? []
  const slots = body.slots ?? []

  for (const slot of slots) {
    if (slot.subjectIndex >= subjects.length) {
      return NextResponse.json(
        { error: "A class references a subject that wasn't sent" },
        { status: 400 }
      )
    }
    if (slot.endTime <= slot.startTime) {
      return NextResponse.json(
        { error: "endTime must be after startTime" },
        { status: 400 }
      )
    }
  }

  // Colleges are not a fixed registry any more: the student types their own,
  // and the row is created on first use. Matching is case-insensitive so
  // "IIT Bombay" and "iit bombay" stay one college rather than two.
  let universityId: string | null = null
  const typedName = body.universityName?.trim()
  if (body.universityId) {
    const existing = await prisma.university.findUnique({
      where: { id: body.universityId },
      select: { id: true },
    })
    universityId = existing?.id ?? null
  }
  if (!universityId && typedName) {
    const match = await prisma.university.findFirst({
      where: { name: { equals: typedName, mode: "insensitive" } },
      select: { id: true },
    })
    universityId = match
      ? match.id
      : (
          await prisma.university.create({
            data: { name: typedName },
            select: { id: true },
          })
        ).id
  }

  let termDates: { startDate: Date; endDate: Date } | null = null
  if (body.term) {
    const startDate = new Date(body.term.startDate)
    const endDate = new Date(body.term.endDate)
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return NextResponse.json({ error: "Invalid dates" }, { status: 400 })
    }
    if (endDate <= startDate) {
      return NextResponse.json(
        { error: "The end date must come after the start date" },
        { status: 400 }
      )
    }
    termDates = { startDate, endDate }
  }

  await prisma.user.update({ where: { id: user.id }, data: { mode } })

  await prisma.studentProfile.upsert({
    where: { userId: user.id },
    // A blank answer is not a request to erase: onboarding can run again for a
    // student who already has a profile, so only what was filled in is written.
    update: {
      ...(universityId ? { universityId } : {}),
      ...(body.branch ? { branch: body.branch } : {}),
      ...(body.year ? { year: body.year } : {}),
      ...(body.batch ? { batch: body.batch } : {}),
      // Only overwrite stream when the client sent one — older clients omit it.
      ...(stream ? { stream } : {}),
      // undefined leaves the stored value alone; explicit null means the
      // student says no attendance rule applies to them.
      ...(body.gradeScaleId === undefined
        ? {}
        : { gradeScaleId: body.gradeScaleId }),
      ...(body.minAttendancePct === undefined
        ? {}
        : { minAttendancePct: body.minAttendancePct }),
    },
    create: {
      userId: user.id,
      universityId,
      branch: body.branch ?? null,
      year: body.year ?? null,
      batch: body.batch ?? null,
      stream: stream ?? null,
      gradeScaleId: body.gradeScaleId ?? null,
      ...(body.minAttendancePct === undefined
        ? {}
        : { minAttendancePct: body.minAttendancePct }),
    },
  })

  // Re-running onboarding must not duplicate a term, subjects or a timetable.
  // A user who already has subjects has been set up; only their profile
  // answers above get refreshed.
  const alreadySetUp = await prisma.subject.count({
    where: { userId: user.id },
  })

  if (alreadySetUp === 0 && subjects.length > 0) {
    await prisma.$transaction(async (tx) => {
      let semester: { id: string } | null = null
      if (body.term && termDates) {
        // An earlier run may have left this term behind with no subjects.
        const existing = await tx.semester.findFirst({
          where: {
            userId: user.id,
            number: body.term.number,
            isArchived: false,
          },
          select: { id: true },
        })
        const data = {
          name: body.term.name,
          number: body.term.number,
          labelType: body.term.labelType,
          startDate: termDates.startDate,
          endDate: termDates.endDate,
        }
        semester = existing
          ? await tx.semester.update({ where: { id: existing.id }, data })
          : await tx.semester.create({ data: { userId: user.id, ...data } })
      }

      const createdIds: string[] = []
      for (const subject of subjects) {
        const row = await tx.subject.create({
          data: {
            userId: user.id,
            name: subject.name,
            code: subject.code?.trim() || null,
            creditHours: subject.creditHours ?? null,
            semesterId: semester?.id ?? null,
          },
          select: { id: true },
        })
        createdIds.push(row.id)
      }

      for (const slot of slots) {
        await tx.classSlot.create({
          data: {
            userId: user.id,
            subjectId: createdIds[slot.subjectIndex],
            day: slot.day,
            startTime: slot.startTime,
            endTime: slot.endTime,
            room: slot.room?.trim() || null,
            // A class only runs inside its term. Without this window the
            // lazy session generator back-filled two weeks of classes from
            // before the term began, and a brand-new student opened the app
            // to a catch-up list of classes that never happened.
            effectiveFrom: termDates?.startDate ?? null,
            effectiveTo: termDates?.endDate ?? null,
          },
        })
      }
    })
  }

  return NextResponse.json({ ok: true })
}
