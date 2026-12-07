import { describe, expect, it } from "vitest"
import { emptyData, type Data } from "./model"
import {
  eventsOn,
  monthGrid,
  rangeLabel,
  startOfWeek,
  stepDate,
  weekNumber,
} from "./calendar"

function data(): Data {
  return {
    ...emptyData(),
    subjects: [{ id: "s1", name: "Maths" }],
    slots: [
      {
        id: "a",
        subjectId: "s1",
        day: "MON",
        startTime: "10:00",
        endTime: "11:00",
      },
      {
        id: "b",
        subjectId: "s1",
        day: "MON",
        startTime: "09:00",
        endTime: "10:00",
      },
      {
        id: "c",
        subjectId: "s1",
        day: "TUE",
        startTime: "09:00",
        endTime: "10:00",
      },
    ],
    tasks: [
      {
        id: "t",
        title: "Essay",
        dueAt: "2026-12-07T10:00:00",
        priority: "LOW",
        completed: false,
      },
    ],
  }
}

describe("calendar", () => {
  it("lists a day's classes by weekday, timed first then tasks", () => {
    const ev = eventsOn(data(), new Date(2026, 11, 7))
    expect(ev.map((e) => e.id)).toEqual(["slot-b", "slot-a", "task-t"])
  })
  it("skips classes on other weekdays", () => {
    expect(eventsOn(data(), new Date(2026, 11, 8)).map((e) => e.id)).toEqual([
      "slot-c",
    ])
  })
  it("weeks start on Monday", () => {
    expect(startOfWeek(new Date(2026, 11, 13)).getDate()).toBe(7)
  })
  it("month grid is 42 days starting on a Monday", () => {
    const g = monthGrid(new Date(2026, 11, 15))
    expect(g).toHaveLength(42)
    expect((g[0].getDay() + 6) % 7).toBe(0)
  })
  it("steps by day, week and month", () => {
    const d = new Date(2026, 11, 31)
    expect(stepDate(d, "Day", 1).getDate()).toBe(1)
    expect(stepDate(d, "Week", -1).getDate()).toBe(24)
    expect(stepDate(d, "Month", 1).getMonth()).toBe(0)
  })
  it("labels the range", () => {
    expect(rangeLabel(new Date(2026, 11, 7), "Month")).toContain("December")
    expect(rangeLabel(new Date(2026, 11, 7), "Week")).toContain("13")
  })
})

import { placeTimed, type CalEvent } from "./calendar"
const ev = (id: string, start: string, end: string): CalEvent => ({
  id,
  kind: "class",
  title: id,
  date: "2026-12-07",
  start,
  end,
})
describe("time grid", () => {
  it("puts overlapping events in separate lanes", () => {
    const p = placeTimed([
      ev("a", "09:00", "10:00"),
      ev("b", "09:30", "10:30"),
      ev("c", "11:00", "12:00"),
    ])
    expect(p.find((e) => e.id === "a")?.lanes).toBe(2)
    expect(p.find((e) => e.id === "b")?.lane).toBe(1)
    expect(p.find((e) => e.id === "c")?.lanes).toBe(1)
  })
})

describe("weekNumber", () => {
  it("follows ISO weeks across a year end", () => {
    expect(weekNumber(new Date(2026, 11, 7))).toBe(50)
    expect(weekNumber(new Date(2027, 0, 1))).toBe(53)
    expect(weekNumber(new Date(2027, 0, 4))).toBe(1)
  })
})
