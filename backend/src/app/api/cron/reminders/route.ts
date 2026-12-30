import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { isCronAuthorized } from "@/lib/auth/cron-auth"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { loadTodaySlots } from "@/lib/schedule/today-slots"
import { loadSubjectSummaries } from "@/lib/attendance/subject-summaries"
import { localDate } from "@/lib/notifications/digest"
import { pushConfigured, sendPush } from "@/lib/notifications/notify"
import { claimDelivery, releaseDelivery } from "@/lib/notifications/delivery"
import {
  classIsDue,
  effectiveLead,
  localMinutes,
  parseHm,
  planReminders,
} from "@/lib/notifications/reminders"

// Class, deadline and attendance push reminders.
//
// Driven every 10 minutes by .github/workflows/cron.yml (Vercel Hobby cannot
// run sub-daily crons). Idempotent: every reminder is claimed in push_deliveries
// before it is sent, so overlapping or retried runs never double-notify.
//
// Cost: only users with push enabled AND a registered device are scanned, and
// per-user work is a handful of small queries. If `exhausted` is true across
// runs, raise MAX_SENDS or split the scan.
//
// Protected by CRON_SECRET (Bearer token).

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const SCAN_PAGE = 200
const MAX_SENDS = 500
const DAY_MS = 86_400_000

export async function GET(req: Request) {
  // IP-based, ahead of the secret check: the bearer token is the real gate,
  // this just caps the compute spent on repeated unauthorized probing.
  const limit = checkRateLimit(
    `${getClientIp(req)}:cron-reminders`,
    RATE_LIMITS.cron.limit,
    RATE_LIMITS.cron.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  if (!isCronAuthorized(req.headers.get("authorization"), process.env)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  // Everything this route touches is the database; it needs no Supabase keys.
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ skipped: "not configured" })
  }

  // ?dry=1 runs selection and planning but sends, claims and deletes nothing.
  const dry = new URL(req.url).searchParams.get("dry") === "1"
  const now = new Date()

  let purged = 0
  if (!dry) {
    const keys = await prisma.idempotencyKey.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - DAY_MS) } },
    })
    const deliveries = await prisma.pushDelivery.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - 14 * DAY_MS) } },
    })
    purged = keys.count + deliveries.count
  }

  // Claiming a reminder without being able to send it would burn it. Skip the
  // whole run instead.
  if (!dry && !pushConfigured()) {
    return NextResponse.json({ skipped: "push not configured", purged })
  }

  let considered = 0
  let planned = 0
  let sent = 0
  let duplicates = 0
  let failed = 0
  let exhausted = false
  let cursor: string | undefined

  scan: for (;;) {
    const page = await prisma.notificationPref.findMany({
      where: { pushEnabled: true, user: { pushTokens: { some: {} } } },
      orderBy: { userId: "asc" },
      take: SCAN_PAGE,
      ...(cursor ? { skip: 1, cursor: { userId: cursor } } : {}),
      select: {
        userId: true,
        pushEnabled: true,
        taskReminders: true,
        attendanceAlerts: true,
        reminderLeadMinutes: true,
        user: { select: { studentProfile: { select: { timezone: true } } } },
      },
    })
    if (page.length === 0) break

    for (const p of page) {
      considered++
      const timezone = p.user.studentProfile?.timezone ?? "Asia/Kolkata"
      const nowMin = localMinutes(now, timezone)

      const { slots } = await loadTodaySlots(p.userId, now, timezone)
      const dueSlots = slots.filter((s) =>
        classIsDue(parseHm(s.startTime), nowMin, p.reminderLeadMinutes)
      )

      const tasks = p.taskReminders
        ? await prisma.task.findMany({
            where: {
              userId: p.userId,
              completed: false,
              dueAt: {
                gt: now,
                lte: new Date(
                  now.getTime() + effectiveLead(p.reminderLeadMinutes) * 60_000
                ),
              },
            },
            select: {
              id: true,
              title: true,
              dueAt: true,
              subject: { select: { name: true } },
            },
          })
        : []

      if (dueSlots.length === 0 && tasks.length === 0) continue

      // Attendance is only evaluated for subjects with a class about to start.
      const criticalSubjects = new Map<
        string,
        { name: string; percentage: number | null; required: number | null }
      >()
      if (p.attendanceAlerts && dueSlots.length > 0) {
        const summaries = await loadSubjectSummaries(
          p.userId,
          Array.from(new Set(dueSlots.map((s) => s.subjectId)))
        )
        for (const s of summaries) {
          if (s.summary.state === "critical") {
            criticalSubjects.set(s.subjectId, {
              name: s.name,
              percentage: s.summary.percentage,
              required: s.summary.requiredPct,
            })
          }
        }
      }

      const plan = planReminders({
        now,
        timezone,
        prefs: {
          pushEnabled: p.pushEnabled,
          taskReminders: p.taskReminders,
          attendanceAlerts: p.attendanceAlerts,
          reminderLeadMinutes: p.reminderLeadMinutes,
        },
        slots: dueSlots,
        tasks: tasks.map((t) => ({
          id: t.id,
          title: t.title,
          dueAt: t.dueAt as Date,
          subjectName: t.subject?.name ?? null,
        })),
        criticalSubjects,
      })

      for (const item of plan) {
        planned++
        if (dry) continue

        if (!(await claimDelivery(p.userId, item.kind, item.refKey))) {
          duplicates++
          continue
        }
        const result = await sendPush(p.userId, {
          title: item.title,
          body: item.body,
          url: item.url,
        })
        if (result.sent && result.sent > 0) {
          sent++
        } else {
          // Nothing reached a device: give the claim back so the next run
          // retries while the reminder is still relevant.
          failed++
          await releaseDelivery(p.userId, item.kind, item.refKey)
        }
        if (sent + failed >= MAX_SENDS) {
          exhausted = true
          break scan
        }
      }
    }

    cursor = page[page.length - 1].userId
    if (page.length < SCAN_PAGE) break
  }

  return NextResponse.json({
    dry,
    considered,
    planned,
    sent,
    duplicates,
    failed,
    exhausted,
    purged,
    // Local date of the server's own clock, for correlating runs in logs.
    runDate: localDate(now, "UTC"),
  })
}
