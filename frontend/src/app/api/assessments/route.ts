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
import { isExamType } from "@/features/marks/import-marks"

const TYPES = [
  "ASSIGNMENT",
  "QUIZ",
  "TEST",
  "MIDTERM",
  "FINAL_EXAM",
  "LAB",
  "PROJECT",
  "PRESENTATION",
] as const

/** Prisma Decimal does not serialise to a usable JSON number on its own. */
function serialize<T extends { maxMarks: unknown; marksObtained: unknown }>(
  a: T
) {
  return {
    ...a,
    maxMarks: Number(a.maxMarks),
    marksObtained: a.marksObtained === null ? null : Number(a.marksObtained),
  }
}

// GET /api/assessments[?subjectId=xxx] — the current user's assessments.
export async function GET(req: Request) {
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
    `${userId}:assessments:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const subjectId = new URL(req.url).searchParams.get("subjectId")
  if (subjectId && subjectId.length > 100) {
    return NextResponse.json({ error: "Invalid subjectId" }, { status: 400 })
  }

  const assessments = await prisma.assessment.findMany({
    where: { userId, ...(subjectId ? { subjectId } : {}) },
    orderBy: [{ scheduledAt: "asc" }, { dueAt: "asc" }, { createdAt: "asc" }],
  })

  return NextResponse.json(assessments.map(serialize), {
    headers: {
      "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
    },
  })
}

// .strict() rejects any field not listed here.
const AssessmentBody = z
  .object({
    subjectId: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1).max(200),
    type: z.enum(TYPES),
    category: z.enum(["INTERNAL", "EXTERNAL"]).default("INTERNAL"),
    maxMarks: z.number().positive().max(100000),
    marksObtained: z.number().min(0).max(100000).nullable().optional(),
    when: z.string().trim().max(30).nullable().optional(), // yyyy-mm-dd
    syllabus: z.string().trim().max(5000).nullable().optional(),
  })
  .strict()
  // A score above the maximum is always a typo, and letting it through
  // silently corrupts every percentage derived from it.
  .refine((v) => v.marksObtained == null || v.marksObtained <= v.maxMarks, {
    message: "Marks scored cannot exceed the maximum",
  })

// POST /api/assessments — add one graded item to a subject.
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
    `${userId}:assessments:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "assessments:create", () =>
    createAssessment(req, userId)
  )
}

async function createAssessment(req: Request, userId: string) {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = AssessmentBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const body = parsed.data

  // Ownership: the subject must belong to the current user.
  const subject = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId },
    select: { id: true },
  })
  if (!subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  // Exams are scheduled, coursework is due — one date field, never both.
  const when = body.when ? new Date(body.when) : null
  const dated =
    when === null || Number.isNaN(when.getTime())
      ? {}
      : isExamType(body.type)
        ? { scheduledAt: when }
        : { dueAt: when }

  const assessment = await prisma.assessment.create({
    data: {
      userId,
      subjectId: body.subjectId,
      title: body.title,
      type: body.type,
      category: body.category,
      maxMarks: body.maxMarks,
      marksObtained: body.marksObtained ?? null,
      syllabus: body.syllabus ?? null,
      ...dated,
    },
  })

  return NextResponse.json(serialize(assessment), { status: 201 })
}
