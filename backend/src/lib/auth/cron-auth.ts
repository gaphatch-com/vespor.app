import { timingSafeEqual } from "node:crypto"

// Shared gate for every /api/cron/* route. The bearer secret (CRON_SECRET) is
// the real authentication; callers are GitHub Actions and, in dev, curl.
export function isCronAuthorized(
  authHeader: string | null,
  env: { CRON_SECRET?: string; NODE_ENV?: string }
): boolean {
  const secret = env.CRON_SECRET
  // Development may still load production database/provider credentials. Never
  // let NODE_ENV alone authorize side-effecting jobs.
  if (!secret) return false

  const expected = Buffer.from(`Bearer ${secret}`)
  const given = Buffer.from(authHeader ?? "")
  return given.length === expected.length && timingSafeEqual(given, expected)
}
