import { summarize } from "@/lib/attendance/bunk-calculator"
import {
  dayKey,
  subjectName,
  weekday,
  type Data,
  type Session,
  type Subject,
} from "./model"

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function attendanceBySubject(subjects: Subject[]) {
  return subjects
    .map((subject) => ({
      subject,
      summary: summarize(
        subject.attended ?? 0,
        subject.total ?? 0,
        subject.threshold !== undefined
          ? subject.threshold
          : (subject.minAttendancePct ?? 75)
      ),
    }))
    .sort(
      (a, b) =>
        (a.summary.percentage ?? Infinity) - (b.summary.percentage ?? Infinity)
    )
}

export function overallAttendance(subjects: Subject[]) {
  const attended = subjects.reduce((n, s) => n + (s.attended ?? 0), 0)
  const total = subjects.reduce((n, s) => n + (s.total ?? 0), 0)
  return summarize(attended, total, null).percentage
}

/** Today's classes (done once marked), habits, and tasks due today or overdue. */
export function todayProgress(
  data: Data,
  marks: Record<string, string>,
  now = new Date()
) {
  const today = dayKey(now)
  const classes = data.slots
    .filter((s) => s.day === weekday(now))
    .map((s) => Boolean(marks[s.id]))
  const habits = data.habits.map((h) => h.logDates.includes(today))
  const tasks = data.tasks
    .filter((t) => {
      if (!t.dueAt) return false
      const due = dayKey(new Date(t.dueAt))
      return due === today || (due < today && !t.completed)
    })
    .map((t) => t.completed)
  const items = [...classes, ...habits, ...tasks]
  const done = items.filter(Boolean).length
  return {
    done,
    total: items.length,
    percent: items.length ? Math.round((done / items.length) * 100) : null,
  }
}

export function weekFocus(sessions: Session[], now = new Date()) {
  const monday = addDays(now, -((now.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i)
    const key = dayKey(date)
    return {
      key,
      date,
      minutes: sessions
        .filter((s) => dayKey(new Date(s.date)) === key)
        .reduce((n, s) => n + s.minutes, 0),
    }
  })
}

/** Classes and open deadlines from now through the next seven days. */
export function upcoming(data: Data, now = new Date(), limit = 4) {
  const end = addDays(now, 7)
  const classes = Array.from({ length: 8 }, (_, i) => addDays(now, i)).flatMap(
    (date) =>
      data.slots
        .filter((s) => s.day === weekday(date))
        .map((s) => {
          const [hours, minutes] = s.startTime.split(":").map(Number)
          const at = new Date(date)
          at.setHours(hours, minutes, 0, 0)
          return {
            id: s.id,
            at,
            title: subjectName(data, s.subjectId),
            kind: "class" as const,
          }
        })
  )
  const deadlines = data.tasks
    .filter((t) => !t.completed && t.dueAt)
    .map((t) => ({
      id: t.id,
      at: new Date(t.dueAt!),
      title: t.title,
      kind: "task" as const,
    }))
  return [...classes, ...deadlines]
    .filter((item) => item.at >= now && item.at <= end)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, limit)
}
