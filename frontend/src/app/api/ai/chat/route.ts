import { NextResponse } from "next/server"
import { z } from "zod"
import {
  getCurrentStream,
  getOrCreateCurrentUser,
  serviceConfigured,
} from "@/lib/auth/api-auth"
import { aiConfigured, streamChat, type ChatMessage } from "@/lib/ai/client"
import {
  checkChatLimit,
  checkGlobalAiBudget,
  logAiUsage,
  recordAiTokens,
} from "@/lib/ai/ai-rate-limit"
import { streamPersona } from "@/lib/ai/stream-persona"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

const ChatBody = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(["user", "assistant", "system"]),
          content: z.string().max(4000),
        })
      )
      .max(20)
      .optional(),
  })
  .strict()

const SYSTEM: ChatMessage = {
  role: "system",
  content:
    "You are Vespor, a warm, encouraging study copilot for Indian college students. " +
    "Explain concepts clearly and simply with everyday examples. Keep answers concise and well-structured " +
    "(short paragraphs, bullet points, small numbered steps). Help with understanding topics, summarizing notes, " +
    "practice questions, exam prep, and study planning. If asked something outside studies, gently steer back. " +
    "Never invent facts; if unsure, say so.",
}

// POST /api/ai/chat — streaming study-copilot chat (Groq, OpenAI-compatible SSE).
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
    `${user.id}:ai:chat`,
    RATE_LIMITS.ai.limit,
    RATE_LIMITS.ai.windowMs
  )
  if (!burst.allowed) return rateLimitResponse(burst)

  const limit = await checkChatLimit(user.id, user.plan)
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `You've hit today's ${limit.limit} free chat messages. Upgrade to Pro for unlimited.`,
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
  const usage = await logAiUsage(user.id, "chat", 0)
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
  const parsed = ChatBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    )
  }
  const body = parsed.data

  // Sanitize + cap history to keep prompts bounded.
  const history = (body.messages ?? [])
    .filter(
      (m) =>
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }))

  if (history.length === 0 || history[history.length - 1].role !== "user") {
    return NextResponse.json({ error: "Nothing to answer." }, { status: 400 })
  }

  const system: ChatMessage = {
    role: "system",
    content: SYSTEM.content + streamPersona(await getCurrentStream(user.id)),
  }

  let upstream: Response
  try {
    upstream = await streamChat([system, ...history])
  } catch (err) {
    console.error("[ai] chat fetch failed:", (err as Error).message)
    return NextResponse.json({ error: "AI request failed." }, { status: 502 })
  }
  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "")
    console.error(
      `[ai] chat upstream ${upstream.status}:`,
      detail.slice(0, 500)
    )
    return NextResponse.json({ error: "AI request failed." }, { status: 502 })
  }

  // Transform Groq SSE (data: {choices:[{delta:{content}}]}) into plain text.
  const reader = upstream.body.getReader()
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  let buffer = ""
  // The final SSE chunk (stream_options.include_usage) carries total_tokens;
  // captured here and backfilled once the stream ends, for the budget cap.
  let capturedTokens = 0

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read()
      if (done) {
        void recordAiTokens(usage.id, capturedTokens)
        controller.close()
        return
      }
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split("\n")
      buffer = lines.pop() ?? ""
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed.startsWith("data:")) continue
        const data = trimmed.slice(5).trim()
        if (data === "[DONE]") {
          void recordAiTokens(usage.id, capturedTokens)
          controller.close()
          return
        }
        try {
          const json = JSON.parse(data) as {
            choices?: { delta?: { content?: string } }[]
            usage?: { total_tokens?: number }
          }
          if (json.usage?.total_tokens) capturedTokens = json.usage.total_tokens
          const token = json.choices?.[0]?.delta?.content
          if (token) controller.enqueue(encoder.encode(token))
        } catch {
          // ignore keep-alive / partial lines
        }
      }
    },
    cancel() {
      reader.cancel()
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  })
}
