import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { withIdempotency } from "@/lib/idempotency"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// GET /api/flashcards — the user's decks.
export async function GET() {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${userId}:flashcards:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const decks = await prisma.flashcardDeck.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, cardCount: true, createdAt: true },
  })
  return NextResponse.json(decks)
}

// .strict() rejects any field not listed here.
const DeckBody = z
  .object({
    title: z.string().trim().min(1).max(200),
    subjectId: z.string().trim().max(100).nullable().optional(),
    cards: z
      .array(
        z
          .object({
            front: z.string().trim().min(1).max(1000),
            back: z.string().trim().min(1).max(2000),
          })
          .strict()
      )
      .min(1)
      .max(100),
  })
  .strict()

// POST /api/flashcards — save a deck the student wrote themselves.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${userId}:flashcards:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "flashcards:create", () =>
    createDeck(req, userId)
  )
}

async function createDeck(req: Request, userId: string) {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = DeckBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const { title, subjectId, cards } = parsed.data

  // Ownership: a linked subject must belong to the current user.
  if (subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: subjectId, userId },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
  }

  const deck = await prisma.flashcardDeck.create({
    data: {
      userId,
      subjectId: subjectId || null,
      title,
      cardCount: cards.length,
      flashcards: { create: cards },
    },
    select: { id: true },
  })
  return NextResponse.json({ deckId: deck.id }, { status: 201 })
}
