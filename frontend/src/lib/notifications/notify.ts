import { prisma } from "@/lib/prisma"
import {
  createFcmClient,
  type PushMessage,
  type ServiceAccount,
} from "@/lib/notifications/fcm"

// Push delivery, guarded like every other optional service: it builds and runs
// before the keys exist and no-ops once called without them (see the
// xConfigured() convention in CLAUDE.md).
//
// Email goes through lib/notifications/email.ts, which is guarded the same way.

export function pushConfigured(): boolean {
  return Boolean(
    process.env.FCM_PROJECT_ID && process.env.FCM_SERVICE_ACCOUNT_JSON
  )
}

export type PushResult = { ok: boolean; skipped?: string; sent?: number }

let client: ReturnType<typeof createFcmClient> | null = null

// Built lazily so a missing or malformed key never throws at import time.
function getClient() {
  if (client) return client
  const serviceAccount = JSON.parse(
    process.env.FCM_SERVICE_ACCOUNT_JSON as string
  ) as ServiceAccount
  client = createFcmClient({
    projectId: process.env.FCM_PROJECT_ID as string,
    serviceAccount,
  })
  return client
}

/**
 * Send one notification to every device a user has registered.
 *
 * Failures are logged and swallowed: a push that does not go out must never
 * take down the cron run that was also going to send their email. Tokens FCM
 * reports as unregistered are deleted so the next run does not retry them.
 */
export async function sendPush(
  userId: string,
  message: PushMessage
): Promise<PushResult> {
  if (!pushConfigured()) {
    console.warn("FCM not configured — skipping push for", userId)
    return { ok: false, skipped: "not configured" }
  }

  let fcm: ReturnType<typeof createFcmClient>
  try {
    fcm = getClient()
  } catch (err) {
    console.error("[notify] FCM_SERVICE_ACCOUNT_JSON is not valid JSON:", err)
    return { ok: false, skipped: "bad service account" }
  }

  const tokens = await prisma.pushToken.findMany({
    where: { userId },
    select: { token: true },
  })
  if (tokens.length === 0) return { ok: false, skipped: "no devices" }

  let sent = 0
  const dead: string[] = []
  for (const { token } of tokens) {
    const outcome = await fcm.send(token, message)
    if (outcome === "sent") sent++
    else if (outcome === "unregistered") dead.push(token)
  }

  if (dead.length > 0) {
    await prisma.pushToken
      .deleteMany({ where: { token: { in: dead }, userId } })
      .catch((err: unknown) =>
        console.error("[notify] failed to prune dead tokens:", err)
      )
  }
  return { ok: sent > 0, sent }
}
