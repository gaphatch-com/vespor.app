import { DAYS, dayKey, type Data } from "./model"

export type CalEvent = {
  id: string
  kind: "class" | "task" | "exam"
  title: string
  subjectId?: string | null
  date: string
  start?: string
  end?: string
  room?: string | null
  done?: boolean
}

export type CalView = "Day" | "Week" | "Month"

function timeOf(iso: string) {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

/** Everything happening on one calendar day, timed events first. */
export function eventsOn(data: Data, date: Date): CalEvent[] {
  const key = dayKey(date)
  const day = DAYS[(date.getDay() + 6) % 7]
  const events: CalEvent[] = []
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
