import { beforeEach, describe, expect, it, vi } from "vitest"
import { NextRequest, type NextFetchEvent } from "next/server"

const m = vi.hoisted(() => ({ userId: vi.fn(), allowed: vi.fn() }))

vi.mock("@clerk/nextjs/server", async (original) => ({
  ...(await original<object>()),
  clerkMiddleware:
    (run: (auth: () => Promise<object>, req: Request) => unknown) =>
    (req: Request) =>
      run(async () => ({ userId: m.userId() }), req),
}))
vi.mock("@/lib/auth/launch-gate-clerk", () => ({
  launchGate: { isAllowed: m.allowed },
}))

async function status(path: string, method = "GET") {
  const { default: middleware } = await import("./middleware")
  const res = (await middleware(
    new NextRequest(`https://vespor.app${path}`, { method }),
    {} as NextFetchEvent
  )) as Response | undefined
  return res?.status ?? 200 // no answer means the request goes on
}

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_x")
  vi.stubEnv("DEV_AUTH_BYPASS", "")
  m.userId.mockReturnValue(null)
  m.allowed.mockResolvedValue(true)
})

describe("middleware", () => {
  it("answers 401 for every private route without a session", async () => {
    for (const p of [
      "/api/subjects",
      "/api/user/me",
      "/api/health/x",
      "/api/new",
    ]) {
      expect(await status(p)).toBe(401)
    }
  })

  it("lets the public pages, webhooks and jobs through", async () => {
    for (const p of [
      "/",
      "/privacy",
      "/terms",
      "/delete-account",
      "/api/health",
      "/api/webhooks/clerk",
      "/api/cron/digest",
    ]) {
      expect(await status(p)).toBe(200)
    }
  })

  it("applies the launch gate to signed-in students", async () => {
    m.userId.mockReturnValue("user_1")
    expect(await status("/api/subjects")).toBe(200)
    m.allowed.mockResolvedValue(false)
    expect(await status("/api/subjects")).toBe(403)
  })

  it("refuses switched-off features even when signed in", async () => {
    m.userId.mockReturnValue("user_1")
    expect(await status("/api/ai/usage")).toBe(403)
  })

  it("fails closed when sign-in is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "")
    expect(await status("/api/subjects")).toBe(503)
    expect(await status("/privacy")).toBe(200)
  })
})
