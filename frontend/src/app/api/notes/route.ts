import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import type { Prisma } from "@prisma/client"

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

type NoteBody = {
  title?: string
  subjectId?: string | null
}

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

  let body: NoteBody = {}
  try {
    body = await req.json()
  } catch {
    // empty body is fine — create an untitled note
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
