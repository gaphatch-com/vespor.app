import { NextResponse } from "next/server"
import { z } from "zod"
import {
  getCurrentStream,
  getOrCreateCurrentUser,
  serviceConfigured,
} from "@/lib/auth/api-auth"
import { aiConfigured, generateJson } from "@/lib/ai/client"
import {
  checkChatLimit,
  checkGlobalAiBudget,
  logAiUsage,
  recordAiTokens,
} from "@/lib/ai/ai-rate-limit"
import { streamPersona } from "@/lib/ai/stream-persona"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

const ActionBody = z
  .object({
    message: z.string().trim().min(1).max(2000),
    context: z.string().trim().max(4000).optional(),
  })
  .strict()

// The shape we ask the model to emit. Validated below before it's trusted —
// this endpoint never writes to the DB, but a malformed/hallucinated shape
// must not leak through to the client as if it were safe to act on. Note:
// task/note args carry `subjectName` (never `subjectId`) — the model can't
// know real ids, so the client resolves the name against the user's own
// subjects (or leaves it unlinked) before calling the real CRUD routes.
const RawAction = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create_subject"),
    args: z
      .object({
        name: z.string().trim().min(1).max(200),
        code: z.string().trim().max(50).optional(),
        color: z.string().trim().max(30).optional(),
        creditHours: z.number().min(0).max(30).optional(),
      })
      .strict(),
    summary: z.string().trim().min(1).max(300),
  }),
  z.object({
    type: z.literal("create_task"),
    args: z
      .object({
        title: z.string().trim().min(1).max(300),
        dueAt: z.string().trim().max(50).optional(),
        priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
        subjectName: z.string().trim().max(200).optional(),
      })
      .strict(),
    summary: z.string().trim().min(1).max(300),
  }),
  z.object({
    type: z.literal("create_note"),
    args: z
      .object({
        title: z.string().trim().min(1).max(300),
        content: z.string().trim().max(2000).optional(),
        subjectName: z.string().trim().max(200).optional(),
      })
      .strict(),
    summary: z.string().trim().min(1).max(300),
  }),
])

const RawResponse = z
  .object({
    action: RawAction.nullable(),
  })
  .strict()

export type ProposedAction = z.infer<typeof RawAction>

// Built per-request (not a module-level constant) so "today" stays correct
// across a long-lived warm serverless instance rather than freezing at the
// date of the last cold start.
function buildSystemPrompt(): string {
  return (
    "You are the intent-detection layer for Vespor, a study app for Indian college students. " +
    "Given the student's latest chat message (and optional context from the conversation), decide whether " +
    "they are explicitly asking to CREATE one of: a subject, a task, or a note. Most messages are NOT creation " +
    "requests (questions, explanations, small talk) — for those, respond with no action. Only propose an action " +
    "when the request is clear and unambiguous; never guess at a creation intent from a vague message.\n\n" +
    "Respond with ONLY a single JSON object, no markdown fences, no prose before or after. The JSON must match " +
    "exactly one of these shapes:\n" +
    '{"action":null}\n' +
    '{"action":{"type":"create_subject","args":{"name":string,"code"?:string,"color"?:string,"creditHours"?:number},"summary":string}}\n' +
    '{"action":{"type":"create_task","args":{"title":string,"dueAt"?:string,"priority"?:"LOW"|"MEDIUM"|"HIGH","subjectName"?:string},"summary":string}}\n' +
    '{"action":{"type":"create_note","args":{"title":string,"content"?:string,"subjectName"?:string},"summary":string}}\n\n' +
    "Rules: never invent a subject id — if the student names a subject/course, put its name in `subjectName` " +
    "(exactly as spoken) and omit it if none was mentioned. For `dueAt`, only include it if the student gave a " +
    "clear date/time, and output it as an ISO 8601 date (YYYY-MM-DD) or datetime — resolve relative dates " +
    `("tomorrow", "next Friday") against today's date, ${new Date().toISOString().slice(0, 10)}; omit dueAt ` +
    "if unclear. `summary` is a short human-readable one-liner describing what will be created, e.g. " +
    '"Create task \'Finish lab report\' due tomorrow". Keep all string fields concise.'
  )
}

// POST /api/ai/chat/action — non-streaming intent detection for the chat's
// "Ask Vespor" create actions (subject/task/note). This endpoint only
// PROPOSES an action; it never writes to the DB. Every write still goes
// through the existing userId-scoped CRUD routes after the user confirms
// client-side (see ActionConfirm).
//
// Design note: uses JSON-mode (a strict system prompt + the existing
// generateJson<T> helper, which already tolerates markdown-fenced or
// prose-wrapped responses via extractJson) rather than native OpenAI-style
// tool-calling. The DeepSeek/Groq model behind lib/ai.ts has already
// shown provider-specific quirks in this codebase (see the "disable V4
// thinking mode" fix in streamChat/generateJson) — a plain JSON contract
// reuses the same parsing path already proven reliable for flashcards/quiz
// generation, instead of betting on tool_calls support/format on this model.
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
    `${user.id}:ai:chat-action`,
    RATE_LIMITS.ai.limit,
    RATE_LIMITS.ai.windowMs
  )
  if (!burst.allowed) return rateLimitResponse(burst)

  // Shares the chat feature's daily cap (this is a chat-adjacent capability,
  // not a separate AI tool) — logged under feature "chat" below so it counts
  // against the same bucket checkChatLimit reads.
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

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = ActionBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    )
  }
  const body = parsed.data

  // Log immediately (before the AI call) to prevent TOCTOU race conditions.
  const usage = await logAiUsage(user.id, "chat", 0)
  if (!usage) {
    return NextResponse.json(
      { error: "Daily AI limit reached.", upgradeRequired: true },
      { status: 429 }
    )
  }

  const userPrompt = body.context
    ? `Recent conversation context:\n${body.context}\n\nLatest message:\n${body.message}`
    : body.message

  let result: { data: unknown; tokens: number }
  try {
    result = await generateJson<unknown>(
      buildSystemPrompt() + streamPersona(await getCurrentStream(user.id)),
      userPrompt,
      600
    )
  } catch (err) {
    console.error("[ai] chat action fetch failed:", (err as Error).message)
    return NextResponse.json({ error: "AI request failed." }, { status: 502 })
  }

  await recordAiTokens(usage.id, result.tokens)

  const validated = RawResponse.safeParse(result.data)
  if (!validated.success) {
    // Fail closed to a no-op rather than surfacing a malformed/hallucinated
    // shape as if it were safe to act on.
    console.error(
      "[ai] chat action: model returned unexpected shape:",
      JSON.stringify(result.data).slice(0, 300)
    )
    return NextResponse.json({ action: null })
  }

  return NextResponse.json({ action: validated.data.action })
}
