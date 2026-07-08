import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import type { TaskPriority } from "@prisma/client"

// GET /api/tasks — the current user's tasks (open first, then by due date).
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

  const tasks = await prisma.task.findMany({
    where: { userId },
    orderBy: [{ completed: "asc" }, { dueAt: "asc" }, { createdAt: "desc" }],
  })
  return NextResponse.json(tasks, {
    headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" },
  })
}

type TaskBody = {
  title?: string
  details?: string | null
  dueAt?: string | null
  priority?: TaskPriority
  subjectId?: string | null
}

// POST /api/tasks — create a task.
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

  let body: TaskBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const title = body.title?.trim()
  if (!title) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 })
  }

  const task = await prisma.task.create({
    data: {
      userId,
      title,
      details: body.details?.trim() || null,
      dueAt: body.dueAt ? new Date(body.dueAt) : null,
      priority: body.priority ?? "MEDIUM",
      subjectId: body.subjectId || null,
    },
  })
  return NextResponse.json(task, { status: 201 })
}
