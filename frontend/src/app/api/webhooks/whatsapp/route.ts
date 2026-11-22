import crypto from "node:crypto"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import {
  isDuplicateMessage,
  sendWhatsAppMessage,
  verifyWhatsAppSignature,
} from "@/lib/integrations/whatsapp"
import { handleIncoming } from "@/lib/integrations/whatsapp-bot"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// WhatsApp Cloud API webhook (Pro-only channel; BUILD_PLAN §5.5).
// GET  — Meta's verification handshake (hub.challenge).
// POST — incoming messages; signature-verified with WHATSAPP_APP_SECRET.

export const runtime = "nodejs"

// GET /api/webhooks/whatsapp — verification handshake.
export function GET(req: Request) {
  const url = new URL(req.url)
  const mode = url.searchParams.get("hub.mode")
  const token = url.searchParams.get("hub.verify_token")
  const challenge = url.searchParams.get("hub.challenge")

  const expected = process.env.WHATSAPP_VERIFY_TOKEN
  if (mode === "subscribe" && token && expected) {
    const givenBytes = Buffer.from(token)
    const expectedBytes = Buffer.from(expected)
    if (
      givenBytes.length === expectedBytes.length &&
      crypto.timingSafeEqual(givenBytes, expectedBytes)
    ) {
      return new Response(challenge ?? "", { status: 200 })
    }
  }
  return new Response("Forbidden", { status: 403 })
}

type WhatsAppPayload = {
  entry?: {
    changes?: {
      value?: {
        messages?: {
          id?: string
          from?: string
          text?: { body?: string }
          type?: string
        }[]
      }
    }[]
  }[]
}

// POST /api/webhooks/whatsapp — inbound messages.
export async function POST(req: Request) {
  // IP-based, ahead of signature verification: the signature check is the
  // real gate, this just caps the compute spent on garbage/volumetric spam.
  const limit = checkRateLimit(
    `${getClientIp(req)}:webhooks-whatsapp`,
    RATE_LIMITS.webhook.limit,
    RATE_LIMITS.webhook.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const raw = await req.text()

  // Reject forged payloads. If no app secret is configured, refuse to process.
  if (!verifyWhatsAppSignature(raw, req.headers.get("x-hub-signature-256"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
  }

  let payload: WhatsAppPayload
  try {
    payload = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const messages =
    payload.entry?.flatMap(
      (e) => e.changes?.flatMap((c) => c.value?.messages ?? []) ?? []
    ) ?? []

  for (const msg of messages) {
    const from = msg.from
    const text = msg.text?.body
    if (!from || !text) continue

    // Meta retries webhook deliveries on timeout/non-2xx; skip messages
    // we've already applied so retries don't double-insert BotMessage rows
    // or re-fire the bot/send side effects.
    if (msg.id && isDuplicateMessage(msg.id)) continue

    try {
      const account = await prisma.whatsappAccount.findUnique({
        where: { phone: from },
        select: { userId: true },
      })
      await prisma.botMessage.create({
        data: {
          userId: account?.userId ?? null,
          platform: "WHATSAPP",
          direction: "INBOUND",
          content: text.slice(0, 2000),
          command:
            text.trim().split(/\s+/)[0]?.toLowerCase().slice(0, 40) || null,
        },
      })

      const reply = await handleIncoming(from, text)

      await prisma.botMessage.create({
        data: {
          userId: account?.userId ?? null,
          platform: "WHATSAPP",
          direction: "OUTBOUND",
          content: reply.slice(0, 2000),
        },
      })
      await sendWhatsAppMessage(from, reply)
    } catch (err) {
      console.error("WhatsApp handler error:", err)
    }
  }

  // Always 200 so Meta doesn't retry indefinitely.
  return NextResponse.json({ received: true })
}
