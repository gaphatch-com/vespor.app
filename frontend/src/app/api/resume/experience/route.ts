import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/resume/experience — the current user's experience entries, in display order.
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
    `${userId}:resume-experience:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const rows = await prisma.resumeExperience.findMany({
    where: { userId },
    orderBy: { order: "asc" },
  })
  return NextResponse.json(rows)
}

// .strict() rejects any field not listed here.
const ExperienceBody = z
  .object({
    company: z.string().trim().min(1).max(200),
    title: z.string().trim().min(1).max(200),
    location: z.string().trim().max(200).optional(),
    startDate: z.string().trim().optional(),
    endDate: z.string().trim().optional(),
    current: z.boolean().optional(),
    bullets: z.array(z.string().trim().max(500)).max(20).optional(),
  })
  .strict()

// POST /api/resume/experience — add a work experience entry.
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

  let startDate: Date | undefined
  let endDate: Date | undefined
  if (body.startDate) {
    startDate = new Date(body.startDate)
    if (Number.isNaN(startDate.getTime())) {
      return NextResponse.json({ error: "Invalid start date" }, { status: 400 })
    }
  }
  if (body.endDate) {
    endDate = new Date(body.endDate)
    if (Number.isNaN(endDate.getTime())) {
      return NextResponse.json({ error: "Invalid end date" }, { status: 400 })
    }
  }

  const last = await prisma.resumeExperience.findFirst({
    where: { userId },
    orderBy: { order: "desc" },
    select: { order: true },
  })

  const row = await prisma.resumeExperience.create({
    data: {
      userId,
      company: body.company,
      title: body.title,
      location: body.location?.trim() || null,
      startDate: startDate ?? null,
      endDate: endDate ?? null,
      current: body.current ?? false,
      bullets: (body.bullets ?? []).filter((b) => b.length > 0),
      order: (last?.order ?? -1) + 1,
    },
  })
  return NextResponse.json(row, { status: 201 })
}
