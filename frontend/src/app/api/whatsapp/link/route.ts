import crypto from "crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import {
  getCurrentUserId,
  getOrCreateCurrentUser,
  serviceConfigured,
} from "@/lib/auth/api-auth"
import { limitsFor } from "@/lib/auth/plan-gate"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// Manage the current user's WhatsApp link. WhatsApp is a Pro-only channel
// (Telegram is available to everyone — see /api/telegram/link).
// GET    — current link status.
// POST   — register a phone + issue a 6-digit code to text to the bot (Pro only).
// DELETE — unlink.

// .strict() rejects any field not listed here.
const LinkBody = z
  .object({
    phone: z.string().trim().max(30),
  })
  .strict()

function normalizePhone(input: string) {
  // Keep leading + and digits only (WhatsApp uses E.164-style numbers).
  const trimmed = input.trim()
  const plus = trimmed.startsWith("+") ? "+" : ""
  return plus + trimmed.replace(/[^\d]/g, "")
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
    `${userId}:whatsapp:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const account = await prisma.whatsappAccount.findFirst({
    where: { userId },
    select: { phone: true, verified: true },
  })
  return NextResponse.json({ account })
}

export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // WhatsApp is Pro-only; free users get Telegram instead.
  if (!limitsFor(user.plan).whatsappBot) {
    return NextResponse.json(
      {
        error:
          "The WhatsApp bot is a Student Pro feature. The free plan includes the Telegram bot.",
      },
      { status: 403 }
    )
  }
  const userId = user.id

  const limit = checkRateLimit(
    `${userId}:whatsapp:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let phone: string
  try {
    const raw = await req.json()
    const parsed = LinkBody.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 })
    }
    phone = normalizePhone(parsed.data.phone)
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  if (phone.replace(/\D/g, "").length < 8) {
    return NextResponse.json(
      { error: "Enter a valid phone number" },
      { status: 400 }
    )
  }

  // A phone can only be linked to one account.
  const owner = await prisma.whatsappAccount.findUnique({ where: { phone } })
  if (owner && owner.userId !== userId && owner.verified) {
    return NextResponse.json(
      { error: "That number is already linked to another account." },
      { status: 409 }
    )
  }

  // CSPRNG for the 6-digit verification code.
  const code = String(crypto.randomInt(100000, 1000000))
  const codeExpiresAt = new Date(Date.now() + 15 * 60 * 1000)

  // Remove any prior unverified link for this user, then (re)create for the phone.
  await prisma.whatsappAccount.deleteMany({
    where: { userId, verified: false },
  })
  await prisma.whatsappAccount.upsert({
    where: { phone },
    update: { userId, verified: false, verifyCode: code, codeExpiresAt },
    create: { userId, phone, verified: false, verifyCode: code, codeExpiresAt },
  })

  return NextResponse.json({ phone, code, expiresInMinutes: 15 })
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
    `${userId}:whatsapp:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  await prisma.whatsappAccount.deleteMany({ where: { userId } })
  return NextResponse.json({ ok: true })
}
