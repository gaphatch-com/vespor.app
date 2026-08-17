import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// Terms. `labelType` exists because "semester" is not universal — trimesters,
// quarters, terms and full years are all normal somewhere, and the app should
// use the student's own word for it.

const LABEL_TYPES = [
  "semester",
  "trimester",
  "quarter",
  "term",
  "year",
] as const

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
    `${userId}:semesters:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const semesters = await prisma.semester.findMany({
    where: { userId },
    orderBy: [{ number: "desc" }],
  })
  return NextResponse.json(semesters, {
    headers: {
      "Cache-Control": "private, max-age=60, stale-while-revalidate=300",
    },
  })
}

// .strict() rejects any field not listed here.
const SemesterBody = z
  .object({
    name: z.string().trim().min(1).max(100),
    number: z.number().int().min(1).max(20),
    labelType: z.enum(LABEL_TYPES).default("semester"),
    startDate: z.string().trim().max(30),
    endDate: z.string().trim().max(30),
  })
  .strict()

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
    `${userId}:semesters:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = SemesterBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  const startDate = new Date(body.startDate)
  const endDate = new Date(body.endDate)
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return NextResponse.json({ error: "Invalid dates" }, { status: 400 })
  }
  if (endDate <= startDate) {
    return NextResponse.json(
      { error: "The end date must come after the start date" },
      { status: 400 }
    )
  }

  const semester = await prisma.semester.create({
    data: {
      userId,
      name: body.name,
      number: body.number,
      labelType: body.labelType,
      startDate,
      endDate,
    },
  })
  return NextResponse.json(semester, { status: 201 })
}
