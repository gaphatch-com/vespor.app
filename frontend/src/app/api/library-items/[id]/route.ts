import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

const STATUSES = ["WISHLIST", "BORROWED", "RETURNED", "LOST"] as const

// .strict() rejects any field not listed here.
const LibraryItemBody = z
  .object({
    title: z.string().trim().min(1).max(300).optional(),
    author: z.string().trim().max(300).nullable().optional(),
    library: z.string().trim().max(200).nullable().optional(),
    status: z.enum(STATUSES).optional(),
    borrowedDate: z.string().trim().nullable().optional(),
    dueDate: z.string().trim().nullable().optional(),
    returnedDate: z.string().trim().nullable().optional(),
    renewalCount: z.number().int().min(0).max(999).optional(),
    fineRatePerDay: z.number().min(0).max(1000).nullable().optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
    order: z.number().int().min(0).optional(),
  })
  .strict()

function parseNullableDate(value: string | null | undefined) {
  if (value === undefined) return undefined
  if (value === null || value === "") return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? "invalid" : parsed
}

// PATCH /api/library-items/[id] — edit, renew (send an extended dueDate +
// incremented renewalCount), or mark returned/lost.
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
    `${userId}:library-items:write`,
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
  const parsed = LibraryItemBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const body = parsed.data

  const borrowedDate = parseNullableDate(body.borrowedDate)
  const dueDate = parseNullableDate(body.dueDate)
  const returnedDate = parseNullableDate(body.returnedDate)
  if (borrowedDate === "invalid" || dueDate === "invalid" || returnedDate === "invalid") {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 })
  }

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.libraryItem.updateMany({
    where: { id: params.id, userId },
    data: {
      title: body.title?.trim() || undefined,
      author: body.author === undefined ? undefined : body.author?.trim() || null,
      library: body.library === undefined ? undefined : body.library?.trim() || null,
      status: body.status ?? undefined,
      borrowedDate,
      dueDate,
      returnedDate,
      renewalCount: body.renewalCount ?? undefined,
      fineRatePerDay:
        body.fineRatePerDay === undefined ? undefined : body.fineRatePerDay,
      notes: body.notes === undefined ? undefined : body.notes?.trim() || null,
      order: body.order ?? undefined,
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const row = await prisma.libraryItem.findUnique({ where: { id: params.id } })
  return NextResponse.json(row)
}

// DELETE /api/library-items/[id]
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
    `${userId}:library-items:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.libraryItem.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
