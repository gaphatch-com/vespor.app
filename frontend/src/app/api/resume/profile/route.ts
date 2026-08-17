import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/resume/profile — contact details + summary (null if never saved).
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
    `${userId}:resume-profile:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const profile = await prisma.resumeProfile.findUnique({ where: { userId } })
  return NextResponse.json(profile)
}

// .strict() rejects any field not listed here.
const ProfileBody = z
  .object({
    fullName: z.string().trim().max(200).nullable().optional(),
    email: z.string().trim().max(200).nullable().optional(),
    phone: z.string().trim().max(50).nullable().optional(),
    location: z.string().trim().max(200).nullable().optional(),
    linkedin: z.string().trim().max(300).nullable().optional(),
    github: z.string().trim().max(300).nullable().optional(),
    website: z.string().trim().max(300).nullable().optional(),
    summary: z.string().trim().max(2000).nullable().optional(),
  })
  .strict()

// PUT /api/resume/profile — upsert (one row per user).
export async function PUT(req: Request) {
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
    `${userId}:resume-profile:write`,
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
  const parsed = ProfileBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  const data = {
    fullName: body.fullName === undefined ? undefined : body.fullName?.trim() || null,
    email: body.email === undefined ? undefined : body.email?.trim() || null,
    phone: body.phone === undefined ? undefined : body.phone?.trim() || null,
    location: body.location === undefined ? undefined : body.location?.trim() || null,
    linkedin: body.linkedin === undefined ? undefined : body.linkedin?.trim() || null,
    github: body.github === undefined ? undefined : body.github?.trim() || null,
    website: body.website === undefined ? undefined : body.website?.trim() || null,
    summary: body.summary === undefined ? undefined : body.summary?.trim() || null,
  }

  const profile = await prisma.resumeProfile.upsert({
    where: { userId },
    update: data,
    create: { userId, ...data },
  })
  return NextResponse.json(profile)
}
