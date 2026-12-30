import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

const REVIEW_CAP = 100

// GET /api/flashcards/review — cards due today across all of the user's decks.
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
    `${userId}:flashcards-review:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const now = new Date()
  const cards = await prisma.flashcard.findMany({
    where: {
      deck: { userId },
      OR: [{ dueDate: null }, { dueDate: { lte: now } }],
    },
    select: {
      id: true,
      front: true,
      back: true,
      deckId: true,
      ease: true,
      intervalDays: true,
      reps: true,
      dueDate: true,
      deck: { select: { title: true } },
    },
    orderBy: [{ dueDate: { sort: "asc", nulls: "first" } }],
    take: REVIEW_CAP,
  })

  const result = cards.map(({ deck, ...card }) => ({
    ...card,
    deckTitle: deck.title,
  }))

  return NextResponse.json(result)
}
