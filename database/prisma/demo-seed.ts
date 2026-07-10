// Demo account seed — populates a rich, screenshot-ready account for demos.
// Run: npm run db:seed:demo  (uses .env.local for DATABASE_URL)
// Idempotent: wipes and rebuilds the demo user's data each run.
//
// The demo user is keyed by DEMO_EMAIL (default demo@scholr.app). Point its
// clerkId at a real Clerk user id (DEMO_CLERK_ID) so you can sign in as the demo.

import { PrismaClient, AttendanceStatus } from "@prisma/client"

const prisma = new PrismaClient()

const EMAIL = process.env.DEMO_EMAIL || "demo@scholr.app"
const CLERK_ID = process.env.DEMO_CLERK_ID || "demo_user"

const SUBJECTS = [
  { name: "Data Structures", code: "CS201", color: "#3525cd", mastery: 72 },
  { name: "Operating Systems", code: "CS202", color: "#9d4300", mastery: 64 },
  { name: "Database Systems", code: "CS203", color: "#005338", mastery: 81 },
  { name: "Computer Networks", code: "CS204", color: "#7c3aed", mastery: 55 },
  { name: "Discrete Math", code: "MA201", color: "#b91c1c", mastery: 90 },
]

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(0, 0, 0, 0)
  return d
}

async function main() {
  // 1. User + Pro subscription
  const user = await prisma.user.upsert({
    where: { email: EMAIL },
    update: { plan: "PRO" },
    create: {
      clerkId: CLERK_ID,
      email: EMAIL,
      name: "Demo Student",
      plan: "PRO",
    },
  })
  await prisma.subscription.upsert({
    where: { userId: user.id },
    update: { plan: "PRO", status: "ACTIVE" },
    create: { userId: user.id, plan: "PRO", status: "ACTIVE" },
  })

  // 2. Wipe prior demo data (idempotent)
  await prisma.$transaction([
    prisma.flashcard.deleteMany({ where: { deck: { userId: user.id } } }),
    prisma.flashcardDeck.deleteMany({ where: { userId: user.id } }),
    prisma.quizSession.deleteMany({ where: { userId: user.id } }),
    prisma.attendanceRecord.deleteMany({ where: { userId: user.id } }),
    prisma.attendanceSetting.deleteMany({ where: { userId: user.id } }),
    prisma.note.deleteMany({ where: { userId: user.id } }),
    prisma.task.deleteMany({ where: { userId: user.id } }),
    prisma.communityFile.deleteMany({ where: { uploaderId: user.id } }),
    prisma.subject.deleteMany({ where: { userId: user.id } }),
  ])

  // 3. Subjects + their content
  for (const s of SUBJECTS) {
    const subject = await prisma.subject.create({
      data: {
        userId: user.id,
        name: s.name,
        code: s.code,
        color: s.color,
        creditHours: 4,
        masteryScore: s.mastery,
      },
    })

    // 3 notes each (15 total)
    await prisma.note.createMany({
      data: [1, 2, 3].map((i) => ({
        userId: user.id,
        subjectId: subject.id,
        title: `${s.name} — Lecture ${i}`,
        content: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: `Key points from ${s.name} lecture ${i}.`,
                },
              ],
            },
          ],
        },
        tags: ["lecture"],
      })),
    })

    // 2 tasks each (10 total)
    await prisma.task.createMany({
      data: [
        {
          userId: user.id,
          subjectId: subject.id,
          title: `${s.name} assignment`,
          dueAt: daysAgo(-3),
          priority: "HIGH" as const,
        },
        {
          userId: user.id,
          subjectId: subject.id,
          title: `Revise ${s.name}`,
          dueAt: daysAgo(-7),
          priority: "MEDIUM" as const,
        },
      ],
    })

    // 30 attendance records each (~150 total), ~80% present
    await prisma.attendanceSetting.create({
      data: { userId: user.id, subjectId: subject.id, minThreshold: 75 },
    })
    const records = Array.from({ length: 30 }).map((_, i) => {
      const r = Math.random()
      const status: AttendanceStatus =
        r < 0.78 ? "PRESENT" : r < 0.88 ? "LATE" : "ABSENT"
      return {
        userId: user.id,
        subjectId: subject.id,
        status,
        date: daysAgo(i + 1),
      }
    })
    await prisma.attendanceRecord.createMany({ data: records })

    // 2 flashcard decks each (10 total) with cards
    for (const d of [1, 2]) {
      const deck = await prisma.flashcardDeck.create({
        data: {
          userId: user.id,
          subjectId: subject.id,
          title: `${s.name} deck ${d}`,
          cardCount: 3,
        },
      })
      await prisma.flashcard.createMany({
        data: [1, 2, 3].map((c) => ({
          deckId: deck.id,
          front: `${s.name} Q${c}?`,
          back: `${s.name} answer ${c}.`,
        })),
      })
    }

    // 2 quiz sessions each (10 total)
    await prisma.quizSession.createMany({
      data: [1, 2].map((q) => ({
        userId: user.id,
        subjectId: subject.id,
        score: 6 + q,
        total: 10,
        completedAt: daysAgo(q * 2),
      })),
    })
  }

  // 4. Community files (5)
  await prisma.communityFile.createMany({
    data: SUBJECTS.map((s, i) => ({
      uploaderId: user.id,
      title: `${s.name} full notes`,
      description: `Complete ${s.name} notes shared by the demo student.`,
      bucketPath: `community/${user.id}/demo-${i}.pdf`,
      size: BigInt(1_200_000),
      mimeType: "application/pdf",
      verified: i < 2,
      downloads: Math.floor(Math.random() * 200),
    })),
  })

  console.log(`✅ Demo account seeded: ${EMAIL} (${SUBJECTS.length} subjects)`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
