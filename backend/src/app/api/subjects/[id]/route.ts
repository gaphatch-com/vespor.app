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
const SubjectBody = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    code: z.string().trim().max(50).nullable().optional(),
    color: z.string().trim().max(30).nullable().optional(),
    creditHours: z.number().min(0).max(30).nullable().optional(),
  })
  .strict()

// GET /api/subjects/[id] — fetch a single subject the current user owns.
export async function GET(_req: Request, { params: routeParams }: Params) {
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
    `${userId}:subjects:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const subject = await prisma.subject.findFirst({
    where: { id: params.id, userId },
  })
  if (!subject) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json(subject)
}

// PUT /api/subjects/[id] — update a subject the current user owns.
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
    `${userId}:subjects:write`,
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
  const parsed = SubjectBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.subject.updateMany({
    where: { id: params.id, userId },
    data: {
      name: body.name?.trim() || undefined,
      // null clears the value; undefined (not sent) leaves it alone.
      code: body.code === undefined ? undefined : body.code?.trim() || null,
      color: body.color === undefined ? undefined : body.color || null,
      creditHours: body.creditHours,
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const subject = await prisma.subject.findUnique({
    where: { id: params.id },
  })
  return NextResponse.json(subject)
}

// DELETE /api/subjects/[id] — delete a subject the current user owns.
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
    `${userId}:subjects:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.subject.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
