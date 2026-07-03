import { NextResponse } from "next/server"
import {
  getCurrentStream,
  getOrCreateCurrentUser,
  serviceConfigured,
} from "@/lib/api-auth"
import { aiConfigured, generateJson } from "@/lib/anthropic"
import { checkAiLimit, logAiUsage } from "@/lib/ai-rate-limit"
import { streamPersona } from "@/lib/stream-persona"

type Body = { topic?: string }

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
    return NextResponse.json({ error: "Tell me what to map." }, { status: 400 })
  }
  const source = topic.slice(0, 8000)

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

  await logAiUsage(user.id, "mindmap", result.tokens)
  return NextResponse.json({ mindmap: { central: data.central, branches } })
}
