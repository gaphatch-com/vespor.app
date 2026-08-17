import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/resource-links?subjectId=xxx — curated links for a subject.
export async function GET(req: Request) {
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
    `${userId}:resource-links:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const subjectId = new URL(req.url).searchParams.get("subjectId")
  if (!subjectId || subjectId.length > 100) {
    return NextResponse.json({ error: "subjectId required" }, { status: 400 })
  }

  const owned = await prisma.subject.findFirst({
    where: { id: subjectId, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const links = await prisma.resourceLink.findMany({
    where: { userId, subjectId },
    orderBy: { order: "asc" },
  })
  return NextResponse.json(links)
}

// Accepts http(s) only — no javascript:, data:, etc.
function isSafeUrl(value: string) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === "http:" || parsed.protocol === "https:"
  } catch {
    return false
  }
}

// .strict() rejects any field not listed here.
const ResourceLinkBody = z
  .object({
    subjectId: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1).max(200),
    url: z
      .string()
      .trim()
      .min(1)
      .max(2000)
      .refine(isSafeUrl, "URL must start with http:// or https://"),
  })
  .strict()

// POST /api/resource-links — add a link to a subject.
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
    `${userId}:resource-links:write`,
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
  const parsed = ResourceLinkBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const body = parsed.data

  const owned = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const last = await prisma.resourceLink.findFirst({
    where: { userId, subjectId: body.subjectId },
    orderBy: { order: "desc" },
    select: { order: true },
  })

  const link = await prisma.resourceLink.create({
    data: {
      userId,
      subjectId: body.subjectId,
      title: body.title,
      url: body.url,
      order: (last?.order ?? -1) + 1,
    },
  })
  return NextResponse.json(link, { status: 201 })
}
