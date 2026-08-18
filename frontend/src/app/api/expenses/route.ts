import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

const CATEGORIES = [
  "FOOD",
  "TRANSPORT",
  "RENT",
  "BOOKS_SUPPLIES",
  "SUBSCRIPTIONS",
  "ENTERTAINMENT",
  "HEALTH",
  "OTHER",
] as const

// GET /api/expenses?from=YYYY-MM-DD&to=YYYY-MM-DD — the current user's spend
// entries, most recent first. from/to are both optional and inclusive.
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
  const from = url.searchParams.get("from")
  const to = url.searchParams.get("to")

  const date: { gte?: Date; lte?: Date } = {}
  if (from) {
    const parsed = new Date(from)
    if (!Number.isNaN(parsed.getTime())) date.gte = parsed
  }
  if (to) {
    const parsed = new Date(to)
    if (!Number.isNaN(parsed.getTime())) date.lte = parsed
  }

  const expenses = await prisma.expense.findMany({
    where: {
      userId,
      ...(date.gte || date.lte ? { date } : {}),
    },
    orderBy: { date: "desc" },
    take: 500,
  })
  return NextResponse.json(expenses)
}

// .strict() rejects any field not listed here.
const ExpenseBody = z
  .object({
    amount: z.number().positive().max(10_000_000),
    category: z.enum(CATEGORIES).optional(),
    note: z.string().trim().max(300).optional(),
    date: z.string().trim().optional(), // ISO date; defaults to today
  })
  .strict()

// POST /api/expenses — log a spend entry.
export async function POST(req: Request) {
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
    `${userId}:expenses:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = ExpenseBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const body = parsed.data

  let date: Date | undefined
  if (body.date) {
    date = new Date(body.date)
    if (Number.isNaN(date.getTime())) {
      return NextResponse.json({ error: "Invalid date" }, { status: 400 })
    }
  }

  const expense = await prisma.expense.create({
    data: {
      userId,
      amount: body.amount,
      category: body.category ?? "OTHER",
      note: body.note?.trim() || null,
      ...(date ? { date } : {}),
    },
  })
  return NextResponse.json(expense, { status: 201 })
}
