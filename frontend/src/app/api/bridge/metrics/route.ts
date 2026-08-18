import { NextResponse } from "next/server"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { bridgeConfigured, isBridgeRequest } from "@/lib/auth/bridge-auth"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

const PRO_PRICE_INR = 99 // keep in sync with loadSalesStats()

// Every response from this route carries revenue data or tells an attacker
// something about the key. None of it may sit in a shared cache or CDN.
const NO_STORE = { "Cache-Control": "no-store, private" } as const

/**
 * GET /api/bridge/metrics — the portfolio bridge.
 *
 * A read-only, aggregate-only feed of Vespor's numbers for an external
 * dashboard (apps.gaphatch.com). Server-to-server: authenticate with
 * `Authorization: Bearer $BRIDGE_API_KEY`.
 *
 * Deliberately returns NO personally identifiable information — counts and
 * money only, never emails or names. If the consuming dashboard ever needs
 * per-user rows, that should be a separate, more tightly scoped endpoint rather
 * than widening this one.
 */
export async function GET(req: Request) {
  // Guard on what this route actually needs — a database. It authenticates with
  // the bridge key, not Clerk, and reads through Prisma, not the Supabase JS
  // client, so gating on serviceConfigured() (Clerk + Supabase URL) would 503 a
  // perfectly healthy deployment and send the operator chasing the wrong env var.
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503, headers: NO_STORE }
    )
  }
  if (!bridgeConfigured()) {
    // Also covers a key too short to be safe — see MIN_KEY_LENGTH in bridge-auth.
    return NextResponse.json(
      { error: "Bridge not configured. Set a strong BRIDGE_API_KEY." },
      { status: 503, headers: NO_STORE }
    )
  }

  // Rate limit before auth so a wrong-key attacker can't hammer the comparison.
  const limit = checkRateLimit(
    `bridge:${getClientIp(req)}`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  if (!isBridgeRequest(req)) {
    // Per-IP limiting alone cannot bound key guessing (rotate the source, get a
    // fresh bucket), so failures also burn a global, IP-independent budget.
    // Correct callers never reach this line, so the shared bucket costs them
    // nothing — but a distributed brute force is capped at 20 guesses/minute
    // per instance no matter how many source addresses it comes from.
    const failures = checkRateLimit(
      "bridge:auth-failures",
      RATE_LIMITS.authFailure.limit,
      RATE_LIMITS.authFailure.windowMs
    )
    if (!failures.allowed) return rateLimitResponse(failures)

    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE }
    )
  }

  // NOTE: deliberately NOT reusing admin-stats' loaders here. Those wrap every
  // query in safe(0, …), so a transient DB failure silently becomes 0 — fine for
  // a dashboard tile, dangerous for a revenue feed (an external dashboard would
  // read "MRR ₹0" as real churn). Query directly and let errors surface as 502,
  // so the consumer sees "unavailable" instead of a fabricated zero.
  const now = Date.now()
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000)
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000)

  let data
  try {
    // $transaction (not Promise.all): these run sequentially on ONE pooled
    // connection. Firing them in parallel opened 11 connections at once and hit
    // Supabase's pooler ceiling (`EMAXCONNSESSION`, pool_size 15), which is what
    // made these counts intermittently fail.
    //
    // Interactive form (callback, not array) purely so the budget can be set:
    // eleven aggregates on one connection can outrun Prisma's 5s default as the
    // tables grow, and that timeout reaches the consumer as a 502 that looks
    // identical to a real outage. 20s is well inside the serverless limit.
    const {
      users,
      telegramLinked,
      subjects,
      notes,
      tasks,
      files,
      aiGenerations,
      waitlistTotal,
      waitlist24h,
      waitlist7d,
      subs,
    } = await prisma.$transaction(
      async (tx) => ({
        users: await tx.user.count(),
        telegramLinked: await tx.telegramAccount.count({
          where: { verified: true },
        }),
        subjects: await tx.subject.count(),
        notes: await tx.note.count(),
        tasks: await tx.task.count(),
        files: await tx.storageFile.count(),
        aiGenerations: await tx.aiUsageLog.count(),
        waitlistTotal: await tx.waitlistEntry.count(),
        waitlist24h: await tx.waitlistEntry.count({
          where: { createdAt: { gte: dayAgo } },
        }),
        waitlist7d: await tx.waitlistEntry.count({
          where: { createdAt: { gte: weekAgo } },
        }),
        // status/plan only — never select email or any other personal field.
        subs: await tx.subscription.findMany({
          select: { status: true, plan: true },
        }),
      }),
      { timeout: 20_000 }
    )

    // Every revenue counter is scoped to PRO. Counting a FREE-plan row as
    // "trialing" or "past due" would report pipeline revenue that cannot exist —
    // only PRO carries a price.
    const pro = subs.filter((s) => s.plan === "PRO")
    const countByStatus = (...statuses: string[]) =>
      pro.filter((s) => statuses.includes(s.status)).length

    const activePro = countByStatus("ACTIVE")
    const mrr = activePro * PRO_PRICE_INR

    data = {
      revenue: {
        mrr,
        arr: mrr * 12,
        activePro,
        trialing: countByStatus("TRIALING"),
        pastDue: countByStatus("PAST_DUE"),
        churned: countByStatus("CANCELED", "EXPIRED"),
        proPriceMonthly: PRO_PRICE_INR,
      },
      users: { total: users, telegramLinked },
      waitlist: {
        total: waitlistTotal,
        last24h: waitlist24h,
        last7d: waitlist7d,
      },
      usage: { subjects, notes, tasks, files, aiGenerations },
    }
  } catch (err) {
    // Log server-side so a 502 is diagnosable (transient pooler blip vs. schema
    // drift vs. timeout). The response body stays generic on purpose — an
    // unauthenticated caller can't reach here, but error text still shouldn't
    // carry query or connection-string detail off the server.
    console.error("[bridge/metrics] query failed:", err)
    return NextResponse.json(
      { error: "Metrics unavailable — upstream database error." },
      { status: 502, headers: NO_STORE }
    )
  }

  return NextResponse.json(
    {
      app: "vespor",
      generatedAt: new Date().toISOString(),
      currency: "INR",
      ...data,
    },
    {
      status: 200,
      // Private: this response carries revenue data — never let a shared cache
      // or CDN hold it.
      headers: NO_STORE,
    }
  )
}
