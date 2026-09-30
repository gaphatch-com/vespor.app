import { localDate } from "@/lib/notifications/digest"
import type { DeliveryKind } from "@/lib/notifications/delivery"
import type { TodaySlot } from "@/lib/schedule/today-slots"

// Decides which push reminders a user should get right now. Pure: it takes the
// data already loaded and returns what to send, so the cron handler stays thin
// and this can be tested without a database.

/** The reminders cron runs every 10 minutes, so a shorter lead could never
 *  fire. Anything below this is raised to it. */
export const MIN_LEAD_MINUTES = 10

export type PlannedPush = {
  kind: DeliveryKind
  refKey: string
  title: string
  body: string
  url: string
}

export type PlanInput = {
  now: Date
  timezone: string
  prefs: {
    pushEnabled: boolean
    taskReminders: boolean
    attendanceAlerts: boolean
    reminderLeadMinutes: number
  }
  slots: TodaySlot[]
  tasks: { id: string; title: string; dueAt: Date; subjectName: string | null }[]
  criticalSubjects: Map<
    string,
    { name: string; percentage: number | null; required: number | null }
  >
}

export function parseHm(hm: string): number {
  const [h, m] = hm.split(":").map(Number)
  return h * 60 + m
}

/** Minutes since local midnight in the user's timezone. hourCycle h23 avoids
 *  the "24:05" some engines print at midnight with hour12:false. */
export function localMinutes(now: Date, timezone: string): number {
  try {
    const text = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(now)
    return parseHm(text)
  } catch {
    // An unknown timezone must not break the run.
    return now.getUTCHours() * 60 + now.getUTCMinutes()
  }
}

export function effectiveLead(leadMinutes: number): number {
  return Math.max(leadMinutes, MIN_LEAD_MINUTES)
}

export function classIsDue(
  startMin: number,
  nowMin: number,
  leadMinutes: number
): boolean {
  const d = startMin - nowMin
  return d >= 0 && d <= effectiveLead(leadMinutes)
}

export function taskIsDue(dueAt: Date, now: Date, leadMinutes: number): boolean {
  const ms = dueAt.getTime() - now.getTime()
  return ms > 0 && ms <= effectiveLead(leadMinutes) * 60_000
}

export function planReminders(input: PlanInput): PlannedPush[] {
  const { now, timezone, prefs } = input
  if (!prefs.pushEnabled) return []

  const today = localDate(now, timezone)
  const nowMin = localMinutes(now, timezone)
  const out: PlannedPush[] = []
  const alerted = new Set<string>()

  const slots = [...input.slots].sort((a, b) =>
    a.startTime.localeCompare(b.startTime)
  )
  for (const slot of slots) {
    if (slot.cancelled) continue
    const start = parseHm(slot.startTime)
    if (!classIsDue(start, nowMin, prefs.reminderLeadMinutes)) continue

    const away = start - nowMin
    const lead = away === 0 ? "Starting now" : `Starts in ${away} min`
    out.push({
      kind: "class",
      refKey: `${slot.id}:${today}`,
      title: `${slot.subjectName} at ${slot.startTime}`,
      body: slot.room ? `${lead} · ${slot.room}` : lead,
      url: "vespor://today",
    })

    if (prefs.attendanceAlerts && !alerted.has(slot.subjectId)) {
      const crit = input.criticalSubjects.get(slot.subjectId)
      if (crit) {
        alerted.add(slot.subjectId)
        const numbers =
          crit.percentage !== null && crit.required !== null
            ? `You're at ${Math.round(crit.percentage)}%, below your ${crit.required}% requirement.`
            : "You're below your attendance requirement."
        out.push({
          kind: "attendance",
          refKey: `${slot.subjectId}:${today}`,
          title: `Attendance alert: ${crit.name}`,
          body: `${numbers} Today's class counts.`,
          url: `vespor://subject/${slot.subjectId}`,
        })
      }
    }
  }

  if (prefs.taskReminders) {
    for (const task of input.tasks) {
      if (!taskIsDue(task.dueAt, now, prefs.reminderLeadMinutes)) continue
      const minutes = Math.ceil((task.dueAt.getTime() - now.getTime()) / 60_000)
      out.push({
        kind: "task",
        refKey: `${task.id}:${task.dueAt.toISOString()}`,
        title: task.title,
        body: task.subjectName
          ? `${task.subjectName} · due in ${minutes} min`
          : `Due in ${minutes} min`,
        url: `vespor://task/${task.id}`,
      })
    }
  }

  return out
}
