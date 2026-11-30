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
    subjectId: z.string().trim().min(1).max(100),
    syllabus: z.string().trim().max(8000).optional(),
    count: z.number().int().min(3).max(30).optional(),
  })
  .strict()

type Generated = { questions: { question: string; topic?: string }[] }

// POST /api/pyq/generate — exam-pattern practice questions. DeepSeek writes
// questions in the style of the subject's actual past papers: recent stored
// PYQ questions go in as few-shot examples, so "predicted" questions read
// like the real thing.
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

  const burst = checkRateLimit(
    `${user.id}:ai:pyq-generate`,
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

  const budget = await checkGlobalAiBudget()
  if (!budget.allowed) {
    return NextResponse.json(
      { error: "AI is temporarily unavailable (usage cap reached)." },
      { status: 503 }
    )
  }

  const usage = await logAiUsage(user.id, "pyq-generate", 0)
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
  if (!parsed.success) {
    await releaseAiUsage(usage.id)
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  // Ownership: the subject must belong to the current user.
  const subject = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId: user.id },
    select: { id: true, name: true },
  })
  if (!subject) {
    await releaseAiUsage(usage.id)
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  // Recent real PYQ questions as few-shot style examples.
  const recent = await prisma.pyqQuestion.findMany({
    where: { paper: { userId: user.id, subjectId: body.subjectId } },
    orderBy: { createdAt: "desc" },
    take: 8,
    select: { question: true },
  })
  const examples =
    recent.length > 0
      ? recent.map((q) => `- ${q.question}`).join("\n")
      : "(no past papers yet — follow standard college exam style for this subject)"

  const count = Math.min(30, Math.max(3, body.count ?? 10))

  let result
  try {
    result = await generateJson<Generated>(
      "You write exam practice questions in the exact style of a subject's past papers. Respond with ONLY valid JSON, no prose." +
        streamPersona(await getCurrentStream(user.id)),
      `Write ${count} exam questions for "${subject.name}" in the style of its past papers.\n\nPast-paper style examples:\n${examples}\n\nSyllabus context (if provided):\n${body.syllabus ?? "(none)"}\n\nReturn JSON exactly: {"questions":[{"question":"...","topic":"optional topic"}]}`
    )
  } catch {
    await releaseAiUsage(usage.id)
    return NextResponse.json(
      { error: "AI generation failed. Please try again." },
      { status: 502 }
    )
  }
  await recordAiTokens(usage.id, result.tokens)

  const questions = (result.data.questions ?? [])
    .filter((q) => q?.question?.trim())
    .slice(0, count)
  if (questions.length === 0) {
    await releaseAiUsage(usage.id)
    return NextResponse.json(
      { error: "Couldn't build questions for that subject." },
      { status: 502 }
    )
  }

  const paper = await prisma.pyqPaper.create({
    data: {
      userId: user.id,
      subjectId: body.subjectId,
      title: "AI predicted set",
      examType: "OTHER",
      questions: {
        create: questions.map((q) => ({
          question: q.question.trim(),
          topic: q.topic?.trim() || null,
          predicted: true,
        })),
      },
    },
  })

  return NextResponse.json(
    {
      paperId: paper.id,
      questions: questions.map((q) => ({ question: q.question, topic: q.topic ?? null })),
    },
    { status: 201 }
  )
}
