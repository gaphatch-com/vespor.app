import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/resume/projects — the current user's project entries, in display order.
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
    `${userId}:resume-projects:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const rows = await prisma.resumeProject.findMany({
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
const ProjectBody = z
  .object({
    name: z.string().trim().min(1).max(200),
    description: z.string().trim().max(1000).optional(),
    techStack: z.array(z.string().trim().max(50)).max(20).optional(),
    link: z
      .string()
      .trim()
      .max(2000)
      .refine(isSafeUrl, "URL must start with http:// or https://")
      .optional(),
  })
  .strict()

// POST /api/resume/projects — add a project entry.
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
    `${userId}:resume-projects:write`,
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
  const parsed = ProjectBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const body = parsed.data

  const last = await prisma.resumeProject.findFirst({
    where: { userId },
    orderBy: { order: "desc" },
    select: { order: true },
  })

  const row = await prisma.resumeProject.create({
    data: {
      userId,
      name: body.name,
      description: body.description?.trim() || null,
      techStack: (body.techStack ?? []).filter((t) => t.length > 0),
      link: body.link?.trim() || null,
      order: (last?.order ?? -1) + 1,
    },
  })
  return NextResponse.json(row, { status: 201 })
}
