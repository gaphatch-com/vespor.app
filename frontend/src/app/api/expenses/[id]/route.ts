import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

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

// .strict() rejects any field not listed here.
const ExpenseBody = z
  .object({
    amount: z.number().positive().max(10_000_000).optional(),
    category: z.enum(CATEGORIES).optional(),
    note: z.string().trim().max(300).nullable().optional(),
    date: z.string().trim().optional(),
  })
  .strict()

// PATCH /api/expenses/[id] — update an expense the current user owns.
export async function PATCH(req: Request, { params: routeParams }: Params) {
  const params = await routeParams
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

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.expense.updateMany({
    where: { id: params.id, userId },
    data: {
      amount: body.amount ?? undefined,
      category: body.category ?? undefined,
      note: body.note === undefined ? undefined : body.note?.trim() || null,
      ...(date ? { date } : {}),
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const expense = await prisma.expense.findUnique({ where: { id: params.id } })
  return NextResponse.json(expense)
}

// DELETE /api/expenses/[id]
export async function DELETE(_req: Request, { params: routeParams }: Params) {
  const params = await routeParams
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

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.expense.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
