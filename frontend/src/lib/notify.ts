import { prisma } from "@/lib/prisma"

// Push delivery, guarded like every other optional service: it builds and runs
// before the keys exist and no-ops once called without them (see the
// xConfigured() convention in CLAUDE.md).
//
// Email goes through lib/email.ts, which is guarded the same way.

export function pushConfigured(): boolean {
  return Boolean(process.env.FCM_SERVER_KEY)
}

const FCM_ENDPOINT = "https://fcm.googleapis.com/fcm/send"

export type PushResult = { ok: boolean; skipped?: string; sent?: number }

/**
 * Send one notification to every device a user has registered.
 *
 * Failures are logged and swallowed: a push that does not go out must never
 * take down the cron run that was also going to send their email.
 */
export async function sendPush(
  userId: string,
  message: { title: string; body: string; url?: string }
): Promise<PushResult> {
  if (!pushConfigured()) {
    console.warn("FCM not configured — skipping push for", userId)
    return { ok: false, skipped: "not configured" }
  }

  const tokens = await prisma.pushToken.findMany({
    where: { userId },
    select: { token: true },
  })
  if (tokens.length === 0) return { ok: false, skipped: "no devices" }

  let sent = 0
  for (const { token } of tokens) {
    try {
      const res = await fetch(FCM_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `key=${process.env.FCM_SERVER_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: token,
          notification: { title: message.title, body: message.body },
          data: { url: message.url ?? "/digest" },
        }),
        // A hung upstream must fail fast rather than ride the serverless limit.
        signal: AbortSignal.timeout(10_000),
      })
      if (res.ok) sent++
      else console.error("[notify] FCM rejected a token:", res.status)
    } catch (err) {
      console.error("[notify] push failed:", err)
    }
  }
  return { ok: sent > 0, sent }
}
