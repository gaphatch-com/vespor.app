import { describe, expect, it, vi } from "vitest"
import {
  createLaunchGate,
  isGateDisabled,
  parseEmailList,
} from "@/lib/auth/launch-gate"

describe("parseEmailList", () => {
  it("lowercases, trims and drops empties", () => {
    expect(parseEmailList(" A@x.com, ,b@Y.com ,")).toEqual([
      "a@x.com",
      "b@y.com",
    ])
  })
  it("handles undefined", () => {
    expect(parseEmailList(undefined)).toEqual([])
  })
})

describe("isGateDisabled", () => {
  it("is true only for off", () => {
    expect(isGateDisabled({ LAUNCH_GATE: "off" })).toBe(true)
    expect(isGateDisabled({ LAUNCH_GATE: " OFF " })).toBe(true)
    expect(isGateDisabled({ LAUNCH_GATE: "on" })).toBe(false)
    expect(isGateDisabled({ LAUNCH_GATE: "false" })).toBe(false)
    expect(isGateDisabled({})).toBe(false)
  })
})

function gate(
  emails: string[],
  env: Record<string, string | undefined>,
  clock = { t: 0 }
) {
  const fetchVerifiedEmails = vi.fn(async () => emails)
  const g = createLaunchGate({
    fetchVerifiedEmails,
    getEnv: () => env,
    now: () => clock.t,
  })
  return { g, fetchVerifiedEmails, clock }
}

describe("createLaunchGate", () => {
  it("allows everyone and skips the lookup when the gate is off", async () => {
    const { g, fetchVerifiedEmails } = gate(["x@x.com"], { LAUNCH_GATE: "off" })
    expect(await g.isAllowed("u1")).toBe(true)
    expect(fetchVerifiedEmails).not.toHaveBeenCalled()
  })

  it("allows an admin email when on", async () => {
    const { g } = gate(["Admin@X.com"], { ADMIN_EMAILS: "admin@x.com" })
    expect(await g.isAllowed("u1")).toBe(true)
  })

  it("allows a beta email when on", async () => {
    const { g } = gate(["tester@x.com"], { BETA_EMAILS: "tester@x.com" })
    expect(await g.isAllowed("u1")).toBe(true)
  })

  it("blocks everyone else when on", async () => {
    const { g } = gate(["random@x.com"], {
      ADMIN_EMAILS: "admin@x.com",
      BETA_EMAILS: "tester@x.com",
    })
    expect(await g.isAllowed("u1")).toBe(false)
  })

  it("blocks when both lists are empty", async () => {
    const { g } = gate(["random@x.com"], {})
    expect(await g.isAllowed("u1")).toBe(false)
  })

  it("caches per user for five minutes, then refetches", async () => {
    const { g, fetchVerifiedEmails, clock } = gate(["tester@x.com"], {
      BETA_EMAILS: "tester@x.com",
    })
    await g.isAllowed("u1")
    clock.t = 4 * 60_000
    await g.isAllowed("u1")
    expect(fetchVerifiedEmails).toHaveBeenCalledTimes(1)
    clock.t = 5 * 60_000 + 1
    await g.isAllowed("u1")
    expect(fetchVerifiedEmails).toHaveBeenCalledTimes(2)
  })

  it("caches negative results too", async () => {
    const { g, fetchVerifiedEmails } = gate(["random@x.com"], {
      BETA_EMAILS: "tester@x.com",
    })
    await g.isAllowed("u1")
    await g.isAllowed("u1")
    expect(fetchVerifiedEmails).toHaveBeenCalledTimes(1)
  })

  it("fails closed on lookup error and does not cache the failure", async () => {
    const fetchVerifiedEmails = vi
      .fn<(id: string) => Promise<string[]>>()
      .mockRejectedValueOnce(new Error("clerk down"))
      .mockResolvedValueOnce(["tester@x.com"])
    const g = createLaunchGate({
      fetchVerifiedEmails,
      getEnv: () => ({ BETA_EMAILS: "tester@x.com" }),
      now: () => 0,
    })
    expect(await g.isAllowed("u1")).toBe(false)
    expect(await g.isAllowed("u1")).toBe(true)
  })

  it("flipping the flag to off takes effect immediately despite the cache", async () => {
    let env: Record<string, string | undefined> = {}
    const g = createLaunchGate({
      fetchVerifiedEmails: async () => ["random@x.com"],
      getEnv: () => env,
      now: () => 0,
    })
    expect(await g.isAllowed("u1")).toBe(false)
    env = { LAUNCH_GATE: "off" }
    expect(await g.isAllowed("u1")).toBe(true)
  })
})
