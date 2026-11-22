import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// POST /api/friends/[id]/accept — accept an incoming request. Only the
// addressee (the person who received it) can accept.
export async function POST(_req: Request, { params: routeParams }: Params) {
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
    `${userId}:friends:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership + state check via compound where clause.
  const { count } = await prisma.friendship.updateMany({
    where: { id: params.id, addresseeId: userId, status: "PENDING" },
    data: { status: "ACCEPTED" },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const row = await prisma.friendship.findUnique({ where: { id: params.id } })
  return NextResponse.json(row)
}
