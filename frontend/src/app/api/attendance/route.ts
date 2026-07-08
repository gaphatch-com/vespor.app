import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import type { AttendanceStatus } from "@prisma/client"

// GET /api/attendance?subjectId=xxx — records for a subject + its threshold.
export async function GET(req: Request) {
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

  const subjectId = new URL(req.url).searchParams.get("subjectId")
  if (!subjectId) {
    return NextResponse.json({ error: "subjectId required" }, { status: 400 })
  }

  const [records, setting] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: { userId, subjectId },
      orderBy: { date: "desc" },
    }),
    prisma.attendanceSetting.findUnique({ where: { subjectId } }),
  ])

  return NextResponse.json(
    { records, threshold: setting?.minThreshold ?? 75 },
    { headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" } }
  )
}

type MarkBody = {
  subjectId?: string
  status?: AttendanceStatus
  date?: string // yyyy-mm-dd
  note?: string | null
}

// POST /api/attendance — mark attendance for a day (one record per subject+date).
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

  let body: MarkBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  if (!body.subjectId || !body.status) {
    return NextResponse.json(
      { error: "subjectId and status required" },
      { status: 400 }
    )
  }

  // Ownership: the subject must belong to the current user.
  const subject = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId },
    select: { id: true },
  })
  if (!subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const date = new Date(body.date ?? new Date().toISOString().slice(0, 10))

  // One record per subject+date — update if it already exists.
  const existing = await prisma.attendanceRecord.findFirst({
    where: { userId, subjectId: body.subjectId, date },
    select: { id: true },
  })

  const record = existing
    ? await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: { status: body.status, note: body.note ?? null },
      })
    : await prisma.attendanceRecord.create({
        data: {
          userId,
          subjectId: body.subjectId,
          status: body.status,
          date,
          note: body.note ?? null,
        },
      })

  return NextResponse.json(record, { status: existing ? 200 : 201 })
}
