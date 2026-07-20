import { timingSafeEqual } from "node:crypto"

/**
 * Auth for the metrics bridge — the read-only feed that an external dashboard
 * (e.g. apps.gaphatch.com) pulls Vespor's numbers from.
 *
 * This is a SERVER-TO-SERVER credential. `BRIDGE_API_KEY` must never be exposed
 * to a browser: it is deliberately NOT prefixed `NEXT_PUBLIC_`, and the endpoint
 * sends no CORS headers, so the consuming site must call it from its own server
 * (route handler / cron / server component), never from client JS.
 */
export function bridgeConfigured() {
  return Boolean(process.env.BRIDGE_API_KEY)
}

/** Constant-time compare so a wrong key can't be recovered by timing. */
function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  // timingSafeEqual throws on length mismatch, so compare lengths separately —
  // length is not secret, the bytes are.
  if (ab.length !== bb.length) return false
  return timingSafeEqual(ab, bb)
}

/**
 * True when the request carries the bridge key as `Authorization: Bearer <key>`.
 * Header-only (never a query param) so the secret stays out of access logs,
 * proxy logs, and Referer headers.
 */
export function isBridgeRequest(req: Request): boolean {
  const expected = process.env.BRIDGE_API_KEY
  if (!expected) return false

  const header = req.headers.get("authorization") ?? ""
  const [scheme, token] = header.split(" ")
  if (scheme?.toLowerCase() !== "bearer" || !token) return false

  return safeEqual(token, expected)
}
