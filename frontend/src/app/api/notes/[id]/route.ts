import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import type { Prisma } from "@prisma/client"

type Params = { params: { id: string } }

async function ownedNoteId(id: string, userId: string) {
  const note = await prisma.note.findFirst({
    where: { id, userId },
    select: { id: true },
  })
  return note?.id ?? null
}

// GET /api/notes/[id] — full note (content included).
export async function GET(_req: Request, { params }: Params) {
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

  const note = await prisma.note.findFirst({ where: { id: params.id, userId } })
  if (!note) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json(note)
}

type NoteBody = {
  title?: string
  content?: unknown
  pinned?: boolean
  tags?: string[]
  subjectId?: string | null
}

// PUT /api/notes/[id] — update (used by autosave).
export async function PUT(req: Request, { params }: Params) {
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
  if (!(await ownedNoteId(params.id, userId))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  let body: NoteBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const note = await prisma.note.update({
    where: { id: params.id },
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
  return NextResponse.json(note)
}

// DELETE /api/notes/[id]
export async function DELETE(_req: Request, { params }: Params) {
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
  if (!(await ownedNoteId(params.id, userId))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  await prisma.note.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
