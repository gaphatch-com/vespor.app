// Local-development sign-in bypass. With it on, every request is treated as one
// fixed dev user, so a simulator or browser pointed at `npm run dev:local` never
// needs a login.
//
// It is an authentication bypass, so it is fenced three ways and every fence
// must hold:
//   1. DEV_AUTH_BYPASS=1 must be set explicitly.
//   2. NODE_ENV must be "development" (`next dev`); a production build, even one
//      run locally with `next start`, never honors it. It is also off on Vercel.
//   3. BOTH DATABASE_URL and DIRECT_URL must point at localhost. frontend/.env.local
//      holds the PRODUCTION database URLs, so without this a dev server started
//      by mistake would let anyone on the machine act as a user in production.
//
// Pure (no imports) so it is usable from the Edge middleware and unit tests.

type Env = Record<string, string | undefined>

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"])

export function isLocalDbUrl(url: string | undefined): boolean {
  if (!url) return false
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname)
  } catch {
    return false
  }
}

/** Fences 1 and 2. The middleware uses this alone: it may not see the database
 *  URLs, and route handlers enforce fence 3 before trusting the bypass. */
export function devBypassRequested(env: Env): boolean {
  return (
    env.DEV_AUTH_BYPASS === "1" &&
    env.NODE_ENV === "development" &&
    !env.VERCEL &&
    !env.VERCEL_ENV
  )
}

export type DevBypassConfig = {
  clerkId: string
  email: string
  name: string
  plan: "FREE" | "PRO"
}

/** All three fences. Null means "not active": callers fall back to real auth. */
export function devBypassConfig(env: Env): DevBypassConfig | null {
  if (!devBypassRequested(env)) return null
  if (!isLocalDbUrl(env.DATABASE_URL) || !isLocalDbUrl(env.DIRECT_URL)) {
    return null
  }
  return {
    clerkId: "dev_bypass_user",
    email: (env.DEV_AUTH_EMAIL ?? "dev@vespor.local").trim().toLowerCase(),
    name: "Dev User",
    plan: env.DEV_AUTH_PLAN?.trim().toUpperCase() === "PRO" ? "PRO" : "FREE",
  }
}
