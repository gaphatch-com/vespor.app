import { NextResponse } from "next/server"
import { z } from "zod"
import type { StudentStream } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { paymentsConfigured } from "@/lib/payments/availability"

// Returns the current user's DB record (auto-created on first access if the
// Clerk webhook hasn't synced yet), with student profile and subscription.
// Used by the use-user hook.
export async function GET() {
  if (!serviceConfigured()) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 })
  }

  const base = await getOrCreateCurrentUser()
  if (!base) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${base.id}:user-me:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const user = await prisma.user.findUnique({
    where: { id: base.id },
    include: { studentProfile: true, subscription: true },
  })
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  // BigInt (storageUsed) isn't JSON-serializable — coerce to number.
  // `paymentsAvailable` lets client upgrade surfaces say "coming soon" instead
  // of offering a checkout that doesn't exist yet (DEC-054).
  return NextResponse.json(
    {
      ...user,
      storageUsed: Number(user.storageUsed),
      paymentsAvailable: paymentsConfigured(),
    },
    {
      headers: {
        "Cache-Control": "private, max-age=120, stale-while-revalidate=300",
      },
    }
  )
}

const STREAM_MAP: Record<string, StudentStream> = {
  ENGINEERING: "ENGINEERING",
  MEDICAL: "MEDICAL",
  COMMERCE: "COMMERCE",
  OTHER: "OTHER",
}

// Update profile fields the user can change post-onboarding (currently just
// stream — the backfill path for users who onboarded before streams existed).
export async function PATCH(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 })
  }

  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${user.id}:user-me:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const Body = z
    .object({ stream: z.string().trim().max(30).optional() })
    .strict()
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
  const parsed = Body.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
  const body = parsed.data

  const stream = body.stream ? STREAM_MAP[body.stream] : undefined
  if (body.stream && !stream) {
    return NextResponse.json({ error: "Invalid stream" }, { status: 400 })
  }

  const profile = await prisma.studentProfile.upsert({
    where: { userId: user.id },
    update: { ...(stream ? { stream } : {}) },
    create: { userId: user.id, stream: stream ?? null },
  })
  return NextResponse.json({ ok: true, stream: profile.stream })
}
