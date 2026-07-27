import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/rate-limit"
import { planImport } from "@/lib/import-marks"
import { loadActiveScale } from "@/lib/marks-import-server"

// POST /api/marks/import — PREVIEW ONLY. Parses, matches and validates the
// CSV and returns the plan. Writes nothing; the student approves the plan
// first, and /commit re-derives it from the same raw text.

// A megabyte of CSV is ~20,000 rows of marks. Past that it is not a student's
// transcript, and parsing it would tie up the function for no good reason.
const MAX_CSV_BYTES = 1_000_000

const Body = z.object({ csv: z.string().max(MAX_CSV_BYTES) }).strict()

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
    `${userId}:marks:import`,
    RATE_LIMITS.upload.limit,
    RATE_LIMITS.upload.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = Body.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const [subjects, scale] = await Promise.all([
    prisma.subject.findMany({
      where: { userId },
      select: { id: true, name: true, code: true },
    }),
    loadActiveScale(userId),
  ])

  return NextResponse.json({
    plan: planImport(parsed.data.csv, subjects, scale),
  })
}
