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
    deckTitle: z.string().trim().max(200).optional(),
    cardCount: z.number().optional(),
    subjectId: z.string().trim().max(100).nullable().optional(),
  })
  .strict()

type Cards = { cards: { front: string; back: string }[] }

// POST /api/ai/flashcards/generate — Claude turns text into a flashcard deck.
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
    `${user.id}:ai:flashcards`,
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
  const usage = await logAiUsage(user.id, "flashcards", 0)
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

  const count = Math.min(20, Math.max(3, body.cardCount ?? 10))
  const source = body.sourceText

  let result
  try {
    result = await generateJson<Cards>(
      "You are an expert study assistant that writes clear, accurate flashcards. Respond with ONLY valid JSON, no prose." +
        streamPersona(await getCurrentStream(user.id)),
      `Create ${count} flashcards from the text. Return JSON exactly: {"cards":[{"front":"question or term","back":"answer or definition"}]}\n\nText:\n${source}`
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

  const cards = (result.data.cards ?? [])
    .filter((c) => c?.front && c?.back)
    .slice(0, count)
  if (cards.length === 0) {
    await releaseAiUsage(usage.id)
    return NextResponse.json(
      { error: "Couldn't build cards from that. Try different text." },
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

  const deck = await prisma.flashcardDeck.create({
    data: {
      userId: user.id,
      subjectId: body.subjectId || null,
      title: body.deckTitle?.trim() || "Flashcards",
      cardCount: cards.length,
      flashcards: {
        create: cards.map((c) => ({ front: c.front, back: c.back })),
      },
    },
  })

  return NextResponse.json({ deckId: deck.id }, { status: 201 })
}
