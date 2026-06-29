import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"

// GET /api/subjects — list the current user's subjects (newest first).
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

  const subjects = await prisma.subject.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(subjects)
}

type SubjectBody = {
  name?: string
  code?: string | null
  color?: string | null
  creditHours?: number | null
}

// POST /api/subjects — create a subject for the current user.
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

  let body: SubjectBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const name = body.name?.trim()
  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 })
  }

  const subject = await prisma.subject.create({
    data: {
      userId,
      name,
      code: body.code?.trim() || null,
      color: body.color || null,
      creditHours: body.creditHours ?? null,
    },
  })
  return NextResponse.json(subject, { status: 201 })
}
