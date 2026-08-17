import { NextResponse } from "next/server"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { checkAiLimit } from "@/lib/ai/ai-rate-limit"
import { aiConfigured } from "@/lib/ai/client"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/ai/usage — today's AI usage + whether AI is configured.
export async function GET() {
  if (!serviceConfigured()) {
    return NextResponse.json({ used: 0, limit: 3, pro: false, aiReady: false })
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({
      used: 0,
      limit: 3,
      pro: false,
      aiReady: aiConfigured(),
    })
  }

  const rl = checkRateLimit(
    `${user.id}:ai:usage`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!rl.allowed) return rateLimitResponse(rl)

  const limit = await checkAiLimit(user.id, user.plan)
  return NextResponse.json({
    used: limit.used,
    limit: limit.pro ? null : limit.limit,
    pro: limit.pro,
    aiReady: aiConfigured(),
  })
}
