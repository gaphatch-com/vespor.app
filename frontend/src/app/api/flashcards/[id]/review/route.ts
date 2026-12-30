import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { withIdempotency } from "@/lib/idempotency"
import { scheduleSm2 } from "@/features/ai/srs"

type Params = { params: Promise<{ id: string }> }

// .strict() rejects any field not listed here.
// grade is SM-2 quality of recall, 0 (blackout) to 5 (perfect).
const ReviewBody = z
  .object({
    grade: z.number().int().min(0).max(5),
  })
  .strict()

// POST /api/flashcards/[id]/review — grade a card and reschedule it via SM-2.
export async function POST(req: Request, { params: routeParams }: Params) {
  const params = await routeParams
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
    `${userId}:flashcards-review:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // A retry after a dropped connection must not grade the same card twice.
  return withIdempotency(req, userId, "flashcards:review", () =>
    reviewCard(req, userId, params.id)
  )
}

async function reviewCard(req: Request, userId: string, cardId: string) {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = ReviewBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const { grade } = parsed.data

  // Flashcard has no direct userId — verify ownership via its deck.
  const card = await prisma.flashcard.findFirst({
    where: { id: cardId, deck: { userId } },
    select: { id: true, intervalDays: true, ease: true, reps: true },
  })
  if (!card) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const now = new Date()
  const next = scheduleSm2(
    { intervalDays: card.intervalDays, ease: card.ease, reps: card.reps },
    grade,
    now
  )

  const updated = await prisma.flashcard.update({
    where: { id: card.id },
    data: {
      intervalDays: next.intervalDays,
      ease: next.ease,
      reps: next.reps,
      dueDate: next.dueDate,
      lastReviewed: now,
    },
    select: {
      id: true,
      intervalDays: true,
      ease: true,
      reps: true,
      dueDate: true,
      lastReviewed: true,
    },
  })

  return NextResponse.json(updated)
}
