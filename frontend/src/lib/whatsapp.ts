import crypto from "crypto"

// WhatsApp Cloud API helper. Guarded so the app builds/runs before the number
// is approved (BUILD_PLAN §5.5). Env: WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID,
// WHATSAPP_VERIFY_TOKEN (webhook GET handshake), WHATSAPP_APP_SECRET (payload
// signature).

const GRAPH_VERSION = "v21.0"

export function whatsappConfigured() {
  return Boolean(
    process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
  )
}

// Send a plain text message. No-op (logs) when unconfigured so callers are safe.
export async function sendWhatsAppMessage(to: string, text: string) {
  if (!whatsappConfigured()) {
    console.warn("WhatsApp not configured — skipping send to", to)
    return
  }
  const res = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: text.slice(0, 4000) },
      }),
    }
  )
  if (!res.ok) {
    console.error(
      "WhatsApp send failed:",
      res.status,
      await res.text().catch(() => "")
    )
  }
}

// Verify the X-Hub-Signature-256 header (HMAC-SHA256 of the raw body with the
// app secret). Returns true when it matches; false otherwise.
export function verifyWhatsAppSignature(
  rawBody: string,
  header: string | null
) {
  const secret = process.env.WHATSAPP_APP_SECRET
  if (!secret || !header) return false
  const expected =
    "sha256=" +
    crypto.createHmac("sha256", secret).update(rawBody).digest("hex")
  const a = Buffer.from(header)
  const b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

// ── Webhook replay/dedup cache ────────────────────────────────────────
// Map+TTL "bucket" pattern, same as the auth cache in api-auth.ts and the
// rate limiter in rate-limit.ts — WhatsApp isn't connected yet (guarded,
// not live), duplication here just double-sends a reply rather than
// touching money or data integrity, so a per-instance in-memory cache is
// proportionate rather than paying for persistent/distributed state ahead
// of real multi-instance concurrency (see RISK-11).
const DEDUP_TTL_MS = 10 * 60 * 1000 // covers Meta's webhook retry window
const seenMessageIds = new Map<string, number>()

// True if this WhatsApp message id was already processed within the TTL
// window (and records it as seen if not) — call before any side effects.
export function isDuplicateMessage(messageId: string): boolean {
  const now = Date.now()
  pruneExpiredMessageIds(now)

  if (seenMessageIds.has(messageId)) return true
  seenMessageIds.set(messageId, now + DEDUP_TTL_MS)
  return false
}

function pruneExpiredMessageIds(now: number) {
  seenMessageIds.forEach((expiresAt, id) => {
    if (now > expiresAt) seenMessageIds.delete(id)
  })
}
