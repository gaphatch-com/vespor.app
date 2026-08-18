import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { buildDigest } from "@/lib/notifications/digest"

// GET /api/digest — the same payload the cron sends, on demand.
//
// The in-app briefing reads this, so the screen shows exactly what went out
// rather than a second, subtly different summary.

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
    `${userId}:digest:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { timezone: true },
  })

  const digest = await buildDigest(
    userId,
    new Date(),
    profile?.timezone ?? "Asia/Kolkata"
  )
  return NextResponse.json(digest, {
    headers: { "Cache-Control": "private, max-age=60" },
  })
}
