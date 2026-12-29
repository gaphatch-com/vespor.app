import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { gpa, gradedCredits, summarizeMarks } from "@/features/marks/marks"

// GET /api/marks — everything the /marks page renders, in one round-trip:
// every subject with its assessments, its derived internal/external columns,
// its published result, and the CGPA across all of them.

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
    `${userId}:marks:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const subjects = await prisma.subject.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      code: true,
      color: true,
      creditHours: true,
      internalMaxMarks: true,
      externalMaxMarks: true,
      assessments: {
        orderBy: [
          { scheduledAt: "asc" },
          { dueAt: "asc" },
          { createdAt: "asc" },
        ],
      },
      result: true,
    },
  })

  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { gradeScaleId: true },
  })

  const rows = subjects.map((s) => {
    const assessments = s.assessments.map((a) => ({
      id: a.id,
      title: a.title,
      type: a.type,
      category: a.category,
      maxMarks: Number(a.maxMarks),
      marksObtained: a.marksObtained === null ? null : Number(a.marksObtained),
      scheduledAt: a.scheduledAt,
      dueAt: a.dueAt,
    }))

    return {
      subject: {
        id: s.id,
        name: s.name,
        code: s.code,
        color: s.color,
        creditHours: s.creditHours,
        internalMaxMarks: s.internalMaxMarks,
        externalMaxMarks: s.externalMaxMarks,
      },
      assessments,
      ...summarizeMarks(assessments, s.internalMaxMarks, s.externalMaxMarks),
      result: s.result
        ? {
            id: s.result.id,
            gradeLetter: s.result.gradeLetter,
            gradeValue:
              s.result.gradeValue === null ? null : Number(s.result.gradeValue),
            creditsSnapshot: Number(s.result.creditsSnapshot),
            countsTowardGpa: s.result.countsTowardGpa,
            scaleId: s.result.scaleId,
          }
        : null,
    }
  })

  const results = rows
    .map((r) => r.result)
    .filter((r): r is NonNullable<typeof r> => r !== null)

  return NextResponse.json(
    {
      subjects: rows,
      cgpa: gpa(results),
      gradedCredits: gradedCredits(results),
      // Profile default for not-yet-graded subjects. Each SubjectResult keeps
      // its own scaleId snapshot — cards must not all render against one scale
      // (BUG-033).
      gradeScaleId: profile?.gradeScaleId ?? null,
    },
    {
      headers: {
        "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
      },
    }
  )
}
