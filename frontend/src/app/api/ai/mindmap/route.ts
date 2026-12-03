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
} from "@/lib/ai/ai-rate-limit"
import { streamPersona } from "@/lib/ai/stream-persona"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// .strict() rejects any field not listed here.
const Body = z
  .object({
    topic: z.string().trim().min(1).max(8000),
  })
  .strict()

export type MindMap = {
  central: string
  branches: { label: string; children: string[] }[]
}

// POST /api/ai/mindmap — builds a mind map from a topic or notes. Ephemeral (not stored).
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
    `${user.id}:ai:mindmap`,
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
  const usage = await logAiUsage(user.id, "mindmap", 0)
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
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = Body.safeParse(raw)
  if (!parsed.success || parsed.data.topic.length < 3) {
    return NextResponse.json({ error: "Tell me what to map." }, { status: 400 })
  }
  const source = parsed.data.topic

  let result
  try {
    result = await generateJson<MindMap>(
      "You organize topics into clear mind maps for studying. Respond with ONLY valid JSON, no prose." +
        streamPersona(await getCurrentStream(user.id)),
      `Build a mind map from the following. Return JSON exactly:
{"central":"the core topic","branches":[{"label":"main branch","children":["sub-point","sub-point"]}]}
Use 4-6 branches, each with 2-5 concise children.

Topic or notes:
${source}`,
      2048
    )
  } catch {
    return NextResponse.json(
      { error: "AI generation failed. Please try again." },
      { status: 502 }
    )
  }

  // Backfill the real token count onto the reserved row for the budget cap.
  await recordAiTokens(usage.id, result.tokens)

  const data = result.data
  const branches = (data?.branches ?? []).filter(
    (b) => b?.label && Array.isArray(b.children)
  )
  if (!data?.central || branches.length === 0) {
    return NextResponse.json(
      { error: "Couldn't map that. Try different text." },
      { status: 502 }
    )
  }

  return NextResponse.json({ mindmap: { central: data.central, branches } })
}
