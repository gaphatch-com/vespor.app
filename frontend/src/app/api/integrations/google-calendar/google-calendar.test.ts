import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  decryptToken,
  encryptToken,
  googleCalendarEnabled,
  stateCookieValue,
  toGoogleEvent,
  validState,
} from "@/lib/integrations/google-calendar"
import { GET as status, DELETE as disconnect } from "./route"
import { GET as connect } from "./connect/route"
import { GET as callback } from "./callback/route"
import { GET as events } from "./events/route"

const db = vi.hoisted(() => ({
  findFirst: vi.fn(),
  deleteMany: vi.fn(),
  upsert: vi.fn(),
}))
vi.mock("@/lib/prisma", () => ({ prisma: { integration: db } }))
vi.mock("@/lib/auth/api-auth", () => ({
  serviceConfigured: () => true,
  getCurrentUserId: async () => "u1",
}))

const base = "https://app.test/api/integrations/google-calendar"
const fetchMock = vi.fn()

function switchOn() {
  vi.stubEnv("GOOGLE_CALENDAR", "true")
  vi.stubEnv("NEXT_PUBLIC_WEB_BETA", "")
  vi.stubEnv("GOOGLE_CLIENT_ID", "id")
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret")
  vi.stubEnv("GOOGLE_TOKEN_KEY", "test-key")
}

beforeEach(() => {
  switchOn()
  vi.stubGlobal("fetch", fetchMock)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe("switched off", () => {
  it.each([
    ["GOOGLE_CALENDAR", ""],
    ["NEXT_PUBLIC_WEB_BETA", "true"],
    ["GOOGLE_CLIENT_ID", ""],
    ["GOOGLE_CLIENT_SECRET", ""],
    ["GOOGLE_TOKEN_KEY", ""],
  ])("refuses every entry point when %s=%j", async (name, value) => {
    vi.stubEnv(name, value)
    expect(googleCalendarEnabled()).toBe(false)
    expect(await (await status()).json()).toEqual({
      enabled: false,
      connected: false,
    })
    expect((await connect(new Request(`${base}/connect`))).status).toBe(403)
    expect(
      (await callback(new NextRequest(`${base}/callback?code=c&state=s`)))
        .status
    ).toBe(403)
    expect((await events(new Request(`${base}/events`))).status).toBe(403)
    expect(db.findFirst).not.toHaveBeenCalled()
    expect(db.upsert).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("still revokes and removes a stored token on disconnect", async () => {
    const refreshToken = encryptToken("refresh", "u1")
    vi.stubEnv("GOOGLE_CALENDAR", "")
    db.findFirst.mockResolvedValue({ userId: "u1", refreshToken })
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }))
    expect((await disconnect()).status).toBe(200)
    expect(String(fetchMock.mock.calls[0][1].body)).toBe("token=refresh")
    expect(db.deleteMany).toHaveBeenCalledWith({
      where: { userId: "u1", provider: "google_calendar" },
    })
  })
})

describe("disconnect", () => {
  it("keeps the row when Google does not confirm", async () => {
    db.findFirst.mockResolvedValue({
      userId: "u1",
      refreshToken: encryptToken("refresh", "u1"),
    })
    fetchMock.mockResolvedValue(new Response("{}", { status: 500 }))
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect((await disconnect()).status).toBe(502)
    expect(db.deleteMany).not.toHaveBeenCalled()
  })
})

describe("callback", () => {
  it("stores nothing when the state does not match", async () => {
    const res = await callback(
      new NextRequest(`${base}/callback?code=c&state=forged`, {
        headers: { cookie: "vespor_google_state=real.u1" },
      })
    )
    expect(res.headers.get("location")).toBe(
      "https://app.test/workspace?google=failed"
    )
    expect(fetchMock).not.toHaveBeenCalled()
    expect(db.upsert).not.toHaveBeenCalled()
  })

  it("binds the state to the student who started", () => {
    const cookie = stateCookieValue("u1", "s")
    expect(validState(cookie, "s", "u1")).toBe(true)
    expect(validState(cookie, "s", "u2")).toBe(false)
    expect(validState(undefined, "s", "u1")).toBe(false)
  })
})

describe("stored token", () => {
  it("is not readable in the row and only opens for its owner", () => {
    const stored = encryptToken("refresh", "u1")
    expect(stored).not.toContain("refresh")
    expect(decryptToken(stored, "u1")).toBe("refresh")
    expect(() => decryptToken(stored, "u2")).toThrow()
  })
})

describe("events", () => {
  it("rejects a range longer than a month view", async () => {
    const res = await events(
      new Request(
        `${base}/events?from=2027-01-01T00:00:00Z&to=2027-06-01T00:00:00Z`
      )
    )
    expect(res.status).toBe(400)
  })

  it("maps timed, all-day and cancelled events", () => {
    expect(
      toGoogleEvent({
        id: "a",
        start: { date: "2027-01-02" },
        end: { date: "2027-01-03" },
      })
    ).toMatchObject({ title: "(No title)", allDay: true })
    expect(
      toGoogleEvent({
        id: "b",
        summary: "Lab",
        htmlLink: "javascript:alert(1)",
        start: { dateTime: "2027-01-02T09:00:00+05:30" },
        end: { dateTime: "2027-01-02T10:00:00+05:30" },
      })
    ).toMatchObject({ title: "Lab", allDay: false, url: null })
    expect(toGoogleEvent({ id: "c", status: "cancelled" })).toBeNull()
  })
})
