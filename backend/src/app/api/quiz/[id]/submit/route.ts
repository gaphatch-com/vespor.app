import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// .strict() rejects any field not listed here.
const Body = z
  .object({
    answers: z
      .array(
        z
          .object({
            questionId: z.string().trim().min(1).max(100),
            selectedIndex: z.number(),
          })
          .strict()
      )
      .max(50)
      .optional(),
  })
  .strict()

// POST /api/quiz/[id]/submit — grade the quiz and store answers.
export async function POST(req: Request, { params: routeParams }: Params) {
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
    `${userId}:quiz:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const session = await prisma.quizSession.findFirst({
    where: { id: params.id, userId },
    include: { questions: true },
  })
  if (!session) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = Body.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  const answers = new Map(
    (body.answers ?? []).map((a) => [a.questionId, a.selectedIndex])
  )

  let score = 0
  await Promise.all(
    session.questions.map((q) => {
      const selected = answers.get(q.id)
      if (selected === q.correctIndex) score++
      return prisma.quizQuestion.update({
        where: { id: q.id },
        data: { selectedIndex: selected ?? null },
      })
    })
  )

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.quizSession.updateMany({
    where: { id: session.id, userId },
    data: { score, completedAt: new Date() },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  return NextResponse.json({ score, total: session.total })
}
