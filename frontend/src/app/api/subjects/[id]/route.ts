import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"

type Params = { params: { id: string } }

type SubjectBody = {
  name?: string
  code?: string | null
  color?: string | null
  creditHours?: number | null
}

// GET /api/subjects/[id] — fetch a single subject the current user owns.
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

  const subject = await prisma.subject.findFirst({
    where: { id: params.id, userId },
  })
  if (!subject) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json(subject)
}

// PUT /api/subjects/[id] — update a subject the current user owns.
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

  // Ownership check — a user can never edit another user's subject.
  const owned = await prisma.subject.findFirst({
    where: { id: params.id, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  let body: SubjectBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const subject = await prisma.subject.update({
    where: { id: params.id },
    data: {
      name: body.name?.trim() || undefined,
      code: body.code?.trim() ?? undefined,
      color: body.color ?? undefined,
      creditHours: body.creditHours ?? undefined,
    },
  })
  return NextResponse.json(subject)
}

// DELETE /api/subjects/[id] — delete a subject the current user owns.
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

  const owned = await prisma.subject.findFirst({
    where: { id: params.id, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  await prisma.subject.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
