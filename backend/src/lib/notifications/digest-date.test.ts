import { describe, expect, it, vi } from "vitest"
vi.mock("@/lib/prisma", () => ({ prisma: {} }))
import { zonedMidnight } from "./digest"

describe("digest civil-day boundaries", () => {
  it.each([
    ["2026-11-01", "Asia/Kolkata", "2026-10-31T18:30:00.000Z"],
    ["2026-07-01", "America/New_York", "2026-07-01T04:00:00.000Z"],
    ["2026-01-15", "America/New_York", "2026-01-15T05:00:00.000Z"],
    ["2026-07-01", "Europe/London", "2026-06-30T23:00:00.000Z"],
    ["2026-11-01", "Etc/UTC", "2026-11-01T00:00:00.000Z"],
  ])("maps %s in %s to the real midnight instant", (day, zone, expected) => {
    expect(zonedMidnight(day, zone).toISOString()).toBe(expected)
  })
})
