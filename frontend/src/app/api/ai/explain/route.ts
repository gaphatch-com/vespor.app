import { NextResponse } from "next/server"
import {
  getCurrentStream,
  getOrCreateCurrentUser,
  serviceConfigured,
} from "@/lib/api-auth"
import { aiConfigured, generateJson } from "@/lib/anthropic"
import { checkAiLimit, logAiUsage } from "@/lib/ai-rate-limit"
import { streamPersona } from "@/lib/stream-persona"

type Body = { topic?: string; level?: string }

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

  const topic = body.topic?.trim()
  if (!topic || topic.length < 3) {
    return NextResponse.json(
      { error: "Tell me what to explain." },
      { status: 400 }
    )
  }
  const level = body.level === "advanced" ? "advanced" : "beginner"
  const source = topic.slice(0, 8000)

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
    return NextResponse.json(
      { error: "AI generation failed. Please try again." },
      { status: 502 }
    )
  }

  const data = result.data
  if (!data?.summary || !Array.isArray(data.sections)) {
    return NextResponse.json(
      { error: "Couldn't explain that. Try rephrasing." },
      { status: 502 }
    )
  }

  await logAiUsage(user.id, "explain", result.tokens)
  return NextResponse.json({ explanation: data })
}
