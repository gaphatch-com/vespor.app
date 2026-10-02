import { prisma } from "@/lib/prisma"
import { createApnsClient } from "@/lib/notifications/apns"
import {
  createFcmClient,
  type PushMessage,
  type SendOutcome,
  type ServiceAccount,
} from "@/lib/notifications/fcm"
import { splitByChannel } from "@/lib/notifications/push-tokens"

// Push delivery, guarded like every other optional service: it builds and runs
// before the keys exist and no-ops once called without them (see the
// xConfigured() convention in CLAUDE.md).
//
// Email goes through lib/notifications/email.ts, which is guarded the same way.

function fcmConfigured(): boolean {
  return Boolean(
    process.env.FCM_PROJECT_ID && process.env.FCM_SERVICE_ACCOUNT_JSON
  )
}

// iPhones: an APNs auth key (.p8) from the Apple developer account.
// APNS_PRODUCTION=true for App Store/TestFlight builds; sandbox otherwise.
function apnsConfigured(): boolean {
  return Boolean(
    process.env.APNS_KEY_P8 &&
    process.env.APNS_KEY_ID &&
    process.env.APNS_TEAM_ID &&
    process.env.APNS_BUNDLE_ID
  )
}

/** Any push channel is set up. */
export function pushConfigured(): boolean {
  return fcmConfigured() || apnsConfigured()
}

export type PushResult = { ok: boolean; skipped?: string; sent?: number }

let client: ReturnType<typeof createFcmClient> | null = null

let apnsClient: ReturnType<typeof createApnsClient> | null = null

function getApnsClient() {
  if (apnsClient) return apnsClient
  apnsClient = createApnsClient({
    // Vercel env vars hold the .p8 on one line with literal \n.
    keyP8: (process.env.APNS_KEY_P8 as string).replace(/\\n/g, "\n"),
    keyId: process.env.APNS_KEY_ID as string,
    teamId: process.env.APNS_TEAM_ID as string,
    bundleId: process.env.APNS_BUNDLE_ID as string,
    production: process.env.APNS_PRODUCTION === "true",
  })
  return apnsClient
}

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
    console.warn("Push not configured — skipping push for", userId)
    return { ok: false, skipped: "not configured" }
  }

  let fcm: ReturnType<typeof createFcmClient> | null = null
  if (fcmConfigured()) {
    try {
      fcm = getClient()
    } catch (err) {
      console.error("[notify] FCM_SERVICE_ACCOUNT_JSON is not valid JSON:", err)
    }
  }

  const tokens = await prisma.pushToken.findMany({
    where: { userId },
    select: { token: true, platform: true },
  })
  if (tokens.length === 0) return { ok: false, skipped: "no devices" }

  const routes = splitByChannel(tokens, {
    apns: apnsConfigured(),
    fcm: fcm !== null,
  })
  if (routes.apns.length + routes.fcm.length === 0) {
    return { ok: false, skipped: "no configured channel for these devices" }
  }

  let sent = 0
  const dead: string[] = []
  const tally = (token: string, outcome: SendOutcome) => {
    if (outcome === "sent") sent++
    else if (outcome === "unregistered") dead.push(token)
  }
  for (const token of routes.fcm) tally(token, await fcm!.send(token, message))
  if (routes.apns.length > 0) {
    const apns = getApnsClient()
    for (const token of routes.apns) {
      tally(token, await apns.send(token, message))
    }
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
