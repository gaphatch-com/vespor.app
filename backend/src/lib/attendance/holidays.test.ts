import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/prisma", () => ({ prisma: {} }))

import { countSessions } from "@/lib/attendance/bunk-calculator"
import { asDates, cancelOnHolidays } from "./holidays"

const day = (d: string) => new Date(`${d}T00:00:00.000Z`)
const records = [
  { date: day("2027-01-13"), status: "PRESENT", sessionStatus: "SCHEDULED" },
  { date: day("2027-01-14"), status: "ABSENT", sessionStatus: "SCHEDULED" },
  { date: day("2027-01-14"), status: null, sessionStatus: "SCHEDULED" },
] as const

describe("holidays and attendance", () => {
  it("leaves a holiday's classes out of attended and total", () => {
    const counted = cancelOnHolidays([...records], new Set(["2027-01-14"]))
    expect(countSessions(counted as never)).toMatchObject({
      attended: 1,
      total: 1,
    })
  })

  it("changes nothing without holidays, and never the originals", () => {
    const input = [...records]
    expect(cancelOnHolidays(input, new Set())).toBe(input)
    cancelOnHolidays(input, new Set(["2027-01-14"]))
    expect(input[1].sessionStatus).toBe("SCHEDULED")
  })

  it("turns day keys into date-column values", () => {
    expect(asDates(new Set(["2027-01-14"]))).toEqual([day("2027-01-14")])
  })
})
