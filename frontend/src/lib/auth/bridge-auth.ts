import { createHash, timingSafeEqual } from "node:crypto"

/**
 * Auth for the metrics bridge — the read-only feed that an external dashboard
 * (e.g. apps.gaphatch.com) pulls Vespor's numbers from.
 *
 * This is a SERVER-TO-SERVER credential. `BRIDGE_API_KEY` must never be exposed
 * to a browser: it is deliberately NOT prefixed `NEXT_PUBLIC_`, and the endpoint
 * sends no CORS headers, so the consuming site must call it from its own server
 * (route handler / cron / server component), never from client JS.
 */

// A bridge key is the ONLY thing standing between the public internet and the
// revenue feed — there is no second factor and no user context. Reject keys
// short enough to be brute-forcible rather than silently serving on a weak one.
// 32 chars is `openssl rand -hex 16`; the documented generator is rand -hex 32.
const MIN_KEY_LENGTH = 32

export function bridgeConfigured() {
  const key = process.env.BRIDGE_API_KEY
  return Boolean(key && key.length >= MIN_KEY_LENGTH)
}

/**
 * Constant-time compare so a wrong key can't be recovered by timing.
 *
 * Both sides are hashed first: SHA-256 makes the inputs the same length, so the
 * comparison never has to branch on length and an attacker learns nothing about
 * how long the real key is (a plain `a.length !== b.length` early-return leaks
 * exactly that, narrowing the search space).
 */
function safeEqual(a: string, b: string) {
  const ah = createHash("sha256").update(a, "utf8").digest()
  const bh = createHash("sha256").update(b, "utf8").digest()
  return timingSafeEqual(ah, bh)
}

/**
 * True when the request carries the bridge key as `Authorization: Bearer <key>`.
 * Header-only (never a query param) so the secret stays out of access logs,
 * proxy logs, and Referer headers.
 */
export function isBridgeRequest(req: Request): boolean {
  const expected = process.env.BRIDGE_API_KEY
  // Mirrors bridgeConfigured(): a too-short key never authenticates anything,
  // so a misconfigured deployment fails closed instead of accepting a weak key.
  if (!expected || expected.length < MIN_KEY_LENGTH) return false

  const header = req.headers.get("authorization") ?? ""
  // Split on the FIRST space only. `split(" ")` would silently accept
  // "Bearer <key> anything" by discarding the tail; the scheme and the token are
  // the whole grammar, so anything after the token makes the header malformed.
  const sep = header.indexOf(" ")
  if (sep === -1) return false
  const scheme = header.slice(0, sep)
  const token = header.slice(sep + 1).trim()
  if (scheme.toLowerCase() !== "bearer" || !token || token.includes(" ")) {
    return false
  }

  return safeEqual(token, expected)
}
