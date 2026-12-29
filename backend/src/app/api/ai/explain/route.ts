import { NextResponse } from "next/server"
import { z } from "zod"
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
    topic: z.string().trim().min(1).max(8000),
    level: z.string().max(20).optional(),
  })
  .strict()

export type Explanation = {
  title: string
  summary: string
  sections: { heading: string; body: string }[]
  analogy: string
  keyTerms: { term: string; definition: string }[]
}

// POST /api/ai/explain — explains a concept in plain language. Ephemeral (not stored).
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
    `${user.id}:ai:explain`,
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
  const usage = await logAiUsage(user.id, "explain", 0)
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
  if (!parsed.success || parsed.data.topic.length < 3) {
    await releaseAiUsage(usage.id)
    return NextResponse.json(
      { error: "Tell me what to explain." },
      { status: 400 }
    )
  }
  const body = parsed.data

  const level = body.level === "advanced" ? "advanced" : "beginner"
  const source = body.topic

  let result
  try {
    result = await generateJson<Explanation>(
      "You are a patient tutor who explains concepts to Indian college students in clear, simple language. Respond with ONLY valid JSON, no prose." +
        streamPersona(await getCurrentStream(user.id)),
      `Explain the following at a ${level} level. Return JSON exactly:
{"title":"short title","summary":"1-2 sentence TL;DR","sections":[{"heading":"...","body":"2-4 sentences"}],"analogy":"one relatable everyday analogy","keyTerms":[{"term":"...","definition":"one line"}]}
Use 3-5 sections and 3-6 key terms.

Topic or notes:
${source}`,
      2048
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

  const data = result.data
  if (!data?.summary || !Array.isArray(data.sections)) {
    await releaseAiUsage(usage.id)
    return NextResponse.json(
      { error: "Couldn't explain that. Try rephrasing." },
      { status: 502 }
    )
  }

  return NextResponse.json({ explanation: data })
}
