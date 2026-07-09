import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/rate-limit"

type Params = { params: { id: string } }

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
export async function GET(_req: Request, { params }: Params) {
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
export async function PUT(req: Request, { params }: Params) {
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

  // Ownership check — a user can never edit another user's subject.
  const owned = await prisma.subject.findFirst({
    where: { id: params.id, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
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

  const subject = await prisma.subject.update({
    where: { id: params.id },
    data: {
      name: body.name?.trim() || undefined,
      code: body.code?.trim() ?? undefined,
      color: body.color ?? undefined,
      creditHours: body.creditHours ?? undefined,
    },
  })
  return NextResponse.json(subject)
}

// DELETE /api/subjects/[id] — delete a subject the current user owns.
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
    `${userId}:subjects:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const owned = await prisma.subject.findFirst({
    where: { id: params.id, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  await prisma.subject.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
