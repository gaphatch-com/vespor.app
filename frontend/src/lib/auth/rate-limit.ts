import { NextResponse } from "next/server"

// ── In-memory rate limiter ────────────────────────────────────────────
// Fixed-window counter, same Map+TTL "bucket" pattern as the auth cache in
// api-auth.ts. Good enough for a single small Vercel deployment: state is
// per serverless-instance and resets on cold start / redeploy — not a
// distributed guarantee across concurrent instances. If traffic ever
// requires cross-instance accuracy, swap this for Redis/Upstash without
// changing any call site (checkRateLimit's signature stays the same).

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

// Prevents unbounded memory growth if many distinct keys (e.g. IPs) show up
// under sustained abuse. Sweeps expired buckets before the map gets huge.
const MAX_BUCKETS = 50_000

export interface RateLimitResult {
  allowed: boolean
  limit: number
  remaining: number
  retryAfterSeconds: number
}

// Sensible per-route-class defaults (requests per window). Named so routes
// reference a category instead of repeating magic numbers.
export const RATE_LIMITS = {
  read: { limit: 60, windowMs: 60_000 }, // authenticated GETs
  sync: { limit: 120, windowMs: 60_000 }, // native app launch/reconnect refetch bursts and widget refreshes
  write: { limit: 20, windowMs: 60_000 }, // authenticated create/update/delete
  autosave: { limit: 60, windowMs: 60_000 }, // debounced saves (e.g. notes, 700ms debounce)
  upload: { limit: 10, windowMs: 60_000 }, // file/community uploads
  ai: { limit: 10, windowMs: 60_000 }, // AI generations — burst guard on top of the daily plan cap
  publicForm: { limit: 5, windowMs: 60_000 }, // waitlist signup, etc.
  publicRead: { limit: 30, windowMs: 60_000 }, // public lookups (universities)
  webhook: { limit: 100, windowMs: 60_000 }, // provider webhooks (signature is the real gate)
  cron: { limit: 10, windowMs: 60_000 }, // Vercel Cron (secret-gated)
  // Global (NOT per-IP) ceiling on failed static-secret authentications, for
  // routes whose only gate is a shared key. Per-IP limits can't bound key
  // guessing on their own — an attacker with a botnet or a spoofable proxy
  // header simply gets a new bucket — so failures are also counted against one
  // shared bucket per route. A legitimate consumer sends the right key and
  // never touches this.
  authFailure: { limit: 20, windowMs: 60_000 },
} as const

// key should already be scoped per-route (e.g. `${ip}:waitlist`) so one
// endpoint's limit doesn't share budget with another.
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now()
  let bucket = buckets.get(key)

  if (!bucket || now > bucket.resetAt) {
    if (buckets.size >= MAX_BUCKETS) pruneExpired(now)
    bucket = { count: 0, resetAt: now + windowMs }
    buckets.set(key, bucket)
  }

  bucket.count += 1
  return {
    allowed: bucket.count <= limit,
    limit,
    remaining: Math.max(0, limit - bucket.count),
    retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
  }
}

function pruneExpired(now: number) {
  const expiredKeys: string[] = []
  buckets.forEach((bucket, key) => {
    if (now > bucket.resetAt) expiredKeys.push(key)
  })
  for (const key of expiredKeys) buckets.delete(key)
}

// Standard client-IP extraction for a Vercel/Next.js deployment. Never
// throws; falls back to a constant key (still rate-limited, just shared)
// if the proxy headers are absent, e.g. in local dev.
//
// ORDER MATTERS, and it is a security property, not a style choice.
// `x-forwarded-for` is a client-settable header: anything a caller sends is
// preserved ahead of what an intermediary appends, so trusting its first entry
// lets an attacker mint a fresh rate-limit bucket per request just by rotating
// the header — the limiter then bounds nothing. `x-vercel-forwarded-for` and
// `x-real-ip` are written by the platform edge and overwrite whatever the
// client sent, so they are the trustworthy sources and are checked first.
// x-forwarded-for stays only as a last-resort fallback for non-Vercel hosting.
export function getClientIp(req: Request): string {
  const trusted =
    req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-real-ip")
  if (trusted) return trusted.split(",")[0].trim()

  const forwardedFor = req.headers.get("x-forwarded-for")
  if (forwardedFor) return forwardedFor.split(",")[0].trim()
  return "unknown"
}

// Standard 429 response, matching the `{ error: string }` shape used
// across the rest of the API, plus Retry-After / X-RateLimit-* headers.
export function rateLimitResponse(result: RateLimitResult) {
  return NextResponse.json(
    { error: "Too many requests. Please slow down and try again shortly." },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": String(result.remaining),
        // A 429 is per-caller state; a shared cache must never replay it to
        // someone else (or keep serving it after the window resets).
        "Cache-Control": "no-store, private",
      },
    }
  )
}
