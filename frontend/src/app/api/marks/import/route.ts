import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { planImport, MAX_CSV_BYTES, MAX_IMPORT_ROWS } from "@/features/marks/import-marks"
import { loadActiveScale } from "@/features/marks/marks-import-server"

// POST /api/marks/import — PREVIEW ONLY. Parses, matches and validates the
// CSV and returns the plan. Writes nothing; the student approves the plan
// first, and /commit re-derives it from the same raw text.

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

  const plan = planImport(parsed.data.csv, subjects, scale)

  // Surface the cap here rather than only at commit, so the student learns the
  // file needs splitting before they approve it, not after.
  const validCount = plan.rows.filter((r) => r.ok).length

  return NextResponse.json({
    plan,
    maxRows: MAX_IMPORT_ROWS,
    tooManyRows: validCount > MAX_IMPORT_ROWS,
  })
}
