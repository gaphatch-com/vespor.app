import { z } from "zod"

// Device tokens are opaque FCM registration strings (typically 150+ chars).
// The bounds only keep obviously wrong input out; FCM is the real validator.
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
