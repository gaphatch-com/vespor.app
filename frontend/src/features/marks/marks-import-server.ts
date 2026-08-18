import { prisma } from "@/lib/prisma"
import type { GradeScale } from "@/features/marks/grade-scales"
import { defaultsForCountry } from "@/features/marks/grade-scales"

// Server-only helpers shared by the marks import preview and commit routes.
// Kept out of lib/import-marks.ts so that file stays pure and importable from
// the browser.

function toScale(s: {
  id: string
  key: string | null
  name: string
  kind: GradeScale["kind"]
  maxValue: unknown
  regionHint: string | null
  inverted: boolean
  entries: {
    letter: string
    value: unknown
    minPercent: unknown
    maxPercent: unknown
    isFailing: boolean
    sort: number
  }[]
}): GradeScale {
  return {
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
  }
}

/**
 * The scale a user's grades are read against: their explicit choice, else the
 * default for their country, else percentage. Resolving this server-side means
 * a client cannot smuggle in a different scale between preview and commit and
 * change what a letter is worth.
 */
export async function loadActiveScale(userId: string): Promise<GradeScale> {
  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { gradeScaleId: true, country: true },
  })

  const include = { entries: { orderBy: { sort: "asc" as const } } }

  if (profile?.gradeScaleId) {
    const chosen = await prisma.gradeScale.findFirst({
      where: {
        id: profile.gradeScaleId,
        OR: [{ isSystem: true }, { userId }],
      },
      include,
    })
    if (chosen) return toScale(chosen)
  }

  const key = defaultsForCountry(profile?.country).scaleKey
  const fallback =
    (await prisma.gradeScale.findFirst({ where: { key }, include })) ??
    (await prisma.gradeScale.findFirst({
      where: { key: "percentage" },
      include,
    }))

  if (fallback) return toScale(fallback)

  // The seed has not run. Degrade to a bare percentage scale rather than
  // throwing — the assessments path does not need entries at all.
  return {
    id: "percentage",
    key: "percentage",
    name: "Percentage",
    kind: "PERCENTAGE",
    maxValue: 100,
    regionHint: null,
    inverted: false,
    entries: [],
  }
}
