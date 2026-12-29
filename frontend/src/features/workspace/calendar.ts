import { DAYS, dayKey, type Data } from "./model"
import type { GoogleEvent } from "@/lib/integrations/google-calendar"

export type CalEvent = {
  id: string
  kind: "class" | "task" | "exam" | "holiday" | "google"
  title: string
  subjectId?: string | null
  date: string
  start?: string
  end?: string
  room?: string | null
  done?: boolean
  /** Deadline time of a task, "HH:MM". Tasks stay in the Due strip. */
  due?: string
  /** Google events only. */
  description?: string | null
  url?: string | null
}

/** One Google event as it shows on `key`, or null if it is not on that day. */
function googleOn(g: GoogleEvent, key: string): CalEvent | null {
  const base = {
    id: `google-${g.id}`,
    kind: "google" as const,
    title: g.title,
    date: key,
    room: g.location,
    description: g.description,
    url: g.url,
  }
  // All-day dates are plain text with an exclusive end.
  if (g.allDay) return g.start <= key && key < g.end ? base : null
  const from = new Date(g.start)
  const to = new Date(g.end)
  const first = dayKey(from)
  // An event ending at midnight does not spill into the next day.
  const last = dayKey(new Date(Math.max(to.getTime() - 1, from.getTime())))
  if (key < first || key > last) return null
  return {
    ...base,
    start: key === first ? timeOf(g.start) : "00:00",
    end: key === dayKey(to) ? timeOf(g.end) : "23:59",
  }
}

export type CalView = "Day" | "Week" | "Month"

export function timeOf(iso: string) {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

/** Everything happening on one calendar day, timed events first. */
export function eventsOn(
  data: Data,
  date: Date,
  google: GoogleEvent[] = []
): CalEvent[] {
  const key = dayKey(date)
  const day = DAYS[(date.getDay() + 6) % 7]
  const events: CalEvent[] = []
  for (const h of data.holidays ?? []) {
    // Stored as a plain date: compare the text, never through a timezone.
    if (h.date.slice(0, 10) !== key) continue
    events.push({
      id: `holiday-${h.id}`,
      kind: "holiday",
      title: h.title,
      date: key,
    })
  }
  for (const s of data.slots) {
    if (s.day !== day) continue
    events.push({
      id: `slot-${s.id}`,
      kind: "class",
      title: data.subjects.find((x) => x.id === s.subjectId)?.name ?? "Class",
      subjectId: s.subjectId,
      date: key,
      start: s.startTime,
      end: s.endTime,
      room: s.room,
    })
  }
  for (const t of data.tasks) {
    if (!t.dueAt || dayKey(new Date(t.dueAt)) !== key) continue
    events.push({
      id: `task-${t.id}`,
      kind: "task",
      title: t.title,
      subjectId: t.subjectId,
      date: key,
      done: t.completed,
      due: timeOf(t.dueAt),
    })
  }
  for (const g of data.grades) {
    for (const a of g.assessments ?? []) {
      const when = a.scheduledAt || a.dueAt
      if (!when || dayKey(new Date(when)) !== key) continue
      events.push({
        id: `exam-${a.id}`,
        kind: "exam",
        title: a.title,
        subjectId: g.subject.id,
        date: key,
        start: a.scheduledAt ? timeOf(a.scheduledAt) : undefined,
      })
    }
  }
  for (const g of google) {
    const event = googleOn(g, key)
    if (event) events.push(event)
  }
  return events.sort((a, b) =>
    a.start && b.start
      ? a.start.localeCompare(b.start)
      : a.start
        ? -1
        : b.start
          ? 1
          : a.title.localeCompare(b.title)
  )
}

export function startOfWeek(date: Date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

export function addDays(date: Date, n: number) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() + n)
  return d
}

/** The 6x7 grid of days a month view shows, starting on a Monday. */
export function monthGrid(date: Date): Date[] {
  const first = new Date(date.getFullYear(), date.getMonth(), 1)
  const start = startOfWeek(first)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

/** Move the anchor date one step back or forward in the given view. */
export function stepDate(date: Date, view: CalView, dir: 1 | -1) {
  if (view === "Day") return addDays(date, dir)
  if (view === "Week") return addDays(date, 7 * dir)
  return new Date(date.getFullYear(), date.getMonth() + dir, 1)
}

export function rangeLabel(date: Date, view: CalView) {
  if (view === "Day")
    return date.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  if (view === "Month")
    return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" })
  const a = startOfWeek(date)
  const b = addDays(a, 6)
  const f = (d: Date, y: boolean) =>
    d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      ...(y ? { year: "numeric" } : {}),
    })
  return `${f(a, false)} – ${f(b, true)}`
}

/** ISO week number: weeks start Monday; week 1 holds the first Thursday. */
export function weekNumber(date: Date) {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  )
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const jan1 = Date.UTC(d.getUTCFullYear(), 0, 1)
  return Math.ceil(((d.getTime() - jan1) / 86400000 + 1) / 7)
}

export function minutes(t: string) {
  const [h, m] = t.split(":").map(Number)
  return h * 60 + (m || 0)
}

export type Placed = CalEvent & {
  from: number
  to: number
  lane: number
  lanes: number
}

/** Timed events with their minute span and side-by-side lane when they overlap. */
export function placeTimed(events: CalEvent[]): Placed[] {
  const timed = events
    .filter((e) => e.start)
    .map((e) => {
      const from = minutes(e.start as string)
      const to = Math.max(e.end ? minutes(e.end) : from + 60, from + 30)
      return { ...e, from, to, lane: 0, lanes: 1 }
    })
    .sort((a, b) => a.from - b.from || a.to - b.to)
  // Group into clusters of mutually-chained overlaps, then assign lanes.
  let cluster: Placed[] = []
  let clusterEnd = -1
  const flush = () => {
    const laneEnds: number[] = []
    for (const e of cluster) {
      let l = laneEnds.findIndex((end) => end <= e.from)
      if (l === -1) l = laneEnds.length
      laneEnds[l] = e.to
      e.lane = l
    }
    for (const e of cluster) e.lanes = Math.max(laneEnds.length, 1)
    cluster = []
  }
  for (const e of timed) {
    if (cluster.length && e.from >= clusterEnd) flush()
    cluster.push(e)
    clusterEnd = Math.max(clusterEnd, e.to)
  }
  flush()
  return timed
}
