import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"
import { bucketExpenses, totalsByCategory, grandTotal } from "@/features/expenses/expenses"

// GET /api/expenses/summary?granularity=weekly|monthly — bucketed spend data
// for the charts on /expenses. Window is fixed (12 weeks / 6 months back)
// rather than user-configurable, to keep this cacheable and cheap.
export async function GET(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${userId}:expenses:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const url = new URL(req.url)
  const granularity =
    url.searchParams.get("granularity") === "monthly" ? "monthly" : "weekly"

  const since = new Date()
  if (granularity === "weekly") {
    since.setDate(since.getDate() - 12 * 7)
  } else {
    since.setMonth(since.getMonth() - 6)
  }

  const expenses = await prisma.expense.findMany({
    where: { userId, date: { gte: since } },
    orderBy: { date: "asc" },
    select: { amount: true, category: true, date: true },
  })

  const rows = expenses.map((e) => ({
    amount: e.amount,
    category: e.category,
    date: e.date.toISOString(),
  }))

  return NextResponse.json(
    {
      granularity,
      buckets: bucketExpenses(rows, granularity),
      totalsByCategory: totalsByCategory(rows),
      grandTotal: grandTotal(rows),
      count: rows.length,
    },
    { headers: { "Cache-Control": "private, max-age=30" } }
  )
}
