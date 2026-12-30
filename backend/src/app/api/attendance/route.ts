import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { cancelOnHolidays, holidayDays } from "@/lib/attendance/holidays"
import { withIdempotency } from "@/lib/idempotency"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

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

  const limit = checkRateLimit(
    `${userId}:attendance:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const subjectId = new URL(req.url).searchParams.get("subjectId")
  if (!subjectId || subjectId.length > 100) {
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
    {
      records: cancelOnHolidays(records, await holidayDays(userId)),
      threshold: setting?.minThreshold ?? 75,
    },
    {
      headers: {
        "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
      },
    }
  )
}

// .strict() rejects any field not listed here.
//
// `status: null` un-marks a session, which is different from marking it absent:
// an unmarked class counts toward neither side of the percentage.
// `sessionStatus: "CANCELLED"` says the class never happened at all.
const MarkBody = z
  .object({
    subjectId: z.string().trim().min(1).max(100),
    status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]).nullable(),
    sessionStatus: z.enum(["SCHEDULED", "HELD", "CANCELLED"]).optional(),
    date: z.string().trim().max(30).optional(), // yyyy-mm-dd
    // Which class. A subject can hold more than one on the same day — a
    // lecture and a lab is the ordinary case — so without this the server has
    // to guess which one is being marked. See the selection rule below.
    slotId: z.string().trim().min(1).max(100).nullable().optional(),
    note: z.string().trim().max(1000).nullable().optional(),
  })
  .strict()

// POST /api/attendance — mark one class on a day.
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
    `${userId}:attendance:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  return withIdempotency(req, userId, "attendance:mark", () =>
    markAttendance(req, userId)
  )
}

async function markAttendance(req: Request, userId: string) {
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = MarkBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "subjectId and status required" },
      { status: 400 }
    )
  }
  const body = parsed.data

  // Ownership: the subject must belong to the current user.
  const subject = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId },
    select: { id: true },
  })
  if (!subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const date = new Date(body.date ?? new Date().toISOString().slice(0, 10))

  // A slot names exactly one class, so verify it belongs to this user AND this
  // subject before trusting it to pick the row.
  if (body.slotId) {
    const slot = await prisma.classSlot.findFirst({
      where: { id: body.slotId, userId, subjectId: body.subjectId },
      select: { id: true },
    })
    if (!slot) {
      return NextResponse.json({ error: "Class not found" }, { status: 404 })
    }
  }

  // Which row does this mark belong to?
  //
  // A subject can hold several classes on one date. With an explicit slotId the
  // answer is exact. Without one — a manual "I attended today" with no
  // timetable behind it — pick the EARLIEST STILL-UNMARKED session, so pressing
  // the button twice on a lecture-and-lab day answers for both instead of
  // silently overwriting the same row. Ordering is explicit: an unordered
  // findFirst let Postgres choose, which made the second class unmarkable.
  const existing = body.slotId
    ? await prisma.attendanceRecord.findFirst({
        where: { userId, subjectId: body.subjectId, date, slotId: body.slotId },
        select: { id: true },
      })
    : ((await prisma.attendanceRecord.findFirst({
        where: { userId, subjectId: body.subjectId, date, status: null },
        orderBy: [{ startTime: "asc" }, { id: "asc" }],
        select: { id: true },
      })) ??
      // Everything today is already answered: re-marking should update the
      // first class, deterministically, rather than appending a phantom one.
      (await prisma.attendanceRecord.findFirst({
        where: { userId, subjectId: body.subjectId, date },
        orderBy: [{ startTime: "asc" }, { id: "asc" }],
        select: { id: true },
      })))

  const record = existing
    ? await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: {
          status: body.status,
          ...(body.sessionStatus ? { sessionStatus: body.sessionStatus } : {}),
          // markedAt tracks when the student answered, not when the row appeared
          // — a generated session is created days before anyone marks it.
          markedAt: body.status === null ? null : new Date(),
          note: body.note ?? null,
        },
      })
    : await prisma.attendanceRecord.create({
        data: {
          userId,
          subjectId: body.subjectId,
          slotId: body.slotId ?? null,
          status: body.status,
          sessionStatus: body.sessionStatus ?? "HELD",
          markedAt: body.status === null ? null : new Date(),
          date,
          note: body.note ?? null,
        },
      })

  return NextResponse.json(record, { status: existing ? 200 : 201 })
}
