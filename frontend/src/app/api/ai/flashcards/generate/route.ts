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
  deckTitle?: string
  cardCount?: number
  subjectId?: string | null
}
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
  const count = Math.min(20, Math.max(3, body.cardCount ?? 10))
  const source = text.slice(0, 8000)

  let result
  try {
    result = await generateJson<Cards>(
      "You are an expert study assistant that writes clear, accurate flashcards. Respond with ONLY valid JSON, no prose." +
        streamPersona(await getCurrentStream(user.id)),
      `Create ${count} flashcards from the text. Return JSON exactly: {"cards":[{"front":"question or term","back":"answer or definition"}]}\n\nText:\n${source}`
    )
  } catch {
    return NextResponse.json(
      { error: "AI generation failed. Please try again." },
      { status: 502 }
    )
  }

  const cards = (result.data.cards ?? [])
    .filter((c) => c?.front && c?.back)
    .slice(0, count)
  if (cards.length === 0) {
    return NextResponse.json(
      { error: "Couldn't build cards from that. Try different text." },
      { status: 502 }
    )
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

  await logAiUsage(user.id, "flashcards", result.tokens)
  return NextResponse.json({ deckId: deck.id }, { status: 201 })
}
