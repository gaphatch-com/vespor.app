import { describe, expect, it } from "vitest"
import { blankToNull, ProfilePatch, validTimezone } from "./user-profile"

describe("ProfilePatch", () => {
  it("accepts a full college and personal update", () => {
    const parsed = ProfilePatch.safeParse({
      name: "Nisham",
      stream: "ENGINEERING",
      universityName: "NMAM Institute of Technology",
      branch: "Computer Science",
      year: 3,
      batch: "2023-2027",
      rollNumber: "4NM23CS101",
      timezone: "Asia/Kolkata",
      minAttendancePct: 75,
    })
    expect(parsed.success).toBe(true)
  })
  it("rejects fields the user must not set", () => {
    expect(ProfilePatch.safeParse({ plan: "PRO" }).success).toBe(false)
    expect(ProfilePatch.safeParse({ email: "a@b.c" }).success).toBe(false)
  })
  it("rejects out-of-range values", () => {
    expect(ProfilePatch.safeParse({ year: 0 }).success).toBe(false)
    expect(ProfilePatch.safeParse({ minAttendancePct: 101 }).success).toBe(
      false
    )
    expect(ProfilePatch.safeParse({ name: "   " }).success).toBe(false)
    expect(ProfilePatch.safeParse({ stream: "ARTS" }).success).toBe(false)
  })
  it("allows clearing optional fields with null", () => {
    expect(
      ProfilePatch.safeParse({
        branch: null,
        year: null,
        minAttendancePct: null,
      }).success
    ).toBe(true)
  })
})

describe("helpers", () => {
  it("validates timezones", () => {
    expect(validTimezone("Asia/Kolkata")).toBe(true)
    expect(validTimezone("Mars/Olympus")).toBe(false)
  })
  it("turns blanks into null", () => {
    expect(blankToNull("  ")).toBeNull()
    expect(blankToNull(" CSE ")).toBe("CSE")
    expect(blankToNull(undefined)).toBeNull()
  })
})
