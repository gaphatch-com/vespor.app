import { describe, expect, it } from "vitest"
import { countSessions } from "./bunk-calculator"

describe("manual attendance adjustments", () => {
  it("clamps attended to the counted total", () => {
    expect(countSessions([{ status: "PRESENT" }], { attended: 5 })).toEqual({
      attended: 1,
      total: 1,
    })
  })
  it("clamps negative totals and attendance to zero", () => {
    expect(
      countSessions([{ status: "PRESENT" }], { total: -3, attended: -4 })
    ).toEqual({ attended: 0, total: 0 })
  })
  it("continues excluding cancelled and unmarked classes", () => {
    expect(
      countSessions([
        { status: "PRESENT", sessionStatus: "CANCELLED" },
        { status: null },
        { status: "ABSENT" },
        { status: "LATE" },
      ])
    ).toEqual({ attended: 1, total: 2 })
  })
})
