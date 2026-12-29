import { createPrismaClient } from "../client"

const prisma = createPrismaClient()

// Colleges are deliberately NOT seeded. Vespor is for students at any college,
// and a curated list of 65 Indian universities quietly told everyone else the
// app was not built for them: it forced a wrong pick, or a free-text entry the
// server then threw away. Rows are now created on demand from what the student
// types during onboarding (see frontend/src/app/api/onboarding/complete).

const gradeScales: {
  key: string
  name: string
  kind: "POINTS" | "GPA" | "PERCENTAGE" | "CLASSIFICATION"
  maxValue: number
  regionHint: string | null
  inverted?: boolean
  entries: {
    letter: string
    value: number
    minPercent?: number
    maxPercent?: number
    isFailing?: boolean
  }[]
}[] = [
  {
    key: "10-point",
    name: "10-point (India)",
    kind: "POINTS",
    maxValue: 10,
    regionHint: "IN",
    entries: [
      { letter: "O", value: 10, minPercent: 90, maxPercent: 100 },
      { letter: "A+", value: 9, minPercent: 80, maxPercent: 90 },
      { letter: "A", value: 8, minPercent: 70, maxPercent: 80 },
      { letter: "B+", value: 7, minPercent: 60, maxPercent: 70 },
      { letter: "B", value: 6, minPercent: 55, maxPercent: 60 },
      { letter: "C", value: 5, minPercent: 50, maxPercent: 55 },
      { letter: "P", value: 4, minPercent: 40, maxPercent: 50 },
      { letter: "F", value: 0, minPercent: 0, maxPercent: 40, isFailing: true },
    ],
  },
  {
    key: "gpa-4",
    name: "4.0 GPA (US)",
    kind: "GPA",
    maxValue: 4,
    regionHint: "US",
    entries: [
      { letter: "A", value: 4.0, minPercent: 93, maxPercent: 100 },
      { letter: "A-", value: 3.7, minPercent: 90, maxPercent: 93 },
      { letter: "B+", value: 3.3, minPercent: 87, maxPercent: 90 },
      { letter: "B", value: 3.0, minPercent: 83, maxPercent: 87 },
      { letter: "B-", value: 2.7, minPercent: 80, maxPercent: 83 },
      { letter: "C+", value: 2.3, minPercent: 77, maxPercent: 80 },
      { letter: "C", value: 2.0, minPercent: 73, maxPercent: 77 },
      { letter: "C-", value: 1.7, minPercent: 70, maxPercent: 73 },
      { letter: "D+", value: 1.3, minPercent: 67, maxPercent: 70 },
      { letter: "D", value: 1.0, minPercent: 60, maxPercent: 67 },
      { letter: "F", value: 0, minPercent: 0, maxPercent: 60, isFailing: true },
    ],
  },
  {
    // No nationally published percentage bands — each institution sets its own,
    // so this scale suggests nothing and the student picks the letter.
    key: "gpa-43",
    name: "4.3 GPA (Canada)",
    kind: "GPA",
    maxValue: 4.3,
    regionHint: "CA",
    entries: [
      { letter: "A+", value: 4.3 },
      { letter: "A", value: 4.0 },
      { letter: "A-", value: 3.7 },
      { letter: "B+", value: 3.3 },
      { letter: "B", value: 3.0 },
      { letter: "B-", value: 2.7 },
      { letter: "C+", value: 2.3 },
      { letter: "C", value: 2.0 },
      { letter: "C-", value: 1.7 },
      { letter: "D", value: 1.0 },
      { letter: "F", value: 0, isFailing: true },
    ],
  },
  {
    // Inverted: 1.0 is the best grade and 5.0 is a fail. Only presentation
    // changes — the credit-weighted average works the same either way.
    key: "german",
    name: "5-point (Germany)",
    kind: "POINTS",
    maxValue: 5,
    regionHint: "DE",
    inverted: true,
    entries: [
      { letter: "1.0", value: 1.0 },
      { letter: "1.3", value: 1.3 },
      { letter: "1.7", value: 1.7 },
      { letter: "2.0", value: 2.0 },
      { letter: "2.3", value: 2.3 },
      { letter: "2.7", value: 2.7 },
      { letter: "3.0", value: 3.0 },
      { letter: "3.3", value: 3.3 },
      { letter: "3.7", value: 3.7 },
      { letter: "4.0", value: 4.0 },
      { letter: "5.0", value: 5.0, isFailing: true },
    ],
  },
  {
    key: "uk",
    name: "Honours classification (UK)",
    kind: "CLASSIFICATION",
    maxValue: 100,
    regionHint: "GB",
    entries: [
      { letter: "First", value: 75 },
      { letter: "2:1", value: 65 },
      { letter: "2:2", value: 55 },
      { letter: "Third", value: 45 },
      { letter: "Fail", value: 20, isFailing: true },
    ],
  },
  {
    // The escape hatch: the grade *is* the percentage, no letters involved.
    key: "percentage",
    name: "Percentage",
    kind: "PERCENTAGE",
    maxValue: 100,
    regionHint: null,
    entries: [],
  },
]

async function main() {
  console.log("🌱 Seeding grade scales…")
  for (const s of gradeScales) {
    const scale = await prisma.gradeScale.upsert({
      where: { key: s.key },
      update: {
        name: s.name,
        kind: s.kind,
        maxValue: s.maxValue,
        regionHint: s.regionHint,
        inverted: s.inverted ?? false,
        isSystem: true,
      },
      create: {
        key: s.key,
        name: s.name,
        kind: s.kind,
        maxValue: s.maxValue,
        regionHint: s.regionHint,
        inverted: s.inverted ?? false,
        isSystem: true,
      },
    })

    // Entries are replaced wholesale rather than merged: a letter removed from
    // the definition above must disappear from the database too, and results
    // already recorded keep their own snapshotted gradeValue regardless.
    await prisma.gradeScaleEntry.deleteMany({ where: { scaleId: scale.id } })
    if (s.entries.length > 0) {
      await prisma.gradeScaleEntry.createMany({
        data: s.entries.map((e, i) => ({
          scaleId: scale.id,
          letter: e.letter,
          value: e.value,
          minPercent: e.minPercent ?? null,
          maxPercent: e.maxPercent ?? null,
          isFailing: e.isFailing ?? false,
          sort: i,
        })),
      })
    }
  }
  const scaleCount = await prisma.gradeScale.count({
    where: { isSystem: true },
  })
  console.log(`✅ System grade scales in DB: ${scaleCount}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
