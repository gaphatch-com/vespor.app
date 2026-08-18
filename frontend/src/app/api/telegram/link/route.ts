import crypto from "crypto"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// Manage the current user's Telegram link.
// GET    — current link status + bot username (for the deep link).
// POST   — issue a one-time code + t.me deep link to send to the bot.
// DELETE — unlink.

function botUsername() {
  return process.env.TELEGRAM_BOT_USERNAME || null
}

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
    `${userId}:telegram:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const account = await prisma.telegramAccount.findFirst({
    where: { userId },
    select: { verified: true, chatId: true },
  })
  return NextResponse.json({ account, botUsername: botUsername() })
}

export async function POST() {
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
    `${userId}:telegram:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // CSPRNG one-time code (8 hex chars — matches the bot's [A-Za-z0-9]{6,12}).
  const code = crypto.randomBytes(4).toString("hex")
  const codeExpiresAt = new Date(Date.now() + 15 * 60 * 1000)

  // Clear any prior unverified link for this user, then create a fresh one.
  await prisma.telegramAccount.deleteMany({
    where: { userId, verified: false },
  })
  await prisma.telegramAccount.create({
    data: { userId, verified: false, verifyCode: code, codeExpiresAt },
  })

  const username = botUsername()
  return NextResponse.json({
    code,
    deepLink: username ? `https://t.me/${username}?start=${code}` : null,
    botUsername: username,
    expiresInMinutes: 15,
  })
}

export async function DELETE() {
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
    `${userId}:telegram:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  await prisma.telegramAccount.deleteMany({ where: { userId } })
  return NextResponse.json({ ok: true })
}
