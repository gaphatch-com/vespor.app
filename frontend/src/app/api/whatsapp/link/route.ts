import crypto from "crypto"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"

// Manage the current user's WhatsApp link.
// GET    — current link status.
// POST   — register a phone + issue a 6-digit code to text to the bot.
// DELETE — unlink.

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
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  let phone: string
  try {
    const body = (await req.json()) as { phone?: string }
    phone = normalizePhone(body.phone || "")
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
  await prisma.whatsappAccount.deleteMany({ where: { userId } })
  return NextResponse.json({ ok: true })
}
