import { describe, expect, it } from "vitest"
import {
  clock,
  dayKey,
  focusRemaining,
  marksBySlot,
  nextClass,
  readPreview,
  sampleData,
  weekday,
} from "./model"

it("restores each saved slot mark and leaves unanswered slots empty", () => {
  expect(
    marksBySlot([
      { slotId: "lecture", status: "PRESENT", sessionStatus: "HELD" },
      { slotId: "lab", status: "ABSENT", sessionStatus: "HELD" },
      { slotId: "cancelled", status: null, sessionStatus: "CANCELLED" },
      { slotId: "unanswered", status: null, sessionStatus: "SCHEDULED" },
      { slotId: null, status: "LATE", sessionStatus: "HELD" },
    ])
  ).toEqual({ lecture: "PRESENT", lab: "ABSENT", cancelled: "CANCELLED" })
})

describe("workspace local state and clock", () => {
  it("uses the local calendar day and ISO weekday", () => {
    const monday = new Date(2026, 10, 30, 0, 5)
    expect(dayKey(monday)).toBe("2026-11-30")
    expect(weekday(monday)).toBe("MON")
  })
  it("rejects corrupt and incompatible preview state", () => {
    expect(readPreview("broken")).toBeNull()
    expect(
      readPreview(JSON.stringify({ version: 2, data: sampleData() }))
    ).toBeNull()
    expect(
      readPreview(JSON.stringify({ version: 1, data: { tasks: [] } }))
    ).toBeNull()
    const data = sampleData()
    expect(readPreview(JSON.stringify({ version: 1, data }))).toEqual(data)
  })
  it("catches up after a sleeping tab and stops at zero", () => {
    expect(focusRemaining(60_000, 35_001)).toBe(25)
    expect(focusRemaining(60_000, 90_000)).toBe(0)
    expect(clock(1500)).toBe("25:00")
    expect(clock(9)).toBe("00:09")
  })
})

describe("sample semester consistency", () => {
  it("links timetable entries, tasks and notes to real sample subjects", () => {
    const data = sampleData()
    const ids = new Set(data.subjects.map((s) => s.id))
    for (const row of [...data.slots, ...data.tasks, ...data.notes]) {
      if (row.subjectId) expect(ids.has(row.subjectId)).toBe(true)
    }
    expect(new Set(data.slots.map((s) => s.day)).size).toBe(5)
    expect(new Set(data.slots.map((s) => s.id)).size).toBe(data.slots.length)
  })
  it("uses each subject's own credits in its grade result", () => {
    const data = sampleData()
    for (const grade of data.grades) {
      if (grade.result)
        expect(grade.result.creditsSnapshot).toBe(grade.subject.creditHours)
    }
    expect(
      data.sessions.some(
        (session) => session.date === dayKey() && session.minutes > 0
      )
    ).toBe(true)
  })
})

describe("next class", () => {
  const slot = (id: string, day: string, startTime: string) => ({
    id,
    subjectId: "s",
    day,
    startTime,
    endTime: startTime.replace(":00", ":50"),
  })
  const slots = [
    slot("mon-late", "MON", "14:00"),
    slot("mon-early", "MON", "09:00"),
    slot("wed", "WED", "11:00"),
  ]
  // 30 Nov 2026 is a Monday.
  const at = (day: number, hour: number) => new Date(2026, 10, day, hour, 0)

  it("picks the earliest class today that has not ended", () => {
    expect(nextClass(slots, at(30, 8))).toMatchObject({
      slot: { id: "mon-early" },
      daysAhead: 0,
    })
    expect(nextClass(slots, at(30, 10))?.slot.id).toBe("mon-late")
  })
  it("looks ahead once today is over", () => {
    expect(nextClass(slots, at(30, 20))).toMatchObject({
      slot: { id: "wed" },
      daysAhead: 2,
    })
  })
  it("wraps to the same weekday next week", () => {
    expect(nextClass([slots[1]], at(30, 20))?.daysAhead).toBe(7)
  })
  it("returns null without a timetable", () => {
    expect(nextClass([], at(30, 8))).toBeNull()
  })
})
