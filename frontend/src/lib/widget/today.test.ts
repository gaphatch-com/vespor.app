import { describe, expect, it } from "vitest"
import {
  buildWidgetPayload,
  etagFor,
  matchesEtag,
  nextClassFrom,
  tightestMargins,
  MAX_MARGINS,
  MAX_TASKS,
  type WidgetClass,
} from "@/lib/widget/today"
import type { SubjectSummary } from "@/lib/attendance/subject-summaries"
import type { TodaySlot } from "@/lib/schedule/today-slots"

const cls = (id: string, start: string, end: string): WidgetClass => ({
  id,
  startTime: start,
  endTime: end,
  subject: id,
  subjectId: `sub-${id}`,
  room: null,
})

describe("nextClassFrom", () => {
  const classes = [cls("a", "09:00", "10:00"), cls("b", "11:00", "12:00")]
  it("returns the class in progress or the next to start", () => {
    expect(nextClassFrom(classes, 8 * 60)?.id).toBe("a")
    expect(nextClassFrom(classes, 9 * 60 + 30)?.id).toBe("a")
    expect(nextClassFrom(classes, 10 * 60 + 30)?.id).toBe("b")
  })
  it("returns null when the day is over or empty", () => {
    expect(nextClassFrom(classes, 13 * 60)).toBeNull()
    expect(nextClassFrom([], 0)).toBeNull()
  })
})

const summary = (
  id: string,
  state: SubjectSummary["summary"]["state"],
  pct: number | null
): SubjectSummary => ({
  subjectId: id,
  name: id.toUpperCase(),
  sentence: `${id} sentence`,
  summary: {
    attended: 0,
    total: 0,
    percentage: pct,
    requiredPct: 75,
    canBunk: 0,
    mustAttend: 0,
    state,
  },
})

describe("tightestMargins", () => {
  it("orders critical, caution, safe, none and lowest percentage first", () => {
    const out = tightestMargins(
      [
        summary("safe1", "safe", 95),
        summary("crit2", "critical", 70),
        summary("crit1", "critical", 60),
        summary("caut", "caution", 78),
        summary("none", "none", null),
      ],
      new Set(["safe1", "crit2", "crit1", "caut", "none"])
    )
    expect(out.map((m) => m.subject)).toEqual(["CRIT1", "CRIT2", "CAUT"])
    expect(out).toHaveLength(MAX_MARGINS)
    expect(out[0]).toEqual({
      subject: "CRIT1",
      sentence: "crit1 sentence",
      state: "critical",
    })
  })
  it("only includes subjects that have a class today", () => {
    const out = tightestMargins(
      [summary("a", "critical", 50), summary("b", "safe", 90)],
      new Set(["b"])
    )
    expect(out.map((m) => m.subject)).toEqual(["B"])
  })
})

const slot = (over: Partial<TodaySlot> = {}): TodaySlot => ({
  id: "s1",
  startTime: "10:00",
  endTime: "11:00",
  room: "B204",
  subjectId: "sub1",
  subjectName: "Data Structures",
  cancelled: false,
  ...over,
})

describe("buildWidgetPayload", () => {
  const now = new Date("2026-09-30T04:30:00Z")
  const base = {
    date: "2026-09-30",
    nowMinutes: 600,
    now,
    slots: [slot()],
    summaries: [summary("sub1", "safe", 90)],
    tasks: [] as { id: string; title: string; dueAt: Date }[],
  }

  it("lists today's classes and picks the next one", () => {
    const p = buildWidgetPayload(base)
    expect(p.date).toBe("2026-09-30")
    expect(p.classes).toEqual([
      {
        id: "s1",
        startTime: "10:00",
        endTime: "11:00",
        subject: "Data Structures",
        subjectId: "sub1",
        room: "B204",
      },
    ])
    expect(p.nextClass?.id).toBe("s1")
  })
  it("drops cancelled classes", () => {
    const p = buildWidgetPayload({ ...base, slots: [slot({ cancelled: true })] })
    expect(p.classes).toEqual([])
    expect(p.nextClass).toBeNull()
  })
  it("includes overdue and next-24h tasks, oldest first, capped", () => {
    const mk = (id: string, offsetMin: number) => ({
      id,
      title: id,
      dueAt: new Date(now.getTime() + offsetMin * 60_000),
    })
    const tasks = [
      mk("late", -120),
      mk("soon", 60),
      mk("tomorrow", 23 * 60),
      mk("far", 30 * 60),
      ...Array.from({ length: 8 }, (_, i) => mk(`x${i}`, 120 + i)),
    ]
    const p = buildWidgetPayload({ ...base, tasks })
    expect(p.tasks[0]).toMatchObject({ id: "late", overdue: true })
    expect(p.tasks.find((t) => t.id === "far")).toBeUndefined()
    expect(p.tasks).toHaveLength(MAX_TASKS)
  })
})

describe("etag helpers", () => {
  const payload = {
    date: "2026-09-30",
    nextClass: null,
    classes: [],
    margins: [],
    tasks: [],
  }
  it("is stable for equal payloads and changes when content changes", () => {
    expect(etagFor(payload)).toBe(etagFor({ ...payload }))
    expect(etagFor(payload)).not.toBe(etagFor({ ...payload, date: "2026-10-01" }))
    expect(etagFor(payload)).toMatch(/^"[0-9a-f]{32}"$/)
  })
  it("matches If-None-Match values", () => {
    const tag = etagFor(payload)
    expect(matchesEtag(tag, tag)).toBe(true)
    expect(matchesEtag(`W/${tag}`, tag)).toBe(true)
    expect(matchesEtag(`"other", ${tag}`, tag)).toBe(true)
    expect(matchesEtag("*", tag)).toBe(true)
    expect(matchesEtag('"other"', tag)).toBe(false)
    expect(matchesEtag(null, tag)).toBe(false)
  })
})
