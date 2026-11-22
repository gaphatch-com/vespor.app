import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// GET /api/pyq/papers/[id] — one paper with its extracted questions (owner only).
export async function GET(_req: Request, { params: routeParams }: Params) {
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
    `${userId}:pyq:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const paper = await prisma.pyqPaper.findFirst({
    where: { id: params.id, userId },
    include: {
      questions: {
        orderBy: [{ frequency: "desc" }, { createdAt: "asc" }],
      },
    },
  })
  if (!paper) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  return NextResponse.json(
    {
      id: paper.id,
      title: paper.title,
      year: paper.year,
      examType: paper.examType,
      createdAt: paper.createdAt,
      questions: paper.questions.map((q) => ({
        id: q.id,
        question: q.question,
        topic: q.topic,
        frequency: q.frequency,
        predicted: q.predicted,
      })),
    },
    { headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" } }
  )
}

// DELETE /api/pyq/papers/[id] — remove a paper (questions cascade).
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
    `${userId}:pyq:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const paper = await prisma.pyqPaper.findFirst({
    where: { id: params.id, userId },
    select: { id: true },
  })
  if (!paper) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  await prisma.pyqPaper.delete({ where: { id: paper.id } })
  return NextResponse.json({ ok: true })
}
