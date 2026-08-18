import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// Re-evaluate per request (don't cache the empty offline result into the build).
export const dynamic = "force-dynamic"

// University registry for onboarding. Returns [] until the DB is connected,
// so the onboarding UI degrades to free-text entry offline.
export async function GET(req: Request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json([])
  }

  // IP-based: public lookup, no user session required.
  const limit = checkRateLimit(
    `${getClientIp(req)}:universities`,
    RATE_LIMITS.publicRead.limit,
    RATE_LIMITS.publicRead.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  try {
    const universities = await prisma.university.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        shortName: true,
        city: true,
        state: true,
      },
    })
    return NextResponse.json(universities)
  } catch (err) {
    console.error("Failed to load universities:", err)
    return NextResponse.json([])
  }
}
