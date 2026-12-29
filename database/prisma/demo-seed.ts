// Demo account seed — populates a rich, screenshot-ready account for demos.
// Run: npm run db:seed:demo  (uses .env.local for DATABASE_URL)
// Idempotent: wipes and rebuilds the demo user's data each run.
//
// The demo user is keyed by DEMO_EMAIL (default demo@vespor.app). Point its
// clerkId at a real Clerk user id (DEMO_CLERK_ID) so you can sign in as the demo.
//
// Covers the iOS-parity models too. Without them the dashboard heatmap,
// /timetable and the subject-detail modules + cheat sheet render EMPTY on a
// "seeded" account, and demo screenshots quietly lie. Flashcard SRS state is
// seeded for a different reason: `dueDate: null` already counts as due, so
// unseeded cards surface as one flat pile of new cards rather than a real queue.

import {
  AttendanceStatus,
  CardDifficulty,
  DayOfWeek,
} from "@prisma/client"
import { createPrismaClient } from "../client"

// Simulator fixtures only mutate the dedicated loopback development database.
const simulator = process.argv.includes("--simulator")
if (simulator) {
  for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
    const url = new URL(process.env[key] ?? "")
    if (
      !["postgresql:", "postgres:"].includes(url.protocol) ||
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      url.pathname !== "/vespor_dev" ||
      url.search
    ) {
      throw new Error(`${key} must point to the local vespor_dev database`)
    }
  }
}

const prisma = createPrismaClient()

const EMAIL = simulator ? "dev@vespor.local" : process.env.DEMO_EMAIL || "demo@vespor.app"
const CLERK_ID = simulator ? "dev_bypass_user" : process.env.DEMO_CLERK_ID || "demo_user"

// Must match the API's HEATMAP_DAYS (frontend/src/app/api/study-sessions/route.ts)
// so the seeded activity fills the whole grid rather than part of it.
const HEATMAP_DAYS = 105

const SUBJECTS = [
  {
    name: "Data Structures",
    code: "CS201",
    color: "#3525cd",
    mastery: 72,
    modules: ["Arrays & strings", "Linked lists", "Trees & heaps", "Graphs"],
    formulas: [
      { title: "Binary heap height", latex: "h = \\lfloor \\log_2 n \\rfloor" },
      { title: "Master theorem", latex: "T(n) = aT\\!\\left(\\frac{n}{b}\\right) + f(n)" },
    ],
    slots: [
      { day: "MON" as const, startTime: "09:00", endTime: "10:00", room: "LT-1" },
      { day: "THU" as const, startTime: "11:00", endTime: "12:00", room: "LT-1" },
    ],
  },
  {
    name: "Operating Systems",
    code: "CS202",
    color: "#9d4300",
    mastery: 64,
    modules: ["Processes", "Scheduling", "Memory management", "File systems"],
    formulas: [
      { title: "Average turnaround", latex: "\\bar{T} = \\frac{1}{n}\\sum_{i=1}^{n} T_i" },
      { title: "Effective access time", latex: "EAT = (1-p)\\,t_m + p\\,t_f" },
    ],
    slots: [
      { day: "MON" as const, startTime: "10:00", endTime: "11:00", room: "LT-2" },
      { day: "WED" as const, startTime: "14:00", endTime: "15:00", room: "Lab-3" },
    ],
  },
  {
    name: "Database Systems",
    code: "CS203",
    color: "#005338",
    mastery: 81,
    modules: ["Relational model", "Normalisation", "Transactions", "Indexing"],
    formulas: [
      { title: "B+ tree order", latex: "n \\leq \\frac{B - p}{k + p}" },
      { title: "Selectivity", latex: "S = \\frac{|\\sigma_{\\theta}(R)|}{|R|}" },
    ],
    slots: [
      { day: "TUE" as const, startTime: "09:00", endTime: "10:00", room: "LT-3" },
      { day: "FRI" as const, startTime: "10:00", endTime: "11:00", room: "Lab-1" },
    ],
  },
  {
    name: "Computer Networks",
    code: "CS204",
    color: "#7c3aed",
    mastery: 55,
    modules: ["Physical layer", "Link layer", "Routing", "TCP & UDP"],
    formulas: [
      { title: "Shannon capacity", latex: "C = B \\log_2\\!\\left(1 + \\frac{S}{N}\\right)" },
      { title: "Window throughput", latex: "\\text{Throughput} = \\frac{W}{RTT}" },
    ],
    slots: [
      { day: "TUE" as const, startTime: "11:00", endTime: "12:00", room: "LT-4" },
      { day: "THU" as const, startTime: "14:00", endTime: "15:00", room: "Lab-2" },
    ],
  },
  {
    name: "Discrete Math",
    code: "MA201",
    color: "#b91c1c",
    mastery: 90,
    modules: ["Logic & proofs", "Combinatorics", "Graph theory", "Recurrences"],
    formulas: [
      { title: "Binomial coefficient", latex: "\\binom{n}{k} = \\frac{n!}{k!\\,(n-k)!}" },
      { title: "Inclusion–exclusion", latex: "|A \\cup B| = |A| + |B| - |A \\cap B|" },
    ],
    slots: [
      { day: "WED" as const, startTime: "09:00", endTime: "10:00", room: "LT-5" },
      { day: "FRI" as const, startTime: "14:00", endTime: "15:00", room: "LT-5" },
    ],
  },
]

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(0, 0, 0, 0)
  return d
}

/** Midday local, so heatmap day-bucketing can't drift across a timezone edge. */
function middayDaysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(12, 0, 0, 0)
  return d
}

async function main() {
  // 1. User + Pro subscription. `streak` is a plain column the dashboard reads
  // straight off the user (not derived), so it has to be set here or the
  // "Day streak" stat shows 0 next to a full heatmap.
  const user = await prisma.user.upsert({
    where: simulator ? { clerkId: CLERK_ID } : { email: EMAIL },
    update: { plan: "PRO", streak: 12, ...(simulator && { name: "Iram" }) },
    create: {
      clerkId: CLERK_ID,
      email: EMAIL,
      name: simulator ? "Iram" : "Demo Student",
      plan: "PRO",
      streak: 12,
    },
  })
  await prisma.subscription.upsert({
    where: { userId: user.id },
    update: { plan: "PRO", status: "ACTIVE" },
    create: { userId: user.id, plan: "PRO", status: "ACTIVE" },
  })

  // Student profile — drives the AI persona line, the community filter/badge and
  // the settings profile row. Without it the demo reads as a streamless account.
  const university = await prisma.university.findFirst({ where: { type: "IIT" } })
  await prisma.studentProfile.upsert({
    where: { userId: user.id },
    update: { stream: "ENGINEERING", branch: "Computer Science", year: 3 },
    create: {
      userId: user.id,
      universityId: university?.id,
      branch: "Computer Science",
      stream: "ENGINEERING",
      year: 3,
      batch: "2023-27",
      rollNumber: "CS23B1042",
    },
  })

  // 2. Wipe prior demo data (idempotent).
  // Modules/formulas/class slots cascade from Subject, and lessons from Module,
  // but delete them explicitly so this list stays a readable inventory of what
  // the demo owns. StudySession.subjectId is SetNull, so it would NOT be removed
  // by the subject delete — it must be cleared by userId or runs accumulate.
  await prisma.$transaction([
    prisma.flashcard.deleteMany({ where: { deck: { userId: user.id } } }),
    prisma.flashcardDeck.deleteMany({ where: { userId: user.id } }),
    prisma.quizSession.deleteMany({ where: { userId: user.id } }),
    prisma.attendanceRecord.deleteMany({ where: { userId: user.id } }),
    prisma.attendanceSetting.deleteMany({ where: { userId: user.id } }),
    prisma.note.deleteMany({ where: { userId: user.id } }),
    prisma.task.deleteMany({ where: { userId: user.id } }),
    prisma.communityFile.deleteMany({ where: { uploaderId: user.id } }),
    prisma.lesson.deleteMany({ where: { module: { userId: user.id } } }),
    prisma.module.deleteMany({ where: { userId: user.id } }),
    prisma.formula.deleteMany({ where: { userId: user.id } }),
    prisma.classSlot.deleteMany({ where: { userId: user.id } }),
    prisma.studySession.deleteMany({ where: { userId: user.id } }),
    prisma.streak.deleteMany({ where: { userId: user.id } }),
    prisma.subject.deleteMany({ where: { userId: user.id } }),
  ])

  const demoNow = new Date()
  const demoTimezone = "Asia/Kolkata"
  const demoWeekday = new Intl.DateTimeFormat("en-GB", { timeZone: demoTimezone, weekday: "short" })
    .format(demoNow).toUpperCase() as DayOfWeek
  const demoDate = new Date(`${new Intl.DateTimeFormat("sv-SE", { timeZone: demoTimezone }).format(demoNow)}T00:00:00Z`)
  const scale = simulator ? await prisma.gradeScale.findUnique({ where: { key: "10-point" } }) : null
  const semester = simulator ? await prisma.semester.upsert({
    where: { id: "vespor-local-demo-semester" },
    update: { startDate: daysAgo(60), endDate: daysAgo(-45) },
    create: {
      id: "vespor-local-demo-semester", userId: user.id, name: "Semester 5",
      number: 5, startDate: daysAgo(60), endDate: daysAgo(-45),
    },
  }) : null
  if (simulator) {
    await prisma.$transaction([
      prisma.scheduleBlock.deleteMany({ where: { userId: user.id } }),
      prisma.habit.deleteMany({ where: { userId: user.id } }),
      prisma.pyqPaper.deleteMany({ where: { userId: user.id } }),
      prisma.studentProfile.update({
        where: { userId: user.id },
        data: { timezone: demoTimezone, gradeScaleId: scale?.id },
      }),
    ])
    for (const [index, title] of ["Review flashcards", "Read lecture notes", "Plan tomorrow"].entries()) {
      await prisma.habit.create({
        data: {
          userId: user.id, title,
          logs: { create: Array.from({ length: 4 - index }, (_, day) => ({
            userId: user.id, date: new Date(demoDate.getTime() - day * 86_400_000),
          })) },
        },
      })
    }
  }

  // 3. Subjects + their content
  for (const [index, s] of SUBJECTS.entries()) {
    const subject = await prisma.subject.create({
      data: {
        userId: user.id,
        name: s.name,
        code: s.code,
        color: s.color,
        creditHours: 4,
        masteryScore: s.mastery,
        semesterId: semester?.id,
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
          dueAt: simulator && index < 3 ? middayDaysAgo(index === 0 ? 1 : 0) : daysAgo(-3),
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
      const r = simulator ? (i * 7 % 30) / [34, 31, 39, 26, 36][index] : Math.random()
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

    // Modules + lessons (subject detail). Lesson completion tracks mastery, so
    // complete a share of them roughly in line with the subject's mastery score.
    for (const [mi, title] of s.modules.entries()) {
      const lessonTitles = [1, 2, 3].map((l) => `${title} — part ${l}`)
      await prisma.module.create({
        data: {
          userId: user.id,
          subjectId: subject.id,
          title,
          order: mi,
          lessons: {
            create: lessonTitles.map((lt, li) => ({
              title: lt,
              order: li,
              // Deterministic, and roughly proportional to mastery.
              completed: (mi * 3 + li) / (s.modules.length * 3) < s.mastery / 100,
            })),
          },
        },
      })
    }

    // Formulas — the KaTeX cheat sheet on subject detail.
    await prisma.formula.createMany({
      data: s.formulas.map((f, i) => ({
        userId: user.id,
        subjectId: subject.id,
        title: f.title,
        latex: f.latex,
        order: i,
      })),
    })

    // Timetable slots (/timetable renders empty without these).
    await prisma.classSlot.createMany({
      data: s.slots.map((slot) => ({
        userId: user.id,
        subjectId: subject.id,
        day: slot.day as DayOfWeek,
        startTime: slot.startTime,
        endTime: slot.endTime,
        room: slot.room,
      })),
    })

    if (simulator && semester) {
      await prisma.assessment.createMany({
        data: [
          { userId: user.id, subjectId: subject.id, type: "QUIZ", title: "Quiz 1", maxMarks: 20, marksObtained: 14 + index },
          { userId: user.id, subjectId: subject.id, type: "MIDTERM", title: "Midterm exam", maxMarks: 50, scheduledAt: middayDaysAgo(-8 - index), syllabus: s.modules.slice(0, 2).join(", ") },
        ],
      })
      if (index < 3) {
        await prisma.subjectResult.create({
          data: {
            userId: user.id, subjectId: subject.id, semesterId: semester.id,
            scaleId: scale?.id, gradeLetter: index === 1 ? "B+" : "A",
            gradeValue: index === 1 ? 8 : 9, creditsSnapshot: 4, isFinal: true,
          },
        })
        if (!s.slots.some(slot => slot.day === demoWeekday)) {
          const slotTimes = [["11:00", "12:00"], ["17:00", "18:00"], ["19:00", "20:00"]][index]
          await prisma.classSlot.create({
            data: {
              userId: user.id, subjectId: subject.id, day: demoWeekday,
              startTime: slotTimes[0], endTime: slotTimes[1], room: `LH-${index + 1}`,
              effectiveFrom: demoDate, effectiveTo: demoDate,
            },
          })
        }
        await prisma.scheduleBlock.create({
          data: {
            userId: user.id, subjectId: subject.id, date: demoDate, label: `Review ${s.modules[0]}`,
            startTime: `${16 + index}:15`, endTime: `${16 + index}:45`, source: "MANUAL",
          },
        })
      }
      await prisma.pyqPaper.create({
        data: {
          userId: user.id, subjectId: subject.id, title: `${s.name} practice midterm`,
          year: new Date().getFullYear() - 1, examType: "MIDTERM",
          questions: {
            create: s.modules.slice(0, 2).map(topic => ({
              topic, question: `Explain the main ideas behind ${topic.toLowerCase()} and illustrate them with a worked example.`,
            })),
          },
        },
      })
    }

    // 2 flashcard decks each (10 total) with cards.
    // SRS state: /api/flashcards/review counts `dueDate: null` as due, so
    // unseeded cards all surface as one undifferentiated pile of new cards.
    // Give them real scheduling instead — card 1 overdue, card 2 due today,
    // card 3 scheduled ahead — so the queue looks like a used account.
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
          difficulty:
            c === 1
              ? CardDifficulty.HARD
              : c === 2
                ? CardDifficulty.MEDIUM
                : CardDifficulty.EASY,
          lastReviewed: daysAgo(c * 2),
          dueDate: c === 1 ? daysAgo(1) : c === 2 ? daysAgo(0) : daysAgo(-4),
          intervalDays: c === 3 ? 6 : c,
          ease: c === 1 ? 2.1 : c === 2 ? 2.5 : 2.8,
          reps: c === 1 ? 1 : c === 2 ? 3 : 5,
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

  // 4. Study sessions — the dashboard heatmap + "N min in 15 weeks" readout.
  // Spread across the full HEATMAP_DAYS window with lighter weekends and some
  // blank days, so the grid reads like a real term rather than a solid block.
  const subjectIds = (
    await prisma.subject.findMany({
      where: { userId: user.id },
      select: { id: true },
    })
  ).map((s) => s.id)

  const sessions: { userId: string; subjectId: string; minutes: number; date: Date }[] = []
  for (let d = HEATMAP_DAYS - 1; d >= 0; d--) {
    const date = middayDaysAgo(d)
    const dow = date.getDay()
    const skipChance = dow === 0 ? 0.55 : dow === 6 ? 0.4 : 0.18
    if (Math.random() < skipChance) continue
    const bursts = 1 + Math.floor(Math.random() * 3)
    for (let b = 0; b < bursts; b++) {
      sessions.push({
        userId: user.id,
        subjectId: subjectIds[Math.floor(Math.random() * subjectIds.length)],
        minutes: 20 + Math.floor(Math.random() * 70),
        date,
      })
    }
  }
  await prisma.studySession.createMany({ data: sessions })

  // Streak rows for the last `user.streak` days, kept consistent with the column.
  await prisma.streak.createMany({
    data: Array.from({ length: 12 }).map((_, i) => ({
      userId: user.id,
      date: daysAgo(i),
      maintained: true,
    })),
    skipDuplicates: true,
  })

  // 5. Community files (5)
  if (!simulator) await prisma.communityFile.createMany({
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

  const totalMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0)
  console.log(`✅ Demo account seeded: ${EMAIL}`)
  console.log(
    `   ${SUBJECTS.length} subjects · ${SUBJECTS.length * 4} modules · ${SUBJECTS.length * 12} lessons · ` +
      `${SUBJECTS.length * 2} formulas · ${await prisma.classSlot.count({ where: { userId: user.id } })} class slots`
  )
  console.log(
    `   ${sessions.length} study sessions (${totalMinutes} min over ${HEATMAP_DAYS} days) · ` +
      `${SUBJECTS.length * 2} decks / ${SUBJECTS.length * 6} cards (${SUBJECTS.length * 4} due now) · streak 12`
  )
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
