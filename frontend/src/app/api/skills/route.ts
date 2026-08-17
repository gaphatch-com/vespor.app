import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

const LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"] as const

// GET /api/skills — the current user's skills log.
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
    `${userId}:skills:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const skills = await prisma.skill.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
  })
  return NextResponse.json(skills)
}

// .strict() rejects any field not listed here.
const SkillBody = z
  .object({
    name: z.string().trim().min(1).max(80),
    level: z.enum(LEVELS).optional(),
  })
  .strict()

// POST /api/skills — add a skill. Name is unique per user (case-sensitive —
// good enough for a v2 scaffold; a citext/lower() dedupe is a fair follow-up).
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
    `${userId}:skills:write`,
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
  const parsed = SkillBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  try {
    const skill = await prisma.skill.create({
      data: {
        userId,
        name: body.name,
        level: body.level ?? "INTERMEDIATE",
      },
    })
    return NextResponse.json(skill, { status: 201 })
  } catch {
    // Unique constraint on [userId, name].
    return NextResponse.json(
      { error: "You already have this skill logged." },
      { status: 409 }
    )
  }
}
