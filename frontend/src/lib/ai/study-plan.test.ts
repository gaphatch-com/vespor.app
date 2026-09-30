import { describe, expect, it } from "vitest"
import {
  PlanBody,
  addDaysStr,
  buildPlanPrompt,
  sanitizePlan,
  validatePlanRequest,
  type Interval,
} from "@/lib/ai/study-plan"

describe("addDaysStr", () => {
  it("adds days across month ends", () => {
    expect(addDaysStr("2026-09-30", 1)).toBe("2026-10-01")
    expect(addDaysStr("2026-09-30", 28)).toBe("2026-10-28")
  })
})

describe("PlanBody", () => {
  const ok = {
    subjectIds: ["s1"],
    examDates: [{ subjectId: "s1", date: "2026-10-10" }],
    hoursPerDay: 3,
  }
  it("accepts a valid request", () => {
    expect(PlanBody.safeParse(ok).success).toBe(true)
  })
  it("rejects unknown fields, bad hours and bad dates", () => {
    expect(PlanBody.safeParse({ ...ok, extra: 1 }).success).toBe(false)
    expect(PlanBody.safeParse({ ...ok, hoursPerDay: 0 }).success).toBe(false)
    expect(PlanBody.safeParse({ ...ok, hoursPerDay: 13 }).success).toBe(false)
    expect(
      PlanBody.safeParse({
        ...ok,
        examDates: [{ subjectId: "s1", date: "10/10/2026" }],
      }).success
    ).toBe(false)
    expect(PlanBody.safeParse({ ...ok, subjectIds: [] }).success).toBe(false)
  })
})

describe("validatePlanRequest", () => {
  const body = {
    subjectIds: ["s1", "s2"],
    examDates: [
      { subjectId: "s1", date: "2026-10-10" },
      { subjectId: "s2", date: "2026-10-20" },
    ],
    hoursPerDay: 4,
  }
  it("defaults the start to today and ends on the last exam", () => {
    expect(validatePlanRequest(body, "2026-09-30")).toEqual({
      ok: true,
      startDate: "2026-09-30",
      endDate: "2026-10-20",
    })
  })
  it("rejects a start in the past", () => {
    expect(
      validatePlanRequest({ ...body, startDate: "2026-09-29" }, "2026-09-30")
    ).toEqual({ ok: false, error: "start_in_past" })
  })
  it("rejects an exam for a subject that was not selected", () => {
    expect(
      validatePlanRequest(
        { ...body, examDates: [{ subjectId: "zzz", date: "2026-10-10" }] },
        "2026-09-30"
      )
    ).toEqual({ ok: false, error: "exam_subject_not_selected" })
  })
  it("rejects exams before the start or past the 28-day horizon", () => {
    expect(
      validatePlanRequest(
        { ...body, examDates: [{ subjectId: "s1", date: "2026-09-29" }] },
        "2026-09-30"
      )
    ).toEqual({ ok: false, error: "exam_out_of_range" })
    expect(
      validatePlanRequest(
        { ...body, examDates: [{ subjectId: "s1", date: "2026-11-05" }] },
        "2026-09-30"
      )
    ).toEqual({ ok: false, error: "exam_out_of_range" })
  })
})

const block = (over: Record<string, unknown> = {}) => ({
  date: "2026-10-01",
  startTime: "18:00",
  endTime: "19:30",
  label: "Revise trees",
  subjectId: "s1",
  ...over,
})

function ctx(over: Partial<Parameters<typeof sanitizePlan>[1]> = {}) {
  return {
    startDate: "2026-09-30",
    endDate: "2026-10-10",
    subjectIds: new Set(["s1", "s2"]),
    busyByDate: new Map<string, Interval[]>(),
    maxMinutesPerDay: 180,
    ...over,
  }
}

describe("sanitizePlan", () => {
  it("keeps valid blocks, sorted by date then start", () => {
    const { blocks, dropped } = sanitizePlan(
      { blocks: [block({ startTime: "20:00", endTime: "21:00" }), block()] },
      ctx()
    )
    expect(dropped).toBe(0)
    expect(blocks.map((b) => b.startTime)).toEqual(["18:00", "20:00"])
  })
  it("drops malformed blocks and anything that is not an object list", () => {
    expect(sanitizePlan("nope", ctx())).toEqual({ blocks: [], dropped: 0 })
    const { blocks, dropped } = sanitizePlan(
      { blocks: [block(), { date: "x" }, null, 5] },
      ctx()
    )
    expect(blocks).toHaveLength(1)
    expect(dropped).toBe(3)
  })
  it("drops blocks outside the date range", () => {
    const { blocks } = sanitizePlan(
      { blocks: [block({ date: "2026-09-29" }), block({ date: "2026-10-11" })] },
      ctx()
    )
    expect(blocks).toEqual([])
  })
  it("drops blocks outside study hours, too short, too long, or reversed", () => {
    const { blocks } = sanitizePlan(
      {
        blocks: [
          block({ startTime: "05:00", endTime: "06:30" }),
          block({ startTime: "23:00", endTime: "23:45" }),
          block({ startTime: "18:00", endTime: "18:10" }),
          block({ startTime: "10:00", endTime: "14:00" }),
          block({ startTime: "19:00", endTime: "18:00" }),
        ],
      },
      ctx()
    )
    expect(blocks).toEqual([])
  })
  it("drops blocks for subjects the user did not select", () => {
    const { blocks } = sanitizePlan(
      { blocks: [block({ subjectId: "hallucinated" })] },
      ctx()
    )
    expect(blocks).toEqual([])
  })
  it("keeps blocks with no subject", () => {
    const { blocks } = sanitizePlan(
      { blocks: [block({ subjectId: null })] },
      ctx()
    )
    expect(blocks).toHaveLength(1)
    expect(blocks[0].subjectId).toBeNull()
  })
  it("drops blocks that overlap classes or each other", () => {
    const busy = new Map([
      ["2026-10-01", [{ start: 18 * 60 + 30, end: 20 * 60 }]],
    ])
    const { blocks } = sanitizePlan(
      {
        blocks: [
          block(), // 18:00-19:30 overlaps the 18:30-20:00 class
          block({ startTime: "20:00", endTime: "21:00" }),
          block({ startTime: "20:30", endTime: "21:30" }), // overlaps the previous block
        ],
      },
      ctx({ busyByDate: busy })
    )
    expect(blocks.map((b) => b.startTime)).toEqual(["20:00"])
  })
  it("enforces the daily study cap", () => {
    const { blocks } = sanitizePlan(
      {
        blocks: [
          block({ startTime: "08:00", endTime: "10:00" }),
          block({ startTime: "11:00", endTime: "13:00" }), // would reach 240 > 180
          block({ startTime: "14:00", endTime: "15:00" }), // 120 + 60 = 180, allowed
        ],
      },
      ctx()
    )
    expect(blocks.map((b) => b.startTime)).toEqual(["08:00", "14:00"])
  })
})

describe("buildPlanPrompt", () => {
  const p = buildPlanPrompt({
    startDate: "2026-09-30",
    endDate: "2026-10-10",
    hoursPerDay: 3,
    subjects: [
      {
        id: "s1",
        name: "Data Structures",
        examDate: "2026-10-10",
        mastery: 0.4,
        attendance: "Below requirement",
      },
    ],
    tasks: [{ title: "Lab record", subject: "DBMS", dueAt: "2026-10-02" }],
    busy: ["2026-10-01 10:00-11:00"],
  })
  it("gives the model the ids, dates, limits and a JSON-only contract", () => {
    expect(p.user).toContain("s1")
    expect(p.user).toContain("Data Structures")
    expect(p.user).toContain("2026-10-10")
    expect(p.user).toContain("3 hours")
    expect(p.user).toContain("2026-10-01 10:00-11:00")
    expect(p.user).toContain("Lab record")
    expect(p.system).toMatch(/only valid JSON/i)
    expect(p.user).toContain('"blocks"')
  })
})
