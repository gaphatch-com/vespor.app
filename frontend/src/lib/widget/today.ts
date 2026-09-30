import { createHash } from "node:crypto"
import type { SubjectSummary } from "@/lib/attendance/subject-summaries"
import type { TodaySlot } from "@/lib/schedule/today-slots"
import { parseHm } from "@/lib/notifications/reminders"

// The compact payload the home-screen widgets render (iOS WidgetKit, Android
// Glance). Small on purpose: widgets refresh often and on a budget.

export const MAX_MARGINS = 3
export const MAX_TASKS = 5
const DAY_MS = 86_400_000

export type WidgetClass = {
  id: string
  startTime: string
  endTime: string
  subject: string
  /** Lets a client mark attendance for this class directly. */
  subjectId: string
  room: string | null
}
export type WidgetMargin = {
  subject: string
  sentence: string
  state: "safe" | "caution" | "critical" | "none"
}
export type WidgetTask = {
  id: string
  title: string
  dueAt: string
  overdue: boolean
}
export type WidgetPayload = {
  date: string
  nextClass: WidgetClass | null
  classes: WidgetClass[]
  margins: WidgetMargin[]
  tasks: WidgetTask[]
}

/** The class in progress, or the next one to start; null once the day is done. */
export function nextClassFrom(
  classes: WidgetClass[],
  nowMinutes: number
): WidgetClass | null {
  return classes.find((c) => parseHm(c.endTime) > nowMinutes) ?? null
}

const STATE_ORDER: Record<WidgetMargin["state"], number> = {
  critical: 0,
  caution: 1,
  safe: 2,
  none: 3,
}

/** The subjects the student should worry about most, among those with a class
 *  today: worst state first, then lowest percentage. */
export function tightestMargins(
  summaries: SubjectSummary[],
  subjectIds: Set<string>
): WidgetMargin[] {
  return summaries
    .filter((s) => subjectIds.has(s.subjectId))
    .sort(
      (a, b) =>
        STATE_ORDER[a.summary.state] - STATE_ORDER[b.summary.state] ||
        (a.summary.percentage ?? 101) - (b.summary.percentage ?? 101)
    )
    .slice(0, MAX_MARGINS)
    .map((s) => ({
      subject: s.name,
      sentence: s.sentence,
      state: s.summary.state,
    }))
}

export function buildWidgetPayload(input: {
  date: string
  nowMinutes: number
  now: Date
  slots: TodaySlot[]
  summaries: SubjectSummary[]
  tasks: { id: string; title: string; dueAt: Date }[]
}): WidgetPayload {
  const live = input.slots.filter((s) => !s.cancelled)
  const classes: WidgetClass[] = live.map((s) => ({
    id: s.id,
    startTime: s.startTime,
    endTime: s.endTime,
    subject: s.subjectName,
    subjectId: s.subjectId,
    room: s.room,
  }))

  const horizon = input.now.getTime() + DAY_MS
  const tasks: WidgetTask[] = input.tasks
    .filter((t) => t.dueAt.getTime() <= horizon)
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime())
    .slice(0, MAX_TASKS)
    .map((t) => ({
      id: t.id,
      title: t.title,
      dueAt: t.dueAt.toISOString(),
      overdue: t.dueAt.getTime() < input.now.getTime(),
    }))

  return {
    date: input.date,
    nextClass: nextClassFrom(classes, input.nowMinutes),
    classes,
    margins: tightestMargins(
      input.summaries,
      new Set(live.map((s) => s.subjectId))
    ),
    tasks,
  }
}

/** A strong ETag over the payload. The payload holds no timestamp, so an
 *  unchanged day returns 304 and costs the widget almost nothing. */
export function etagFor(payload: WidgetPayload): string {
  const hash = createHash("sha1").update(JSON.stringify(payload)).digest("hex")
  return `"${hash.slice(0, 32)}"`
}

export function matchesEtag(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false
  if (ifNoneMatch.trim() === "*") return true
  return ifNoneMatch
    .split(",")
    .map((t) => t.trim().replace(/^W\//, ""))
    .includes(etag)
}
