import { afterEach, describe, expect, it, vi } from "vitest"
import { webBetaEnabled } from "./web-beta"
afterEach(() => vi.unstubAllEnvs())
describe("local web beta registration fence", () => {
  it("requires development and an explicit flag", () => {
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("NEXT_PUBLIC_WEB_BETA", "true")
    expect(webBetaEnabled()).toBe(true)
    vi.stubEnv("NEXT_PUBLIC_WEB_BETA", "false")
    expect(webBetaEnabled()).toBe(false)
  })
  it("cannot enable production registration", () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("NEXT_PUBLIC_WEB_BETA", "true")
    expect(webBetaEnabled()).toBe(false)
  })
})
