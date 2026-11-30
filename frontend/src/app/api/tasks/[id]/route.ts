import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// .strict() rejects any field not listed here.
const TaskBody = z
  .object({
    title: z.string().trim().min(1).max(300).optional(),
    details: z.string().trim().max(5000).nullable().optional(),
    dueAt: z
      .union([z.string().trim().datetime({ offset: true }), z.literal("")])
      .nullable()
      .optional(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
    subjectId: z.string().trim().max(100).nullable().optional(),
    completed: z.boolean().optional(),
  })
  .strict()

// PUT /api/tasks/[id] — update a task the current user owns (also used to toggle done).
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
    `${userId}:tasks:write`,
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
  const parsed = TaskBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  if (body.subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: body.subjectId, userId },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
  }

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.task.updateMany({
    where: { id: params.id, userId },
    data: {
      title: body.title?.trim() || undefined,
      details:
        body.details !== undefined ? body.details?.trim() || null : undefined,
      dueAt:
        body.dueAt !== undefined
          ? body.dueAt
            ? new Date(body.dueAt)
            : null
          : undefined,
      priority: body.priority ?? undefined,
      subjectId:
        body.subjectId !== undefined ? body.subjectId || null : undefined,
      completed: body.completed ?? undefined,
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const task = await prisma.task.findFirst({
    where: { id: params.id, userId },
  })
  return NextResponse.json(task)
}

// DELETE /api/tasks/[id]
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
    `${userId}:tasks:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.task.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
