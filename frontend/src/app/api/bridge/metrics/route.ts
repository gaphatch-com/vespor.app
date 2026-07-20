import { NextResponse } from "next/server"
import { serviceConfigured } from "@/lib/api-auth"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/rate-limit"
import { bridgeConfigured, isBridgeRequest } from "@/lib/bridge-auth"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

const PRO_PRICE_INR = 99 // keep in sync with loadSalesStats()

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
  // Same guard convention as the rest of the API: no DB, no work.
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  if (!bridgeConfigured()) {
    return NextResponse.json(
      { error: "Bridge not configured. Set BRIDGE_API_KEY." },
      { status: 503 }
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
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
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
    const [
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
    ] = await prisma.$transaction([
      prisma.user.count(),
      prisma.telegramAccount.count({ where: { verified: true } }),
      prisma.subject.count(),
      prisma.note.count(),
      prisma.task.count(),
      prisma.storageFile.count(),
      prisma.aiUsageLog.count(),
      prisma.waitlistEntry.count(),
      prisma.waitlistEntry.count({ where: { createdAt: { gte: dayAgo } } }),
      prisma.waitlistEntry.count({ where: { createdAt: { gte: weekAgo } } }),
      // status/plan only — never select email or any other personal field.
      prisma.subscription.findMany({ select: { status: true, plan: true } }),
    ])

    const activePro = subs.filter(
      (s) => s.plan === "PRO" && s.status === "ACTIVE"
    ).length
    const mrr = activePro * PRO_PRICE_INR

    data = {
      revenue: {
        mrr,
        arr: mrr * 12,
        activePro,
        trialing: subs.filter((s) => s.status === "TRIALING").length,
        pastDue: subs.filter((s) => s.status === "PAST_DUE").length,
        churned: subs.filter(
          (s) => s.status === "CANCELED" || s.status === "EXPIRED"
        ).length,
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
  } catch {
    return NextResponse.json(
      { error: "Metrics unavailable — upstream database error." },
      { status: 502, headers: { "Cache-Control": "no-store, private" } }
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
      headers: { "Cache-Control": "no-store, private" },
    }
  )
}
