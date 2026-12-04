import { describe, expect, it } from "vitest"
import nextConfig from "../../../next.config.mjs"

// next.config redirects run before middleware, so a redirect on /workspace
// would shut out invited users before the launch gate could check their email.
describe("workspace access", () => {
  it("leaves /workspace to the middleware launch gate", async () => {
    const sources = (await nextConfig.redirects!()).map((r) => r.source)
    expect(sources).not.toContain("/workspace")
    expect(sources).not.toContain("/workspace/:path*")
  })

  it("keeps /onboarding retired outside development", async () => {
    const sources = (await nextConfig.redirects!()).map((r) => r.source)
    expect(sources).toContain("/onboarding")
  })

  it("still retires the old dashboard routes", async () => {
    const sources = (await nextConfig.redirects!()).map((r) => r.source)
    expect(sources).toContain("/dashboard")
  })
})
