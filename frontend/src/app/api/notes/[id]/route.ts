import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import type { Prisma } from "@prisma/client"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string }> }

// GET /api/notes/[id] — full note (content included).
export async function GET(_req: Request, { params: routeParams }: Params) {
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
    `${userId}:notes:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const note = await prisma.note.findFirst({ where: { id: params.id, userId } })
  if (!note) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json(note)
}

// .strict() rejects any field not listed here. `content` is TipTap's rich-doc
// JSON — its shape isn't schematized here, only capped so one save can't send
// an unbounded payload; deep validation stays with the editor's own model.
const NoteBody = z
  .object({
    title: z.string().trim().max(300).optional(),
    content: z.unknown().optional(),
    pinned: z.boolean().optional(),
    tags: z.array(z.string().trim().max(50)).max(20).optional(),
    subjectId: z.string().trim().max(100).nullable().optional(),
  })
  .strict()

const MAX_CONTENT_BYTES = 1_000_000 // 1 MB of rich-text JSON is generous

// PUT /api/notes/[id] — update (used by autosave).
export async function PUT(req: Request, { params: routeParams }: Params) {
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

  // Autosave fires on a 700ms debounce — needs more headroom than a typical
  // write endpoint, but still bounded.
  const limit = checkRateLimit(
    `${userId}:notes:write`,
    RATE_LIMITS.autosave.limit,
    RATE_LIMITS.autosave.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = NoteBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  if (
    body.content !== undefined &&
    JSON.stringify(body.content).length > MAX_CONTENT_BYTES
  ) {
    return NextResponse.json({ error: "Note is too large" }, { status: 413 })
  }

  if (body.subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: body.subjectId, userId },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
  }

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.note.updateMany({
    where: { id: params.id, userId },
    data: {
      title: body.title?.trim() || undefined,
      content:
        body.content !== undefined
          ? (body.content as Prisma.InputJsonValue)
          : undefined,
      pinned: body.pinned ?? undefined,
      tags: body.tags ?? undefined,
      subjectId:
        body.subjectId !== undefined ? body.subjectId || null : undefined,
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const note = await prisma.note.findFirst({
    where: { id: params.id, userId },
  })
  return NextResponse.json(note)
}

// DELETE /api/notes/[id]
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
    `${userId}:notes:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.note.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
