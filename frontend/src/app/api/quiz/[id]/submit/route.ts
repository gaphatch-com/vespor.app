import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"

type Params = { params: { id: string } }
type Body = { answers?: { questionId: string; selectedIndex: number }[] }

// POST /api/quiz/[id]/submit — grade the quiz and store answers.
export async function POST(req: Request, { params }: Params) {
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

  const session = await prisma.quizSession.findFirst({
    where: { id: params.id, userId },
    include: { questions: true },
  })
  if (!session) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  let body: Body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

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

  await prisma.quizSession.update({
    where: { id: session.id },
    data: { score, completedAt: new Date() },
  })

  return NextResponse.json({ score, total: session.total })
}
