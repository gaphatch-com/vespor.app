import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/rate-limit"

type Params = { params: { id: string } }

// .strict() rejects any field not listed here. Everything is optional: the
// common case is the inline mark input sending only `marksObtained`.
const PatchBody = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    category: z.enum(["INTERNAL", "EXTERNAL"]).optional(),
    maxMarks: z.number().positive().max(100000).optional(),
    marksObtained: z.number().min(0).max(100000).nullable().optional(),
    syllabus: z.string().trim().max(5000).nullable().optional(),
  })
  .strict()

// PATCH /api/assessments/[id] — edit one assessment the current user owns.
export async function PATCH(req: Request, { params }: Params) {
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

  // Scoped read: this both enforces ownership and gives us the existing
  // maxMarks, which the ceiling check needs when the patch omits it.
  const existing = await prisma.assessment.findFirst({
    where: { id: params.id, userId },
    select: { id: true, maxMarks: true },
  })
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const max = body.maxMarks ?? Number(existing.maxMarks)
  if (body.marksObtained != null && body.marksObtained > max) {
    return NextResponse.json(
      { error: `Cannot exceed ${max}.` },
      { status: 400 }
    )
  }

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
export async function DELETE(_req: Request, { params }: Params) {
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
