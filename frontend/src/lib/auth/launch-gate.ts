// Launch gate: while LAUNCH_GATE is on (the default), only admins and beta
// testers get past it. Flip LAUNCH_GATE=off at store launch and everyone
// signed in passes. Pure and dependency-injected so it can be unit tested;
// the Clerk-backed instance lives in launch-gate-clerk.ts.

type Env = Record<string, string | undefined>

const TTL_MS = 5 * 60 * 1000

export function parseEmailList(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

export function isGateDisabled(env: Env): boolean {
  return env.LAUNCH_GATE?.trim().toLowerCase() === "off"
}

interface Options {
  fetchVerifiedEmails: (userId: string) => Promise<string[]>
  getEnv?: () => Env
  now?: () => number
  ttlMs?: number
}

export function createLaunchGate(opts: Options) {
  const getEnv = opts.getEnv ?? (() => process.env)
  const now = opts.now ?? Date.now
  const ttlMs = opts.ttlMs ?? TTL_MS
  const cache = new Map<string, { allowed: boolean; expiresAt: number }>()

  async function isAllowed(userId: string): Promise<boolean> {
    const env = getEnv()
    // The flag is read on every call, so flipping it takes effect at once even
    // for users whose per-email result is still cached.
    if (isGateDisabled(env)) return true

    const hit = cache.get(userId)
    if (hit && now() < hit.expiresAt) return hit.allowed

    try {
      const allowedEmails = new Set([
        ...parseEmailList(env.ADMIN_EMAILS),
        ...parseEmailList(env.BETA_EMAILS),
      ])
      const emails = await opts.fetchVerifiedEmails(userId)
      const allowed = emails.some((e) => allowedEmails.has(e.toLowerCase()))
      cache.set(userId, { allowed, expiresAt: now() + ttlMs })
      return allowed
    } catch {
      // Fail closed, and do not cache: the next request retries the lookup.
      return false
    }
  }

  return { isAllowed }
}
