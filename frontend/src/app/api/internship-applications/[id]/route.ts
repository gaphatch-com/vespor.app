import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

const STAGES = [
  "WISHLIST",
  "APPLIED",
  "OA",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
] as const

function isSafeUrl(value: string) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === "http:" || parsed.protocol === "https:"
  } catch {
    return false
  }
}

// .strict() rejects any field not listed here.
const ApplicationBody = z
  .object({
    company: z.string().trim().min(1).max(200).optional(),
    role: z.string().trim().min(1).max(200).optional(),
    stage: z.enum(STAGES).optional(),
    appliedDate: z.string().trim().nullable().optional(),
    deadline: z.string().trim().nullable().optional(),
    location: z.string().trim().max(200).nullable().optional(),
    jobUrl: z
      .string()
      .trim()
      .max(2000)
      .refine(isSafeUrl, "URL must start with http:// or https://")
      .nullable()
      .optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
    order: z.number().int().min(0).optional(),
  })
  .strict()

function parseNullableDate(value: string | null | undefined) {
  if (value === undefined) return undefined
  if (value === null || value === "") return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? "invalid" : parsed
}

// PATCH /api/internship-applications/[id] — edit or move (change stage) an application.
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
    `${userId}:internship-applications:write`,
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
  const parsed = ApplicationBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const body = parsed.data

  const appliedDate = parseNullableDate(body.appliedDate)
  const deadline = parseNullableDate(body.deadline)
  if (appliedDate === "invalid" || deadline === "invalid") {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 })
  }

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.internshipApplication.updateMany({
    where: { id: params.id, userId },
    data: {
      company: body.company?.trim() || undefined,
      role: body.role?.trim() || undefined,
      stage: body.stage ?? undefined,
      appliedDate,
      deadline,
      location: body.location === undefined ? undefined : body.location?.trim() || null,
      jobUrl: body.jobUrl === undefined ? undefined : body.jobUrl?.trim() || null,
      notes: body.notes === undefined ? undefined : body.notes?.trim() || null,
      order: body.order ?? undefined,
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const row = await prisma.internshipApplication.findUnique({
    where: { id: params.id },
  })
  return NextResponse.json(row)
}

// DELETE /api/internship-applications/[id]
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
    `${userId}:internship-applications:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.internshipApplication.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
