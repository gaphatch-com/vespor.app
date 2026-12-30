import { z } from "zod"

// Device tokens are opaque strings: FCM registrations (Android, 150+ chars) or
// hex APNs tokens (iOS, 64 chars). The bounds only keep obviously wrong input
// out; the push services are the real validators.
const tokenField = z.string().trim().min(20).max(4096)

// .strict() rejects any field not listed here, so a client cannot try to
// register a token against someone else's userId.
export const RegisterBody = z
  .object({
    token: tokenField,
    platform: z.enum(["ios", "android"]),
  })
  .strict()

export const UnregisterBody = z.object({ token: tokenField }).strict()

export const MAX_TOKENS_PER_USER = 10

// Returns the ids of the oldest tokens beyond the per-user cap. A user who
// reinstalls repeatedly leaves dead tokens behind; capping keeps a push from
// fanning out to dozens of stale devices.
export function tokenIdsToPrune(
  tokens: { id: string; lastSeenAt: Date }[],
  max: number = MAX_TOKENS_PER_USER
): string[] {
  if (tokens.length <= max) return []
  return [...tokens]
    .sort((a, b) => b.lastSeenAt.getTime() - a.lastSeenAt.getTime())
    .slice(max)
    .map((t) => t.id)
}

/**
 * Which service delivers to which device: iPhones register raw APNs tokens
 * and go to Apple directly; Android (and any web token) go through FCM. A
 * channel without keys gets nothing, rather than a token it can't use.
 */
export function splitByChannel(
  tokens: { token: string; platform: string }[],
  configured: { apns: boolean; fcm: boolean }
): { apns: string[]; fcm: string[] } {
  const apns: string[] = []
  const fcm: string[] = []
  for (const { token, platform } of tokens) {
    if (platform === "ios") {
      if (configured.apns) apns.push(token)
    } else if (configured.fcm) {
      fcm.push(token)
    }
  }
  return { apns, fcm }
}
