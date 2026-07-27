import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/rate-limit"
import { isExamType, planImport } from "@/lib/import-marks"
import { loadActiveScale } from "@/lib/marks-import-server"

// POST /api/marks/import/commit — writes the plan.
//
// This re-runs planImport on the RAW CSV rather than accepting parsed rows from
// the client. Two reasons, both load-bearing: trusting the client's rows would
// let anything be written regardless of what the student actually approved, and
// it would let the preview and the commit drift apart over time.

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

  // Subjects are read scoped to this user, so a row can only ever resolve to a
  // subject they own — the import cannot reach another account's data.
  const [subjects, scale] = await Promise.all([
    prisma.subject.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        code: true,
        creditHours: true,
        semesterId: true,
      },
    }),
    loadActiveScale(userId),
  ])

  const plan = planImport(parsed.data.csv, subjects, scale)
  const valid = plan.rows.filter((r) => r.ok)
  if (valid.length === 0) {
    return NextResponse.json({
      ok: false,
      message: plan.headerError ?? "Nothing valid to import.",
      imported: 0,
      skipped: plan.rows.length,
    })
  }

  const subjectById = new Map(subjects.map((s) => [s.id, s]))
  let imported = 0

  for (const entry of valid) {
    if (!entry.ok) continue
    const row = entry.row

    if (row.kind === "assessment") {
      const when = row.when ? new Date(row.when) : null
      const dated =
        when === null || Number.isNaN(when.getTime())
          ? {}
          : isExamType(row.type)
            ? { scheduledAt: when }
            : { dueAt: when }

      // Appended, not upserted. There is no natural key for "the same
      // assessment" — two quizzes can share a title — so importing twice
      // duplicates rather than silently overwriting a mark the student edited.
      await prisma.assessment.create({
        data: {
          userId,
          subjectId: row.subjectId,
          title: row.title,
          type: row.type,
          category: row.category,
          maxMarks: row.maxMarks,
          marksObtained: row.marksObtained,
          ...dated,
        },
      })
      imported++
      continue
    }

    // Grades DO have a natural key — one published result per subject — so
    // they upsert. creditsSnapshot is refreshed from the subject on create only.
    const subject = subjectById.get(row.subjectId)
    await prisma.subjectResult.upsert({
      where: { subjectId: row.subjectId },
      create: {
        userId,
        subjectId: row.subjectId,
        semesterId: subject?.semesterId ?? null,
        scaleId: scale.id,
        gradeLetter: row.gradeLetter,
        gradeValue: row.gradeValue,
        creditsSnapshot: subject?.creditHours ?? 0,
        countsTowardGpa: true,
      },
      update: {
        scaleId: scale.id,
        gradeLetter: row.gradeLetter,
        gradeValue: row.gradeValue,
      },
    })
    imported++
  }

  return NextResponse.json({
    ok: true,
    mode: plan.mode,
    imported,
    skipped: plan.rows.length - valid.length,
  })
}
