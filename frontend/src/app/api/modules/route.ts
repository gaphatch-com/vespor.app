import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/modules?subjectId=xxx — course outline (modules + lessons) for a subject.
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
    `${userId}:modules:read`,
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

  const modules = await prisma.module.findMany({
    where: { userId, subjectId },
    orderBy: { order: "asc" },
    include: {
      lessons: {
        orderBy: { order: "asc" },
        select: { id: true, title: true, completed: true, order: true },
      },
    },
  })

  const result = modules.map((mod) => {
    const total = mod.lessons.length
    const done = mod.lessons.filter((lesson) => lesson.completed).length
    return { ...mod, progress: { done, total } }
  })

  return NextResponse.json(result)
}

// .strict() rejects any field not listed here.
const ModuleBody = z
  .object({
    subjectId: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1).max(300),
  })
  .strict()

// POST /api/modules — create a module (course-outline section) for a subject.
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
    `${userId}:modules:write`,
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
  const parsed = ModuleBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  const owned = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const last = await prisma.module.findFirst({
    where: { userId, subjectId: body.subjectId },
    orderBy: { order: "desc" },
    select: { order: true },
  })

  const created = await prisma.module.create({
    data: {
      userId,
      subjectId: body.subjectId,
      title: body.title,
      order: (last?.order ?? -1) + 1,
    },
    include: { lessons: true },
  })
  return NextResponse.json(
    { ...created, progress: { done: 0, total: 0 } },
    { status: 201 }
  )
}
