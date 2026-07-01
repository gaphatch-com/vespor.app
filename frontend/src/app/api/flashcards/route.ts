import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"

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

  const decks = await prisma.flashcardDeck.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, cardCount: true, createdAt: true },
  })
  return NextResponse.json(decks)
}
