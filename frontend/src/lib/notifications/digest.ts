import { prisma } from "@/lib/prisma"
import {
  asDates,
  cancelOnHolidays,
  holidayDays,
} from "@/lib/attendance/holidays"
import type { DayOfWeek } from "@prisma/client"
import {
  countSessions,
  marginSentence,
  summarize,
} from "@/lib/attendance/bunk-calculator"
import {
  dateKey,
  frequencyLabel,
  isOutstandingOn,
  startOfWeek,
  type HabitLike,
} from "@/features/habits/habit-tracker"

// The daily briefing.
//
// One payload, rendered three ways (email, push, in-app) so the screen shows
// exactly what was sent. The hard rule throughout: a briefing is not a backlog.
// Everything below exists to decide what is worth interrupting someone for at
// seven in the morning, and to stay silent when the answer is "nothing".

export type DigestClass = {
  time: string | null
  subject: string
  room: string | null
}
export type DigestTask = {
  title: string
  subject: string | null
  dueAt: string
  overdue: boolean
}
export type DigestWarning = {
  subject: string
  percentage: number | null
  required: number | null
  sentence: string
  state: "caution" | "critical"
}
export type DigestExam = { title: string; subject: string; inDays: number }
export type DigestHabit = {
  title: string
  icon: string | null
  /** The cadence in words — "Daily", "Mon, Wed, Fri", "3x / week". */
  cadence: string
}

export type Digest = {
  date: string
  name: string | null
  classes: DigestClass[]
  tasks: DigestTask[]
  warnings: DigestWarning[]
  exams: DigestExam[]
  undoneHabits: DigestHabit[]
  unmarkedCount: number
  /** Nothing worth interrupting someone for. */
  isEmpty: boolean
  /** One line — the email subject and the push title. */
  headline: string
}

const DAY_BY_INDEX: DayOfWeek[] = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
]

const DAY_MS = 86_400_000
/** Tasks beyond this horizon are planning, not briefing. */
const TASK_HORIZON_DAYS = 2
/** An exam further out than this is not today's problem. */
const EXAM_HORIZON_DAYS = 7

// ── Scheduling ───────────────────────────────────────────────────────────────

/** The user's local hour, 0–23. An unknown timezone must not break the run. */
export function localHour(now: Date, timezone: string): number {
  try {
    return Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        hour: "2-digit",
        hour12: false,
      }).format(now)
    )
  } catch {
    return now.getUTCHours()
  }
}

/** The user's local YYYY-MM-DD. en-CA formats in exactly that shape. */
export function localDate(now: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now)
  } catch {
    return now.toISOString().slice(0, 10)
  }
}

/** Offset of `timezone` at `date`: wall-clock-as-UTC minus the real instant. */
function tzOffsetMs(date: Date, timezone: string): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date)
    const n = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((p) => p.type === type)?.value)
    const asUtc = Date.UTC(
      n("year"),
      n("month") - 1,
      n("day"),
      n("hour"),
      n("minute"),
      n("second")
    )
    return asUtc - date.getTime()
  } catch {
    return 0
  }
}

/** Instant of local midnight for a YYYY-MM-DD civil date in `timezone`.
 *  Used for DateTime comparisons (e.g. Assessment.scheduledAt). Do NOT use for
 *  @db.Date columns — those stay on UTC midnight of the calendar day. */
export function zonedMidnight(ymd: string, timezone: string): Date {
  const [y, m, d] = ymd.split("-").map(Number)
  let utc = Date.UTC(y, m - 1, d, 0, 0, 0)
  // DST / offset can shift the guess; two passes is enough for all IANA zones.
  for (let i = 0; i < 2; i++) {
    const offset = tzOffsetMs(new Date(utc), timezone)
    utc = Date.UTC(y, m - 1, d, 0, 0, 0) - offset
  }
  return new Date(utc)
}

export type DigestPrefs = {
  digestEnabled: boolean
  digestTime: string
  emailEnabled: boolean
  pushEnabled: boolean
  lastSentOn: string | null
}

export type DueReason =
  "due" | "disabled" | "wrong-hour" | "already-sent" | "no-channel"

/**
 * Should this user's digest go out on this run?
 *
 * The cron fires hourly and asks each user whether their own clock says it is
 * their digest hour — that is what makes one schedule work for every timezone.
 * Granularity is deliberately the hour: minutes in `digestTime` are ignored,
 * because a per-minute cron to honour them would be 60× the invocations for a
 * distinction nobody notices at 7am.
 *
 * Idempotency is the user's LOCAL date. Using UTC would let someone west of
 * the line get two briefings on one of their days.
 */
export function isDueNow(
  prefs: DigestPrefs,
  timezone: string,
  now: Date
): { due: boolean; reason: DueReason } {
  if (!prefs.digestEnabled) return { due: false, reason: "disabled" }
  if (!prefs.emailEnabled && !prefs.pushEnabled) {
    return { due: false, reason: "no-channel" }
  }

  const wanted = Number(prefs.digestTime.split(":")[0])
  if (localHour(now, timezone) !== wanted) {
    return { due: false, reason: "wrong-hour" }
  }
  if (prefs.lastSentOn === localDate(now, timezone)) {
    return { due: false, reason: "already-sent" }
  }
  return { due: true, reason: "due" }
}

// ── Assembly ─────────────────────────────────────────────────────────────────

function headlineFor(
  warnings: DigestWarning[],
  exams: DigestExam[],
  tasks: DigestTask[],
  classes: DigestClass[]
): string {
  // A strict ladder, not a summary. Whatever is at the top is the one thing
  // worth reading if they read nothing else.
  const critical = warnings.find((w) => w.state === "critical")
  if (critical)
    return `${critical.subject} is below your attendance requirement`

  const exam = exams[0]
  if (exam && exam.inDays <= 3) {
    return `${exam.subject} exam in ${exam.inDays} day${exam.inDays === 1 ? "" : "s"}`
  }

  const overdue = tasks.filter((t) => t.overdue).length
  if (overdue > 0) return `${overdue} task${overdue === 1 ? "" : "s"} overdue`

  if (classes.length > 0) {
    const parts = [
      `${classes.length} class${classes.length === 1 ? "" : "es"} today`,
    ]
    if (tasks.length > 0) parts.push(`${tasks.length} due soon`)
    return parts.join(" · ")
  }

  if (tasks.length > 0) {
    return `${tasks.length} task${tasks.length === 1 ? "" : "s"} due soon`
  }
  return "Nothing scheduled"
}

export async function buildDigest(
  userId: string,
  now: Date = new Date(),
  timezone = "Asia/Kolkata"
): Promise<Digest> {
  const today = localDate(now, timezone)
  // @db.Date columns (attendance) are stored as UTC midnight of the civil day.
  const todayDateOnly = new Date(`${today}T00:00:00.000Z`)
  // DateTime columns (assessments) need the real local-midnight Instant so an
  // exam at 09:00 IST is not dropped because we compared against UTC midnight
  // of the same YYYY-MM-DD (BUG-031).
  const todayStart = zonedMidnight(today, timezone)
  const dayIndex = new Date(`${today}T12:00:00.000Z`).getUTCDay()

  // lib/habit-tracker.ts keys days off a Date's LOCAL parts (getFullYear /
  // getMonth / getDate), but "today" here is the *user's* local date, which is
  // rarely the server's. Constructing from the parts of `today` makes
  // dateKey() return `today` exactly, whatever timezone the runtime is in —
  // passing `todayDateOnly` instead would silently shift the day for any
  // server west of UTC.
  const [ty, tm, td] = today.split("-").map(Number)
  const habitToday = new Date(ty, tm - 1, td)
  const habitWeekStart = startOfWeek(habitToday)

  const off = await holidayDays(userId)

  const [
    user,
    timetable,
    openTasks,
    subjects,
    allRecords,
    upcoming,
    unmarkedCount,
    habits,
  ] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { name: true } }),
    prisma.classSlot.findMany({
      where: { userId, day: DAY_BY_INDEX[dayIndex] },
      orderBy: { startTime: "asc" },
      select: {
        startTime: true,
        room: true,
        subject: { select: { name: true } },
      },
    }),
    prisma.task.findMany({
      where: {
        userId,
        completed: false,
        dueAt: {
          not: null,
          lte: new Date(now.getTime() + TASK_HORIZON_DAYS * DAY_MS),
        },
      },
      orderBy: { dueAt: "asc" },
      select: {
        title: true,
        dueAt: true,
        subject: { select: { name: true } },
      },
    }),
    prisma.subject.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        minAttendancePct: true,
        manualAttendedAdjust: true,
        manualTotalAdjust: true,
        attendanceSetting: { select: { minThreshold: true } },
      },
    }),
    prisma.attendanceRecord.findMany({
      where: { userId },
      select: {
        subjectId: true,
        status: true,
        sessionStatus: true,
        date: true,
      },
    }),
    prisma.assessment.findMany({
      where: {
        userId,
        scheduledAt: {
          gte: todayStart,
          lte: new Date(now.getTime() + EXAM_HORIZON_DAYS * DAY_MS),
        },
      },
      orderBy: { scheduledAt: "asc" },
      take: 1,
      select: {
        title: true,
        scheduledAt: true,
        subject: { select: { name: true } },
      },
    }),
    prisma.attendanceRecord.count({
      where: {
        userId,
        status: null,
        sessionStatus: { not: "CANCELLED" },
        date: { lte: todayDateOnly, notIn: asDates(off) },
      },
    }),
    // Only this Mon–Sun week's logs are loaded: that is everything
    // isOutstandingOn() can consult (today's key, plus the weekly quota for
    // TIMES_PER_WEEK). Pulling a habit's whole history here would grow
    // without bound for a payload that only describes one morning.
    prisma.habit.findMany({
      where: { userId, archived: false },
      orderBy: { createdAt: "asc" },
      select: {
        title: true,
        icon: true,
        frequencyType: true,
        daysOfWeek: true,
        timesPerWeek: true,
        logs: {
          where: {
            date: {
              gte: new Date(`${dateKey(habitWeekStart)}T00:00:00.000Z`),
            },
          },
          select: { date: true },
        },
      },
    }),
  ])

  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { minAttendancePct: true },
  })

  // No classes on a holiday.
  const slots = off.has(today) ? [] : timetable
  const classes: DigestClass[] = slots.map((s) => ({
    time: s.startTime,
    subject: s.subject.name,
    room: s.room,
  }))

  // Everything overdue passes the horizon filter automatically — its timestamp
  // is smaller than now — so this is "the next 48 hours, plus what you missed".
  const tasks: DigestTask[] = openTasks.map((t) => ({
    title: t.title,
    subject: t.subject?.name ?? null,
    dueAt: (t.dueAt as Date).toISOString(),
    overdue: (t.dueAt as Date).getTime() < now.getTime(),
  }))

  const records = cancelOnHolidays(allRecords, off)
  const warnings: DigestWarning[] = []
  for (const s of subjects) {
    const required =
      s.attendanceSetting?.minThreshold ??
      s.minAttendancePct ??
      profile?.minAttendancePct ??
      null
    const { attended, total } = countSessions(
      records.filter((r) => r.subjectId === s.id),
      { attended: s.manualAttendedAdjust, total: s.manualTotalAdjust }
    )
    const summary = summarize(attended, total, required)
    if (summary.state === "caution" || summary.state === "critical") {
      warnings.push({
        subject: s.name,
        percentage: summary.percentage,
        required: summary.requiredPct,
        sentence: marginSentence(summary),
        state: summary.state,
      })
    }
  }

  const exams: DigestExam[] = upcoming.map((a) => ({
    title: a.title,
    subject: a.subject.name,
    inDays: Math.max(
      0,
      Math.round(((a.scheduledAt as Date).getTime() - now.getTime()) / DAY_MS)
    ),
  }))

  // A habit is only listed if it is still OWED today: already done, not
  // scheduled today, or this week's quota already met all drop out. That is
  // isOutstandingOn()'s whole job, and it is the same function the Habits tab
  // uses, so the briefing and the screen can never disagree.
  const undoneHabits: DigestHabit[] = []
  for (const h of habits) {
    const shape: HabitLike = {
      frequencyType: h.frequencyType,
      daysOfWeek: h.daysOfWeek,
      timesPerWeek: h.timesPerWeek,
    }
    // HabitLog.date is a @db.Date, so Prisma hands back UTC midnight — read it
    // back with UTC parts to recover the calendar day that was stored.
    const logged = new Set(h.logs.map((l) => l.date.toISOString().slice(0, 10)))
    if (isOutstandingOn(shape, habitToday, logged)) {
      undoneHabits.push({
        title: h.title,
        icon: h.icon,
        cadence: frequencyLabel(shape),
      })
    }
  }

  // unmarkedCount deliberately does NOT make a digest non-empty. "You have 3
  // classes to mark" is housekeeping, and sending a whole briefing for it
  // teaches people to ignore the briefing. Undone habits DO count: an unkept
  // habit is the one thing a morning briefing can still change today.
  const isEmpty =
    classes.length === 0 &&
    tasks.length === 0 &&
    warnings.length === 0 &&
    exams.length === 0 &&
    undoneHabits.length === 0

  return {
    date: today,
    name: user?.name ?? null,
    classes,
    tasks,
    warnings,
    exams,
    undoneHabits,
    unmarkedCount,
    isEmpty,
    headline: headlineFor(warnings, exams, tasks, classes),
  }
}
