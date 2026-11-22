import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// .strict() rejects any field not listed here.
const ExperienceBody = z
  .object({
    company: z.string().trim().min(1).max(200).optional(),
    title: z.string().trim().min(1).max(200).optional(),
    location: z.string().trim().max(200).nullable().optional(),
    startDate: z.string().trim().nullable().optional(),
    endDate: z.string().trim().nullable().optional(),
    current: z.boolean().optional(),
    bullets: z.array(z.string().trim().max(500)).max(20).optional(),
    order: z.number().int().min(0).optional(),
  })
  .strict()

function parseNullableDate(value: string | null | undefined) {
  if (value === undefined) return undefined
  if (value === null || value === "") return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? "invalid" : parsed
}

// PATCH /api/resume/experience/[id]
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
    `${userId}:resume-experience:write`,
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
  const parsed = ExperienceBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  const startDate = parseNullableDate(body.startDate)
  const endDate = parseNullableDate(body.endDate)
  if (startDate === "invalid" || endDate === "invalid") {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 })
  }

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.resumeExperience.updateMany({
    where: { id: params.id, userId },
    data: {
      company: body.company?.trim() || undefined,
      title: body.title?.trim() || undefined,
      location: body.location === undefined ? undefined : body.location?.trim() || null,
      startDate,
      endDate,
      current: body.current ?? undefined,
      bullets: body.bullets
        ? body.bullets.filter((b) => b.length > 0)
        : undefined,
      order: body.order ?? undefined,
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const row = await prisma.resumeExperience.findUnique({ where: { id: params.id } })
  return NextResponse.json(row)
}

// DELETE /api/resume/experience/[id]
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
    `${userId}:resume-experience:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.resumeExperience.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
