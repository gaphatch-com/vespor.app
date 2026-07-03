import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import {
  getCurrentStream,
  getOrCreateCurrentUser,
  serviceConfigured,
} from "@/lib/api-auth"
import { aiConfigured, generateJson } from "@/lib/anthropic"
import { checkAiLimit, logAiUsage } from "@/lib/ai-rate-limit"
import { streamPersona } from "@/lib/stream-persona"

type Body = {
  sourceText?: string
  questionCount?: number
  subjectId?: string | null
}
type Generated = {
  questions: {
    question: string
    options: string[]
    correctIndex: number
    explanation?: string
  }[]
}

// POST /api/ai/quiz/generate — Claude turns text into an MCQ quiz.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  if (!aiConfigured()) {
    return NextResponse.json(
      { error: "AI isn't set up yet (missing key)." },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = await checkAiLimit(user.id, user.plan)
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "You've used your 3 free AI generations today.",
        upgradeRequired: true,
      },
      { status: 429 }
    )
  }

  let body: Body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const text = body.sourceText?.trim()
  if (!text || text.length < 40) {
    return NextResponse.json(
      { error: "Add more text — at least a paragraph." },
      { status: 400 }
    )
  }
  const count = Math.min(15, Math.max(3, body.questionCount ?? 5))
  const source = text.slice(0, 8000)

  let result
  try {
    result = await generateJson<Generated>(
      "You are an expert exam setter. You write clear multiple-choice questions with exactly 4 options and one correct answer. Respond with ONLY valid JSON, no prose." +
        streamPersona(await getCurrentStream(user.id)),
      `Create ${count} multiple-choice questions from the text. Each has 4 options and one correct answer. Return JSON exactly: {"questions":[{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"why it's correct"}]}\n\nText:\n${source}`,
      3000
    )
  } catch {
    return NextResponse.json(
      { error: "AI generation failed. Please try again." },
      { status: 502 }
    )
  }

  const questions = (result.data.questions ?? [])
    .filter(
      (q) =>
        q?.question &&
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        typeof q.correctIndex === "number" &&
        q.correctIndex >= 0 &&
        q.correctIndex < q.options.length
    )
    .slice(0, count)

  if (questions.length === 0) {
    return NextResponse.json(
      { error: "Couldn't build a quiz from that. Try different text." },
      { status: 502 }
    )
  }

  const session = await prisma.quizSession.create({
    data: {
      userId: user.id,
      subjectId: body.subjectId || null,
      total: questions.length,
      questions: {
        create: questions.map((q) => ({
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation ?? null,
        })),
      },
    },
  })

  await logAiUsage(user.id, "quiz", result.tokens)
  return NextResponse.json({ sessionId: session.id }, { status: 201 })
}
