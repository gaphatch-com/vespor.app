import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import {
  getCurrentUserId,
  getOrCreateCurrentUser,
  serviceConfigured,
} from "@/lib/auth/api-auth"
import { canCreateSubject, limitsFor } from "@/lib/auth/plan-gate"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// GET /api/subjects — list the current user's subjects (newest first).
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
    `${userId}:subjects:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const subjects = await prisma.subject.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(subjects, {
    headers: {
      "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
    },
  })
}

// .strict() rejects any field not listed here.
const SubjectBody = z
  .object({
    name: z.string().trim().min(1).max(200),
    code: z.string().trim().max(50).nullable().optional(),
    color: z.string().trim().max(30).nullable().optional(),
    creditHours: z.number().min(0).max(30).nullable().optional(),
  })
  .strict()

// POST /api/subjects — create a subject for the current user.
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
  const userId = user.id

  const limit = checkRateLimit(
    `${userId}:subjects:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Free tier is capped at 5 subjects; Pro is unlimited (plan-gate).
  const subjectCount = await prisma.subject.count({ where: { userId } })
  if (!canCreateSubject(user.plan, subjectCount)) {
    return NextResponse.json(
      {
        error: `Free plan is limited to ${limitsFor(user.plan).maxSubjects} subjects. Upgrade to Pro for unlimited.`,
        code: "PLAN_LIMIT",
      },
      { status: 403 }
    )
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = SubjectBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  const subject = await prisma.subject.create({
    data: {
      userId,
      name: body.name,
      code: body.code?.trim() || null,
      color: body.color || null,
      creditHours: body.creditHours ?? null,
    },
  })
  return NextResponse.json(subject, { status: 201 })
}
