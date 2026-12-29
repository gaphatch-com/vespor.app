import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { isExamType } from "@/features/marks/import-marks"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// .strict() rejects any field not listed here. Everything is optional: the
// common case is the inline mark input sending only `marksObtained`.
const PatchBody = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    category: z.enum(["INTERNAL", "EXTERNAL"]).optional(),
    maxMarks: z.number().positive().max(100000).optional(),
    marksObtained: z.number().min(0).max(100000).nullable().optional(),
    syllabus: z.string().trim().max(5000).nullable().optional(),
    when: z.string().trim().max(30).nullable().optional(), // ISO date or time
  })
  .strict()

// PATCH /api/assessments/[id] — edit one assessment the current user owns.
export async function PATCH(req: Request, { params: routeParams }: Params) {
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
    `${userId}:assessments:write`,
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
  const parsed = PatchBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  // Scoped read: this both enforces ownership and gives us the stored values,
  // which the ceiling check needs whenever the patch omits one of them.
  const existing = await prisma.assessment.findFirst({
    where: { id: params.id, userId },
    select: { id: true, type: true, maxMarks: true, marksObtained: true },
  })
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  // Check the RESULTING pair, not just the incoming field. Comparing only
  // `body.marksObtained` let a patch that lowers `maxMarks` alone slip through
  // — the request carries no marks, so the guard never fired, and 45/50 became
  // 45/20 with every percentage derived from it above 100.
  const nextMax = body.maxMarks ?? Number(existing.maxMarks)
  const nextObtained =
    body.marksObtained !== undefined
      ? body.marksObtained
      : existing.marksObtained === null
        ? null
        : Number(existing.marksObtained)

  if (nextObtained != null && nextObtained > nextMax) {
    return NextResponse.json(
      {
        error:
          body.maxMarks !== undefined && body.marksObtained === undefined
            ? `This is marked ${nextObtained}, so the maximum can't drop below that.`
            : `Cannot exceed ${nextMax}.`,
      },
      { status: 400 }
    )
  }

  // One date field per kind, as on create: exams are scheduled, work is due.
  const when = body.when ? new Date(body.when) : null
  if (when && Number.isNaN(when.getTime())) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 })
  }
  const dated =
    body.when === undefined
      ? {}
      : isExamType(existing.type)
        ? { scheduledAt: when }
        : { dueAt: when }

  const updated = await prisma.assessment.update({
    where: { id: existing.id },
    data: {
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.category !== undefined ? { category: body.category } : {}),
      ...(body.maxMarks !== undefined ? { maxMarks: body.maxMarks } : {}),
      ...(body.marksObtained !== undefined
        ? { marksObtained: body.marksObtained }
        : {}),
      ...(body.syllabus !== undefined ? { syllabus: body.syllabus } : {}),
      ...dated,
    },
  })

  return NextResponse.json({
    ...updated,
    maxMarks: Number(updated.maxMarks),
    marksObtained:
      updated.marksObtained === null ? null : Number(updated.marksObtained),
  })
}

// DELETE /api/assessments/[id] — remove one the current user owns.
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
    `${userId}:assessments:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.assessment.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
