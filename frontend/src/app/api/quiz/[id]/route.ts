import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// GET /api/quiz/[id] — the quiz. Correct answers are only revealed once completed.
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
    `${userId}:quiz:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const session = await prisma.quizSession.findFirst({
    where: { id: params.id, userId },
    include: { questions: { orderBy: { createdAt: "asc" } } },
  })
  if (!session) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const completed = Boolean(session.completedAt)
  return NextResponse.json({
    id: session.id,
    total: session.total,
    score: session.score,
    completed,
    questions: session.questions.map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options,
      // reveal answers only after submission
      correctIndex: completed ? q.correctIndex : undefined,
      selectedIndex: completed ? q.selectedIndex : undefined,
      explanation: completed ? q.explanation : undefined,
    })),
  })
}
