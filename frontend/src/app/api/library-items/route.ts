import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

const STATUSES = ["WISHLIST", "BORROWED", "RETURNED", "LOST"] as const

// GET /api/library-items — the current user's library list (wishlist + borrowed + history).
export async function GET() {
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
    `${userId}:library-items:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const rows = await prisma.libraryItem.findMany({
    where: { userId },
    orderBy: { order: "asc" },
  })
  return NextResponse.json(rows)
}

// .strict() rejects any field not listed here.
const LibraryItemBody = z
  .object({
    title: z.string().trim().min(1).max(300),
    author: z.string().trim().max(300).optional(),
    library: z.string().trim().max(200).optional(),
    status: z.enum(STATUSES).optional(),
    borrowedDate: z.string().trim().optional(),
    dueDate: z.string().trim().optional(),
    fineRatePerDay: z.number().min(0).max(1000).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .strict()

// POST /api/library-items — add a book (to the wishlist or as already borrowed).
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

  let borrowedDate: Date | undefined
  let dueDate: Date | undefined
  if (body.borrowedDate) {
    borrowedDate = new Date(body.borrowedDate)
    if (Number.isNaN(borrowedDate.getTime())) {
      return NextResponse.json({ error: "Invalid borrowed date" }, { status: 400 })
    }
  }
  if (body.dueDate) {
    dueDate = new Date(body.dueDate)
    if (Number.isNaN(dueDate.getTime())) {
      return NextResponse.json({ error: "Invalid due date" }, { status: 400 })
    }
  }

  const status = body.status ?? "WISHLIST"
  const last = await prisma.libraryItem.findFirst({
    where: { userId, status },
    orderBy: { order: "desc" },
    select: { order: true },
  })

  const row = await prisma.libraryItem.create({
    data: {
      userId,
      title: body.title,
      author: body.author?.trim() || null,
      library: body.library?.trim() || null,
      status,
      borrowedDate: borrowedDate ?? null,
      dueDate: dueDate ?? null,
      fineRatePerDay: body.fineRatePerDay ?? null,
      notes: body.notes?.trim() || null,
      order: (last?.order ?? -1) + 1,
    },
  })
  return NextResponse.json(row, { status: 201 })
}
