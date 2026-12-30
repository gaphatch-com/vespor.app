import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { checkRateLimit, rateLimitResponse } from "@/lib/auth/rate-limit"

export const dynamic = "force-dynamic"

// GET /api/health — is the server up, and does the database answer? Public and
// says nothing else. The daily keep-alive job calls it, because Supabase
// pauses a free database after a week without use.
export async function GET() {
  const limit = checkRateLimit("health", 60, 60_000)
  if (!limit.allowed) return rateLimitResponse(limit)
  try {
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error("[health] database unreachable", err)
    return NextResponse.json({ ok: false }, { status: 503 })
  }
}
