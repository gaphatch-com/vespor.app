import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import {
  isExamType,
  planImport,
  MAX_CSV_BYTES,
  MAX_IMPORT_ROWS,
} from "@/features/marks/import-marks"
import { loadActiveScale } from "@/features/marks/marks-import-server"

// POST /api/marks/import/commit — writes the plan.
//
// This re-runs planImport on the RAW CSV rather than accepting parsed rows from
// the client. Two reasons, both load-bearing: trusting the client's rows would
// let anything be written regardless of what the student actually approved, and
// it would let the preview and the commit drift apart over time.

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

  // A partial import is worse than a refused one: the student approved a
  // preview, and half of it landing with no way to tell which half is exactly
  // the drift the server-side re-parse exists to prevent. So the write is one
  // transaction — all of it or none of it — which in turn means the row count
  // has to stay bounded.
  if (valid.length > MAX_IMPORT_ROWS) {
    return NextResponse.json(
      {
        ok: false,
        message: `That file has ${valid.length} valid rows; ${MAX_IMPORT_ROWS} is the limit for one import. Split it and run them in turn.`,
        imported: 0,
        skipped: plan.rows.length - valid.length,
      },
      { status: 400 }
    )
  }

  const subjectById = new Map(subjects.map((s) => [s.id, s]))

  const assessmentRows = valid.flatMap((e) => {
    if (!e.ok || e.row.kind !== "assessment") return []
    const row = e.row
    const when = row.when ? new Date(row.when) : null
    const dated =
      when === null || Number.isNaN(when.getTime())
        ? {}
        : isExamType(row.type)
          ? { scheduledAt: when }
          : { dueAt: when }
    return [
      {
        userId,
        subjectId: row.subjectId,
        title: row.title,
        type: row.type,
        category: row.category,
        maxMarks: row.maxMarks,
        marksObtained: row.marksObtained,
        ...dated,
      },
    ]
  })

  const gradeRows = valid.flatMap((e) =>
    e.ok && e.row.kind === "grade" ? [e.row] : []
  )

  await prisma.$transaction(
    async (tx) => {
      // Appended, not upserted. There is no natural key for "the same
      // assessment" — two quizzes can share a title — so importing twice
      // duplicates rather than silently overwriting a mark the student edited.
      if (assessmentRows.length > 0) {
        await tx.assessment.createMany({ data: assessmentRows })
      }

      // Grades DO have a natural key — one published result per subject — so
      // they upsert. creditsSnapshot is taken from the subject on create only,
      // never on update: a re-import must not rewrite the credits a published
      // GPA was computed from.
      for (const row of gradeRows) {
        const subject = subjectById.get(row.subjectId)
        await tx.subjectResult.upsert({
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
      }
    },
    // Prisma's 5s default is not enough for a few hundred upserts over the
    // pooler, and timing out mid-write is the failure this whole block exists
    // to avoid.
    { timeout: 30_000, maxWait: 10_000 }
  )

  const imported = assessmentRows.length + gradeRows.length

  return NextResponse.json({
    ok: true,
    mode: plan.mode,
    imported,
    skipped: plan.rows.length - valid.length,
  })
}
