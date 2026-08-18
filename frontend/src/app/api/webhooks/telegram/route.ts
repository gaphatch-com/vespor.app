import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import {
  isDuplicateUpdate,
  sendTelegramMessage,
  verifyTelegramSecret,
} from "@/lib/integrations/telegram"
import { handleIncoming } from "@/lib/integrations/telegram-bot"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// Telegram Bot API webhook. Telegram POSTs an Update object for each message.
// Authenticated by the secret_token set on setWebhook, echoed in the
// X-Telegram-Bot-Api-Secret-Token header. No GET handshake.

export const runtime = "nodejs"

type TelegramUpdate = {
  update_id?: number
  message?: {
    text?: string
    chat?: { id?: number | string }
  }
}

export async function POST(req: Request) {
  // IP-based, ahead of the secret check: the secret token is the real gate,
  // this just caps compute spent on garbage/volumetric spam.
  const limit = checkRateLimit(
    `${getClientIp(req)}:webhooks-telegram`,
    RATE_LIMITS.webhook.limit,
    RATE_LIMITS.webhook.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const raw = await req.text()

  // Reject forged payloads. If no secret is configured, refuse to process.
  if (
    !verifyTelegramSecret(
      req.headers.get("x-telegram-bot-api-secret-token")
    )
  ) {
    return NextResponse.json({ error: "Invalid secret" }, { status: 401 })
  }

  let update: TelegramUpdate
  try {
    update = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const chatId = update.message?.chat?.id
  const text = update.message?.text
  if (chatId === undefined || chatId === null || !text) {
    return NextResponse.json({ received: true })
  }
  const chat = String(chatId)

  // Telegram retries until it gets a 2xx; skip updates we've already applied.
  if (update.update_id && isDuplicateUpdate(update.update_id)) {
    return NextResponse.json({ received: true })
  }

  try {
    const account = await prisma.telegramAccount.findFirst({
      where: { chatId: chat },
      select: { userId: true },
    })
    await prisma.botMessage.create({
      data: {
        userId: account?.userId ?? null,
        direction: "INBOUND",
        content: text.slice(0, 2000),
        command:
          text.trim().split(/\s+/)[0]?.toLowerCase().slice(0, 40) || null,
      },
    })

    const reply = await handleIncoming(chat, text)

    await prisma.botMessage.create({
      data: {
        userId: account?.userId ?? null,
        direction: "OUTBOUND",
        content: reply.slice(0, 2000),
      },
    })
    await sendTelegramMessage(chat, reply)
  } catch (err) {
    console.error("Telegram handler error:", err)
  }

  // Always 200 so Telegram doesn't retry indefinitely.
  return NextResponse.json({ received: true })
}
