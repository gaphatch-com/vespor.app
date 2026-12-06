import { z } from "zod"

/** Streams a student can pick. COMMERCE exists in the schema but is deferred. */
export const STREAMS = ["ENGINEERING", "MEDICAL", "COMMERCE", "OTHER"] as const

const text = (max: number) => z.string().trim().max(max)

/**
 * Profile fields a signed-in student can edit after onboarding. `.strict()`
 * rejects anything else, so a client cannot write plan, email or other
 * server-owned columns through this route.
 */
export const ProfilePatch = z
  .object({
    name: text(100).min(1).optional(),
    stream: z.enum(STREAMS).optional(),
    universityName: text(200).nullable().optional(),
    branch: text(200).nullable().optional(),
    year: z.number().int().min(1).max(10).nullable().optional(),
    batch: text(50).nullable().optional(),
    rollNumber: text(50).nullable().optional(),
    timezone: text(64).min(1).optional(),
    minAttendancePct: z.number().min(0).max(100).nullable().optional(),
  })
  .strict()

export type ProfilePatchInput = z.infer<typeof ProfilePatch>

/** True when `zone` is an IANA timezone this runtime knows. */
export function validTimezone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/** Empty strings from a form become null so a cleared field clears the column. */
export function blankToNull(value: string | null | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}
