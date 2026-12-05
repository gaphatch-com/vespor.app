import { describe, expect, it } from "vitest"
import { emptyData } from "./model"
import {
  attendanceBySubject,
  overallAttendance,
  todayProgress,
  upcoming,
  weekFocus,
} from "./dashboard"

// 30 Nov 2026 is a Monday.
const now = new Date(2026, 10, 30, 8, 0)
const iso = (day: number, hour = 12) =>
  new Date(2026, 10, day, hour).toISOString()
const subject = (id: string, attended: number, total: number) => ({
  id,
  name: id,
  attended,
  total,
})
const task = (id: string, dueAt: string | null, completed = false) => ({
  id,
  title: id,
  dueAt,
  completed,
  priority: "LOW" as const,
})
const slot = (id: string, day: string, startTime: string) => ({
  id,
  subjectId: "os",
  day,
  startTime,
  endTime: startTime.replace(":00", ":50"),
})

describe("attendance cards", () => {
  const subjects = [
    subject("new", 0, 0),
    subject("good", 9, 10),
    subject("low", 5, 10),
  ]
  it("lists the weakest subject first and uncounted ones last", () => {
    expect(attendanceBySubject(subjects).map((a) => a.subject.id)).toEqual([
      "low",
      "good",
      "new",
    ])
  })
  it("pools classes for the overall figure", () => {
    expect(overallAttendance(subjects)).toBe(70)
    expect(overallAttendance([subjects[0]])).toBeNull()
  })
})

describe("today's progress", () => {
  it("counts marked classes, habits and tasks due by today", () => {
    const data = {
      ...emptyData(),
      slots: [slot("a", "MON", "09:00"), slot("b", "TUE", "09:00")],
      habits: [{ id: "h", title: "h", logDates: ["2026-11-30"] }],
      tasks: [
        task("overdue", iso(28)),
        task("done today", iso(30), true),
        task("done earlier", iso(28), true),
        task("later", iso(30 + 3)),
        task("undated", null),
      ],
    }
    expect(todayProgress(data, {}, now)).toEqual({
      done: 2,
      total: 4,
      percent: 50,
    })
  })
  it("has no percentage when nothing is planned", () => {
    expect(todayProgress(emptyData(), {}, now).percent).toBeNull()
  })
})

describe("focus week", () => {
  it("sums minutes from Monday to Sunday", () => {
    const week = weekFocus(
      [
        { date: iso(30, 9), minutes: 25 },
        { date: iso(30, 15), minutes: 25 },
        { date: iso(29), minutes: 90 },
      ],
      now
    )
    expect(week.map((d) => d.minutes)).toEqual([50, 0, 0, 0, 0, 0, 0])
  })
})

describe("upcoming", () => {
  it("merges classes still to come with open deadlines in time order", () => {
    const data = {
      ...emptyData(),
      slots: [slot("past", "MON", "07:00"), slot("next", "MON", "10:00")],
      tasks: [
        task("soon", iso(30, 9)),
        task("done", iso(30, 9), true),
        task("far", iso(30 + 20)),
      ],
    }
    // "past" returns only as next Monday's class, after today's items.
    expect(upcoming(data, now).map((u) => u.id)).toEqual([
      "soon",
      "next",
      "past",
    ])
  })
})
