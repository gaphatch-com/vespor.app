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
