import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import {
  getCurrentStream,
  getOrCreateCurrentUser,
  serviceConfigured,
} from "@/lib/auth/api-auth"
import { aiConfigured, generateJson } from "@/lib/ai/client"
import {
  checkAiLimit,
  checkGlobalAiBudget,
  logAiUsage,
  recordAiTokens,
  releaseAiUsage,
} from "@/lib/ai/ai-rate-limit"
import { streamPersona } from "@/lib/ai/stream-persona"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// .strict() rejects any field not listed here.
const Body = z
  .object({
    sourceText: z.string().trim().min(1).max(8000),
    questionCount: z.number().optional(),
    subjectId: z.string().trim().max(100).nullable().optional(),
  })
  .strict()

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

  // Per-minute burst guard, ahead of the (DB-backed) daily plan cap below.
  const burst = checkRateLimit(
    `${user.id}:ai:quiz`,
    RATE_LIMITS.ai.limit,
    RATE_LIMITS.ai.windowMs
  )
  if (!burst.allowed) return rateLimitResponse(burst)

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

  // Global token-budget cost guard (shared across all users).
  const budget = await checkGlobalAiBudget()
  if (!budget.allowed) {
    return NextResponse.json(
      { error: "AI is temporarily unavailable (usage cap reached)." },
      { status: 503 }
    )
  }

  // Log immediately (before the AI call) to prevent TOCTOU race conditions.
  const usage = await logAiUsage(user.id, "quiz", 0)
  if (!usage) {
    return NextResponse.json(
      { error: "Daily AI limit reached.", upgradeRequired: true },
      { status: 429 }
    )
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    await releaseAiUsage(usage.id)
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = Body.safeParse(raw)
  if (!parsed.success || parsed.data.sourceText.length < 40) {
    await releaseAiUsage(usage.id)
    return NextResponse.json(
      { error: "Add more text — at least a paragraph." },
      { status: 400 }
    )
  }
  const body = parsed.data

  const count = Math.min(15, Math.max(3, body.questionCount ?? 5))
  const source = body.sourceText

  let result
  try {
    result = await generateJson<Generated>(
      "You are an expert exam setter. You write clear multiple-choice questions with exactly 4 options and one correct answer. Respond with ONLY valid JSON, no prose." +
        streamPersona(await getCurrentStream(user.id)),
      `Create ${count} multiple-choice questions from the text. Each has 4 options and one correct answer. Return JSON exactly: {"questions":[{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"why it's correct"}]}\n\nText:\n${source}`,
      3000
    )
  } catch {
    await releaseAiUsage(usage.id)
    return NextResponse.json(
      { error: "AI generation failed. Please try again." },
      { status: 502 }
    )
  }

  // Backfill the real token count onto the reserved row for the budget cap.
  await recordAiTokens(usage.id, result.tokens)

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
    await releaseAiUsage(usage.id)
    return NextResponse.json(
      { error: "Couldn't build a quiz from that. Try different text." },
      { status: 502 }
    )
  }

  // Ownership: if linking to a subject, it must belong to the current user.
  if (body.subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: body.subjectId, userId: user.id },
      select: { id: true },
    })
    if (!owned) {
      await releaseAiUsage(usage.id)
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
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

  return NextResponse.json({ sessionId: session.id }, { status: 201 })
}
