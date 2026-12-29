import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import {
  RegisterBody,
  UnregisterBody,
  tokenIdsToPrune,
} from "@/lib/notifications/push-tokens"

// POST /api/push-tokens — register (or refresh) this device for push.
//
// A token belongs to one device. If the same token shows up under a different
// user (shared phone, sign-out then sign-in as someone else) it is rebound to
// the current user, so the previous user stops receiving this device's pushes.
export async function POST(req: Request) {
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
    `${userId}:push-tokens:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = RegisterBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const { token, platform } = parsed.data

  await prisma.pushToken.upsert({
    where: { token },
    create: { userId, token, platform },
    update: { userId, platform, lastSeenAt: new Date() },
  })

  // Keep only the newest tokens for this user.
  const all = await prisma.pushToken.findMany({
    where: { userId },
    select: { id: true, lastSeenAt: true },
  })
  const stale = tokenIdsToPrune(all)
  if (stale.length > 0) {
    await prisma.pushToken.deleteMany({
      where: { id: { in: stale }, userId },
    })
  }

  return NextResponse.json({ ok: true })
}

// DELETE /api/push-tokens — called on sign-out so this device stops receiving
// the signed-out user's notifications. Scoped to the caller: a user can only
// remove their own tokens.
export async function DELETE(req: Request) {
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
    `${userId}:push-tokens:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = UnregisterBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  await prisma.pushToken.deleteMany({
    where: { token: parsed.data.token, userId },
  })
  return NextResponse.json({ ok: true })
}
