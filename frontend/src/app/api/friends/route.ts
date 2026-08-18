import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/friends — accepted friends (with streak, for the leaderboard) plus
// pending requests in both directions.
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
    `${userId}:friends:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const [accepted, incoming, outgoing] = await Promise.all([
    prisma.friendship.findMany({
      where: {
        status: "ACCEPTED",
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
      include: {
        requester: { select: { id: true, name: true, email: true, streak: true } },
        addressee: { select: { id: true, name: true, email: true, streak: true } },
      },
    }),
    prisma.friendship.findMany({
      where: { addresseeId: userId, status: "PENDING" },
      include: { requester: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.friendship.findMany({
      where: { requesterId: userId, status: "PENDING" },
      include: { addressee: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ])

  const friends = accepted.map((f) => {
    const other = f.requesterId === userId ? f.addressee : f.requester
    return {
      friendshipId: f.id,
      id: other.id,
      name: other.name ?? other.email,
      streak: other.streak,
    }
  })

  return NextResponse.json({
    friends,
    incomingRequests: incoming.map((f) => ({
      id: f.id,
      userId: f.requester.id,
      name: f.requester.name ?? f.requester.email,
    })),
    outgoingRequests: outgoing.map((f) => ({
      id: f.id,
      userId: f.addressee.id,
      name: f.addressee.name ?? f.addressee.email,
    })),
  })
}
