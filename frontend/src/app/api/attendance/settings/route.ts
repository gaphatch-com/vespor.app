import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"

type Body = { subjectId?: string; minThreshold?: number }

// POST /api/attendance/settings — set the min attendance % for a subject.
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

  let body: Body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  if (!body.subjectId || typeof body.minThreshold !== "number") {
    return NextResponse.json(
      { error: "subjectId and minThreshold required" },
      { status: 400 }
    )
  }

  const subject = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId },
    select: { id: true },
  })
  if (!subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const threshold = Math.min(100, Math.max(0, body.minThreshold))

  const setting = await prisma.attendanceSetting.upsert({
    where: { subjectId: body.subjectId },
    update: { minThreshold: threshold },
    create: { userId, subjectId: body.subjectId, minThreshold: threshold },
  })
  return NextResponse.json(setting)
}
