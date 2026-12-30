import { afterEach, describe, expect, it, vi } from "vitest"
import { sentryConfigured, sentryOptions } from "./sentry"

afterEach(() => vi.unstubAllEnvs())

describe("sentry", () => {
  it("is off without a DSN", () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "")
    expect(sentryConfigured()).toBe(false)
  })

  it("keeps student data out of error reports", () => {
    expect(sentryOptions().dataCollection).toMatchObject({
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    })
  })
})
