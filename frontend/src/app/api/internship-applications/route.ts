import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

const STAGES = [
  "WISHLIST",
  "APPLIED",
  "OA",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
] as const

// GET /api/internship-applications — the current user's application board.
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
    `${userId}:internship-applications:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const rows = await prisma.internshipApplication.findMany({
    where: { userId },
    orderBy: { order: "asc" },
  })
  return NextResponse.json(rows)
}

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
    company: z.string().trim().min(1).max(200),
    role: z.string().trim().min(1).max(200),
    stage: z.enum(STAGES).optional(),
    appliedDate: z.string().trim().optional(),
    deadline: z.string().trim().optional(),
    location: z.string().trim().max(200).optional(),
    jobUrl: z
      .string()
      .trim()
      .max(2000)
      .refine(isSafeUrl, "URL must start with http:// or https://")
      .optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .strict()

// POST /api/internship-applications — add an application to the board.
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

  let appliedDate: Date | undefined
  let deadline: Date | undefined
  if (body.appliedDate) {
    appliedDate = new Date(body.appliedDate)
    if (Number.isNaN(appliedDate.getTime())) {
      return NextResponse.json({ error: "Invalid applied date" }, { status: 400 })
    }
  }
  if (body.deadline) {
    deadline = new Date(body.deadline)
    if (Number.isNaN(deadline.getTime())) {
      return NextResponse.json({ error: "Invalid deadline" }, { status: 400 })
    }
  }

  const stage = body.stage ?? "WISHLIST"
  const last = await prisma.internshipApplication.findFirst({
    where: { userId, stage },
    orderBy: { order: "desc" },
    select: { order: true },
  })

  const row = await prisma.internshipApplication.create({
    data: {
      userId,
      company: body.company,
      role: body.role,
      stage,
      appliedDate: appliedDate ?? null,
      deadline: deadline ?? null,
      location: body.location?.trim() || null,
      jobUrl: body.jobUrl?.trim() || null,
      notes: body.notes?.trim() || null,
      order: (last?.order ?? -1) + 1,
    },
  })
  return NextResponse.json(row, { status: 201 })
}
