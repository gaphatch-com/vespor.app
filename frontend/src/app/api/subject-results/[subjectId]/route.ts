import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ subjectId: string }> }

// The published final grade for a subject — the ONLY input to GPA.
//
// It is not derived from the subject's assessments, and that is deliberate:
// moderation, curves and grace marks mean a published grade routinely differs
// from the arithmetic of internals, and a GPA computed from assessments would
// confidently disagree with the student's actual transcript.

// .strict() rejects any field not listed here. A null gradeLetter clears the
// result entirely — "not graded" is a state, not a grade of zero.
const PutBody = z
  .object({
    gradeLetter: z.string().trim().max(20).nullable(),
    gradeValue: z.number().min(0).max(100).nullable(),
    scaleId: z.string().trim().max(100).nullable().optional(),
    semesterId: z.string().trim().max(100).nullable().optional(),
    countsTowardGpa: z.boolean().optional(),
    isFinal: z.boolean().optional(),
  })
  .strict()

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
    `${userId}:subject-results:write`,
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
  const parsed = PutBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  // Ownership: the subject must belong to the current user.
  const subject = await prisma.subject.findFirst({
    where: { id: params.subjectId, userId },
    select: { id: true, creditHours: true, semesterId: true },
  })
  if (!subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  // Clearing the grade removes the row rather than storing a null grade, so
  // "ungraded" and "graded zero" stay distinguishable in the GPA.
  if (body.gradeLetter === null && body.gradeValue === null) {
    await prisma.subjectResult.deleteMany({
      where: { subjectId: subject.id, userId },
    })
    return NextResponse.json({ ok: true, result: null })
  }

  // If a scale is named it must be one this user may actually use.
  if (body.scaleId) {
    const scale = await prisma.gradeScale.findFirst({
      where: { id: body.scaleId, OR: [{ isSystem: true }, { userId }] },
      select: { id: true },
    })
    if (!scale) {
      return NextResponse.json({ error: "Scale not found" }, { status: 404 })
    }
  }
  if (body.semesterId) {
    const semester = await prisma.semester.findFirst({
      where: { id: body.semesterId, userId },
      select: { id: true },
    })
    if (!semester) {
      return NextResponse.json({ error: "Semester not found" }, { status: 404 })
    }
  }

  const semesterId = body.semesterId ?? subject.semesterId ?? null

  // creditsSnapshot is written on CREATE only. Freezing it at grade entry is
  // the whole point: correcting a subject's credit count next term must not
  // silently rewrite a GPA that has already been published.
  const result = await prisma.subjectResult.upsert({
    where: { subjectId: subject.id },
    create: {
      userId,
      subjectId: subject.id,
      semesterId,
      scaleId: body.scaleId ?? null,
      gradeLetter: body.gradeLetter,
      gradeValue: body.gradeValue,
      creditsSnapshot: subject.creditHours ?? 0,
      countsTowardGpa: body.countsTowardGpa ?? true,
      isFinal: body.isFinal ?? false,
    },
    update: {
      semesterId,
      ...(body.scaleId !== undefined ? { scaleId: body.scaleId } : {}),
      gradeLetter: body.gradeLetter,
      gradeValue: body.gradeValue,
      ...(body.countsTowardGpa !== undefined
        ? { countsTowardGpa: body.countsTowardGpa }
        : {}),
      ...(body.isFinal !== undefined ? { isFinal: body.isFinal } : {}),
    },
  })

  return NextResponse.json({
    ...result,
    gradeValue: result.gradeValue === null ? null : Number(result.gradeValue),
    percentage: result.percentage === null ? null : Number(result.percentage),
    creditsSnapshot: Number(result.creditsSnapshot),
  })
}
