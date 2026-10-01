import { describe, expect, it } from "vitest"
import { slotAppliesOn } from "@/lib/schedule/today-slots"

const d = (s: string) => new Date(`${s}T00:00:00.000Z`)

describe("slotAppliesOn", () => {
  it("applies when there is no window", () => {
    expect(
      slotAppliesOn({ effectiveFrom: null, effectiveTo: null }, "2026-09-30")
    ).toBe(true)
  })
  it("is inclusive at both ends", () => {
    const slot = { effectiveFrom: d("2026-09-01"), effectiveTo: d("2026-09-30") }
    expect(slotAppliesOn(slot, "2026-09-01")).toBe(true)
    expect(slotAppliesOn(slot, "2026-09-30")).toBe(true)
  })
  it("does not apply before the start or after the end", () => {
    const slot = { effectiveFrom: d("2026-09-10"), effectiveTo: d("2026-09-20") }
    expect(slotAppliesOn(slot, "2026-09-09")).toBe(false)
    expect(slotAppliesOn(slot, "2026-09-21")).toBe(false)
  })
  it("handles an open-ended window", () => {
    expect(
      slotAppliesOn(
        { effectiveFrom: d("2026-09-10"), effectiveTo: null },
        "2027-01-01"
      )
    ).toBe(true)
    expect(
      slotAppliesOn(
        { effectiveFrom: null, effectiveTo: d("2026-09-10") },
        "2026-09-11"
      )
    ).toBe(false)
  })
})
