import { describe, expect, it } from "vitest"
import { DAY_BY_INDEX, dayOfWeekFor } from "@/lib/time/day-of-week"

describe("dayOfWeekFor", () => {
  it("maps calendar dates to weekdays", () => {
    expect(dayOfWeekFor("2026-09-30")).toBe("WED")
    expect(dayOfWeekFor("2026-10-04")).toBe("SUN")
    expect(dayOfWeekFor("2026-10-05")).toBe("MON")
  })
  it("indexes Sunday first", () => {
    expect(DAY_BY_INDEX[0]).toBe("SUN")
    expect(DAY_BY_INDEX[6]).toBe("SAT")
  })
})
