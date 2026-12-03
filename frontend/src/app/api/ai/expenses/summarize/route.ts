import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { aiConfigured, generateJson } from "@/lib/ai/client"
import {
  checkAiLimit,
  checkGlobalAiBudget,
  logAiUsage,
  recordAiTokens,
} from "@/lib/ai/ai-rate-limit"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"
import { bucketExpenses, totalsByCategory, grandTotal } from "@/features/expenses/expenses"

// .strict() rejects any field not listed here.
const Body = z
  .object({
    granularity: z.enum(["weekly", "monthly"]).optional(),
  })
  .strict()

export type SpendSummary = {
  headline: string
  trend: string
  topCategories: { category: string; amount: number; note: string }[]
  tip: string
}

// POST /api/ai/expenses/summarize — plain-language read on where the
// student's money went, generated from their own bucketed expense data.
// Ephemeral (not stored) — same shape as /api/ai/explain.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  if (!aiConfigured()) {
    return NextResponse.json(
      { error: "AI isn't set up yet (missing key)." },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Per-minute burst guard, ahead of the (DB-backed) daily plan cap below.
  const burst = checkRateLimit(
    `${user.id}:ai:expenses-summarize`,
    RATE_LIMITS.ai.limit,
    RATE_LIMITS.ai.windowMs
  )
  if (!burst.allowed) return rateLimitResponse(burst)

  const limit = await checkAiLimit(user.id, user.plan)
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "You've used your 3 free AI generations today.",
        upgradeRequired: true,
      },
      { status: 429 }
    )
  }

  // Global token-budget cost guard (shared across all users).
  const budget = await checkGlobalAiBudget()
  if (!budget.allowed) {
    return NextResponse.json(
      { error: "AI is temporarily unavailable (usage cap reached)." },
      { status: 503 }
    )
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    raw = {}
  }
  const parsed = Body.safeParse(raw)
  const granularity = parsed.success && parsed.data.granularity === "monthly"
    ? "monthly"
    : "weekly"

  const since = new Date()
  if (granularity === "weekly") {
    since.setDate(since.getDate() - 12 * 7)
  } else {
    since.setMonth(since.getMonth() - 6)
  }

  const expenses = await prisma.expense.findMany({
    where: { userId: user.id, date: { gte: since } },
    orderBy: { date: "asc" },
    select: { amount: true, category: true, date: true },
  })

  if (expenses.length === 0) {
    return NextResponse.json(
      { error: "Log a few expenses first — nothing to summarize yet." },
      { status: 400 }
    )
  }

  const rows = expenses.map((e) => ({
    amount: e.amount,
    category: e.category,
    date: e.date.toISOString(),
  }))
  const buckets = bucketExpenses(rows, granularity)
  const byCategory = totalsByCategory(rows)
  const total = grandTotal(rows)

  // Log immediately (before the AI call) to prevent TOCTOU race conditions.
  const usage = await logAiUsage(user.id, "expenses-summarize", 0)
  if (!usage) {
    return NextResponse.json(
      { error: "Daily AI limit reached.", upgradeRequired: true },
      { status: 429 }
    )
  }

  let result
  try {
    result = await generateJson<SpendSummary>(
      "You are a blunt, encouraging money coach for Indian college students on tight budgets. Respond with ONLY valid JSON, no prose.",
      `Here is a student's spending, bucketed ${granularity === "weekly" ? "by ISO week" : "by month"}.
Amounts are in INR (₹). Data (JSON):
${JSON.stringify({ buckets, totalsByCategory: byCategory, grandTotal: total })}

Return JSON exactly:
{"headline":"one sentence, mentions the total and whether it went up or down vs the prior period","trend":"2-3 sentences on the ${granularity} pattern — spikes, dips, steady categories","topCategories":[{"category":"...","amount":number,"note":"one short observation"}],"tip":"one specific, realistic money-saving suggestion for a student, based on their actual top category"}
List topCategories in descending order of spend, top 3 max.`,
      1024
    )
  } catch {
    return NextResponse.json(
      { error: "AI generation failed. Please try again." },
      { status: 502 }
    )
  }

  // Backfill the real token count onto the reserved row for the budget cap.
  await recordAiTokens(usage.id, result.tokens)

  const data = result.data
  if (!data?.headline || !Array.isArray(data.topCategories)) {
    return NextResponse.json(
      { error: "Couldn't summarize that. Try again." },
      { status: 502 }
    )
  }

  return NextResponse.json({ summary: data, granularity })
}
