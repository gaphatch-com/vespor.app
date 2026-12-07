import { NextResponse } from "next/server"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { googleCalendarEnabled } from "@/lib/integrations/google-calendar"

/** The shared front of every Google Calendar route. */
export async function googleRouteUser(
  tier: "read" | "write",
  { needsFeature = true } = {}
): Promise<{ userId: string } | { response: Response }> {
  if (needsFeature && !googleCalendarEnabled()) {
    return {
      response: NextResponse.json({ error: "not_enabled" }, { status: 403 }),
    }
  }
  if (!serviceConfigured()) {
    return {
      response: NextResponse.json(
        { error: "Service not configured" },
        { status: 503 }
      ),
    }
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return {
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    }
  }
  const limit = checkRateLimit(
    `${userId}:google-calendar:${tier}`,
    RATE_LIMITS[tier].limit,
    RATE_LIMITS[tier].windowMs
  )
  if (!limit.allowed) return { response: rateLimitResponse(limit) }
  return { userId }
}
