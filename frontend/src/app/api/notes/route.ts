import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { withIdempotency } from "@/lib/idempotency"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import type { Prisma } from "@prisma/client"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/notes — the current user's notes (pinned first, then recent).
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
    `${userId}:notes:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const notes = await prisma.note.findMany({
    where: { userId },
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      subjectId: true,
      title: true,
      pinned: true,
      tags: true,
      updatedAt: true,
    },
  })
  return NextResponse.json(notes, {
    headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" },
  })
}

// .strict() rejects any field not listed here.
const NoteBody = z
  .object({
    title: z.string().trim().max(300).optional(),
    subjectId: z.string().trim().max(100).nullable().optional(),
  })
  .strict()

// POST /api/notes — create a blank note.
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
    `${userId}:notes:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "notes:create", () =>
    createNote(req, userId)
  )
}

async function createNote(req: Request, userId: string) {
  let body: z.infer<typeof NoteBody> = {}
  try {
    const raw = await req.json()
    const parsed = NoteBody.safeParse(raw)
    // empty/invalid body is fine — create an untitled note (matches prior behavior)
    if (parsed.success) body = parsed.data
  } catch {
    // empty body is fine — create an untitled note
  }

  // Ownership: if linking to a subject, it must belong to the current user.
  if (body.subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: body.subjectId, userId },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
  }

  const note = await prisma.note.create({
    data: {
      userId,
      title: body.title?.trim() || "Untitled note",
      subjectId: body.subjectId || null,
      content: { type: "doc", content: [] } as Prisma.InputJsonValue,
    },
  })
  return NextResponse.json(note, { status: 201 })
}
