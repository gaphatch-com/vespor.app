import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { withIdempotency } from "@/lib/idempotency"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// GET /api/tasks — the current user's tasks (open first, then by due date).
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
    `${userId}:tasks:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const tasks = await prisma.task.findMany({
    where: { userId },
    orderBy: [{ completed: "asc" }, { dueAt: "asc" }, { createdAt: "desc" }],
  })
  return NextResponse.json(tasks, {
    headers: {
      "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
    },
  })
}

// .strict() rejects any field not listed here.
const TaskBody = z
  .object({
    title: z.string().trim().min(1).max(300),
    details: z.string().trim().max(5000).nullable().optional(),
    dueAt: z
      .union([z.string().trim().datetime({ offset: true }), z.literal("")])
      .nullable()
      .optional(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
    subjectId: z.string().trim().max(100).nullable().optional(),
  })
  .strict()

// POST /api/tasks — create a task.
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
    `${userId}:tasks:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "tasks:create", () =>
    createTask(req, userId)
  )
}

async function createTask(req: Request, userId: string) {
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

  // Ownership: if linking to a subject, it must belong to the current user.
  if (body.subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: body.subjectId, userId },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
  }

  const task = await prisma.task.create({
    data: {
      userId,
      title: body.title,
      details: body.details?.trim() || null,
      dueAt: body.dueAt ? new Date(body.dueAt) : null,
      priority: body.priority ?? "MEDIUM",
      subjectId: body.subjectId || null,
    },
  })
  return NextResponse.json(task, { status: 201 })
}
