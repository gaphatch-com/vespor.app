import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import type { GradeScale } from "@/features/marks/grade-scales"

// GET /api/grade-scales — every scale this user can pick from: the seeded
// system scales plus any of their own. Prisma returns Decimal objects, which
// do not survive JSON in a usable form, so values are cast to numbers here.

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
    `${userId}:grade-scales:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const scales = await prisma.gradeScale.findMany({
    where: { OR: [{ isSystem: true }, { userId }] },
    orderBy: [{ isSystem: "desc" }, { name: "asc" }],
    include: { entries: { orderBy: { sort: "asc" } } },
  })

  const payload: GradeScale[] = scales.map((s) => ({
    id: s.id,
    key: s.key,
    name: s.name,
    kind: s.kind,
    maxValue: Number(s.maxValue),
    regionHint: s.regionHint,
    inverted: s.inverted,
    entries: s.entries.map((e) => ({
      letter: e.letter,
      value: Number(e.value),
      minPercent: e.minPercent === null ? null : Number(e.minPercent),
      maxPercent: e.maxPercent === null ? null : Number(e.maxPercent),
      isFailing: e.isFailing,
      sort: e.sort,
    })),
  }))

  return NextResponse.json(payload, {
    // Scales change about once a decade; the browser can hold them a while.
    headers: {
      "Cache-Control": "private, max-age=300, stale-while-revalidate=3600",
    },
  })
}
