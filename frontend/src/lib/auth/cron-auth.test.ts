import { describe, expect, it } from "vitest"
import { isCronAuthorized } from "@/lib/auth/cron-auth"

describe("isCronAuthorized", () => {
  it("accepts the exact bearer secret", () => {
    expect(isCronAuthorized("Bearer s3cret", { CRON_SECRET: "s3cret" })).toBe(
      true
    )
  })
  it("rejects a wrong secret, a missing header, and a different length", () => {
    expect(isCronAuthorized("Bearer nope", { CRON_SECRET: "s3cret" })).toBe(
      false
    )
    expect(isCronAuthorized(null, { CRON_SECRET: "s3cret" })).toBe(false)
    expect(
      isCronAuthorized("Bearer s3cret-extra", { CRON_SECRET: "s3cret" })
    ).toBe(false)
  })
  it("requires the Bearer prefix", () => {
    expect(isCronAuthorized("s3cret", { CRON_SECRET: "s3cret" })).toBe(false)
  })
  it("with no secret: open in development, closed in production", () => {
    expect(isCronAuthorized(null, { NODE_ENV: "development" })).toBe(true)
    expect(isCronAuthorized(null, { NODE_ENV: "production" })).toBe(false)
    expect(isCronAuthorized(null, {})).toBe(false)
    expect(isCronAuthorized("Bearer x", { NODE_ENV: "production" })).toBe(false)
  })
})
