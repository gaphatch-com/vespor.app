import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

const id = z.string().min(1).max(100)
const named = z.object({ id, name: z.string().min(1).max(120) }).strict()
const ids = z.array(id).max(2000)

// .strict() rejects any field not listed here.
const Board = z
  .object({
    lists: z.array(named).max(100),
    sections: z.record(id, z.array(named).max(100)),
    place: z.record(
      id,
      z
        .object({
          list: id,
          section: id.optional(),
          parent: id.optional(),
        })
        .strict()
    ),
    repeat: z.record(id, z.enum(["daily", "weekly", "monthly"])),
    sort: z.record(id, z.enum(["order", "date", "starred", "title"])),
    hidden: ids,
    starred: ids,
    front: ids,
    folded: z.boolean(),
    closed: z.boolean(),
    tables: z
      .array(
        z
          .object({
            id,
            name: z.string().max(120),
            columns: z.array(z.string().max(120)).min(1).max(12),
            rows: z.array(z.array(z.string().max(500)).max(12)).max(60),
          })
          .strict()
      )
      .max(30)
      .default([]),
  })
  .strict()

const MAX_BYTES = 200_000

async function guard(kind: "read" | "write") {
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
    `${userId}:task-board:${kind}`,
    RATE_LIMITS[kind].limit,
    RATE_LIMITS[kind].windowMs
  )
  return limit.allowed ? userId : rateLimitResponse(limit)
}

// GET /api/task-board — the student's task lists; null before the first save.
export async function GET() {
  const userId = await guard("read")
  if (typeof userId !== "string") return userId
  const row = await prisma.taskBoard.findUnique({
    where: { userId },
    select: { data: true },
  })
  return NextResponse.json({ data: row?.data ?? null })
}

// PUT /api/task-board — replace the whole document. The last save wins.
export async function PUT(req: Request) {
  const userId = await guard("write")
  if (typeof userId !== "string") return userId
  const text = await req.text()
  if (text.length > MAX_BYTES) {
    return NextResponse.json({ error: "Too large" }, { status: 413 })
  }
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = Board.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  await prisma.taskBoard.upsert({
    where: { userId },
    update: { data: parsed.data },
    create: { userId, data: parsed.data },
  })
  return NextResponse.json({ ok: true })
}
