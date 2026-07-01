import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import type { TaskPriority } from "@prisma/client"

type Params = { params: { id: string } }

type TaskBody = {
  title?: string
  details?: string | null
  dueAt?: string | null
  priority?: TaskPriority
  subjectId?: string | null
  completed?: boolean
}

// PUT /api/tasks/[id] — update a task the current user owns (also used to toggle done).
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

  const owned = await prisma.task.findFirst({
    where: { id: params.id, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  let body: TaskBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const task = await prisma.task.update({
    where: { id: params.id },
    data: {
      title: body.title?.trim() || undefined,
      details:
        body.details !== undefined ? body.details?.trim() || null : undefined,
      dueAt:
        body.dueAt !== undefined
          ? body.dueAt
            ? new Date(body.dueAt)
            : null
          : undefined,
      priority: body.priority ?? undefined,
      subjectId:
        body.subjectId !== undefined ? body.subjectId || null : undefined,
      completed: body.completed ?? undefined,
    },
  })
  return NextResponse.json(task)
}

// DELETE /api/tasks/[id]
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

  const owned = await prisma.task.findFirst({
    where: { id: params.id, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  await prisma.task.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
