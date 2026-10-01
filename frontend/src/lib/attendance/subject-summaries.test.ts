import { describe, expect, it } from "vitest"
import {
  requiredPctFor,
  summarizeSubject,
  type SubjectAttendanceInput,
} from "@/lib/attendance/subject-summaries"

const base: SubjectAttendanceInput = {
  id: "s1",
  name: "Data Structures",
  minAttendancePct: null,
  manualAttendedAdjust: 0,
  manualTotalAdjust: 0,
  attendanceSetting: null,
}
const P = { status: "PRESENT" as const, sessionStatus: "HELD" as const }
const A = { status: "ABSENT" as const, sessionStatus: "HELD" as const }

describe("requiredPctFor", () => {
  it("prefers the per-subject setting, then the override, then the profile", () => {
    expect(
      requiredPctFor(
        { minAttendancePct: 70, attendanceSetting: { minThreshold: 80 } },
        75
      )
    ).toBe(80)
    expect(
      requiredPctFor({ minAttendancePct: 70, attendanceSetting: null }, 75)
    ).toBe(70)
    expect(
      requiredPctFor({ minAttendancePct: null, attendanceSetting: null }, 75)
    ).toBe(75)
  })
  it("is null when nothing sets a requirement", () => {
    expect(
      requiredPctFor({ minAttendancePct: null, attendanceSetting: null }, null)
    ).toBeNull()
  })
})

describe("summarizeSubject", () => {
  it("reports a safe subject with classes to spare", () => {
    const records = [...Array(9).fill(P), A]
    const r = summarizeSubject(base, records, 75)
    expect(r.summary.state).toBe("safe")
    expect(r.summary.canBunk).toBe(2)
    expect(r.sentence).toBe("2 classes to spare")
    expect(r.subjectId).toBe("s1")
    expect(r.name).toBe("Data Structures")
  })
  it("reports a critical subject with the recovery count", () => {
    const records = [...Array(6).fill(P), ...Array(4).fill(A)]
    const r = summarizeSubject(base, records, 75)
    expect(r.summary.state).toBe("critical")
    expect(r.sentence).toBe("Below requirement — attend 6 in a row to recover")
  })
  it("ignores unmarked and cancelled sessions", () => {
    const records = [
      P,
      { status: null, sessionStatus: "HELD" as const },
      { status: "ABSENT" as const, sessionStatus: "CANCELLED" as const },
    ]
    const r = summarizeSubject(base, records, 75)
    expect(r.summary.attended).toBe(1)
    expect(r.summary.total).toBe(1)
  })
  it("adds manual carry-over adjustments", () => {
    const r = summarizeSubject(
      { ...base, manualAttendedAdjust: 8, manualTotalAdjust: 10 },
      [P],
      75
    )
    expect(r.summary.attended).toBe(9)
    expect(r.summary.total).toBe(11)
  })
  it("has no state when there is no requirement", () => {
    const r = summarizeSubject(base, [P], null)
    expect(r.summary.state).toBe("none")
    expect(r.sentence).toBe("No attendance requirement set")
  })
})
