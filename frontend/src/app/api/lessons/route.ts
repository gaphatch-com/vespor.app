import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// .strict() rejects any field not listed here.
const LessonBody = z
  .object({
    moduleId: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1).max(300),
  })
  .strict()

// POST /api/lessons — add a lesson to a module the current user owns.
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
    `${userId}:lessons:write`,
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
  const parsed = LessonBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  // Lesson has no direct userId — verify ownership via its module.
  const owned = await prisma.module.findFirst({
    where: { id: body.moduleId, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 })
  }

  const last = await prisma.lesson.findFirst({
    where: { moduleId: body.moduleId },
    orderBy: { order: "desc" },
    select: { order: true },
  })

  const lesson = await prisma.lesson.create({
    data: {
      moduleId: body.moduleId,
      title: body.title,
      order: (last?.order ?? -1) + 1,
    },
  })
  return NextResponse.json(lesson, { status: 201 })
}
