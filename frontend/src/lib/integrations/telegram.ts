import crypto from "crypto"

// Telegram Bot API helper. Guarded so the app builds/runs before the bot token
// is issued. Env: TELEGRAM_BOT_TOKEN (from @BotFather), TELEGRAM_WEBHOOK_SECRET
// (the secret_token set on setWebhook, echoed back in each update's header),
// TELEGRAM_BOT_USERNAME (for the t.me deep link).

// Bot API endpoint. Defaults to Telegram's cloud API; set TELEGRAM_API_BASE_URL
// to a self-hosted tdlib/telegram-bot-api server
// (https://github.com/tdlib/telegram-bot-api) for higher limits + local file access.
const API_BASE = process.env.TELEGRAM_API_BASE_URL || "https://api.telegram.org"

export function telegramConfigured() {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN)
}

// Send a plain text message. No-op (logs) when unconfigured so callers are safe.
export async function sendTelegramMessage(chatId: string, text: string) {
  if (!telegramConfigured()) {
    console.warn("Telegram not configured — skipping send", { chatId: chatId.slice(0, 20) })
    return
  }
  const res = await fetch(
    `${API_BASE}/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        // Telegram caps messages at 4096 chars.
        text: text.slice(0, 4000),
      }),
    }
  )
  if (!res.ok) {
    console.error(
      "Telegram send failed:",
      res.status,
      await res.text().catch(() => "")
    )
  }
}

// Verify the secret token Telegram echoes in the X-Telegram-Bot-Api-Secret-Token
// header (set when the webhook is registered with secret_token). Constant-time
// compare. Returns true when it matches; false otherwise.
export function verifyTelegramSecret(header: string | null) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET
  if (!secret || !header) return false
  const a = Buffer.from(header)
  const b = Buffer.from(secret)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

// ── Webhook replay/dedup cache ────────────────────────────────────────
// Map+TTL "bucket" pattern, same as the auth cache in api-auth.ts. Telegram
// retries webhook deliveries until it gets a 2xx, so dedup on update_id keeps a
// retry from double-inserting BotMessage rows or re-firing the bot. Per-instance
// in-memory is proportionate here (guarded, pre-launch — see RISK-11).
const DEDUP_TTL_MS = 10 * 60 * 1000
const seenUpdateIds = new Map<number, number>()

export function isDuplicateUpdate(updateId: number): boolean {
  const now = Date.now()
  seenUpdateIds.forEach((expiresAt, id) => {
    if (now > expiresAt) seenUpdateIds.delete(id)
  })
  if (seenUpdateIds.has(updateId)) return true
  seenUpdateIds.set(updateId, now + DEDUP_TTL_MS)
  return false
}
