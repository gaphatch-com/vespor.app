import { describe, expect, it } from "vitest"
import {
  MAX_TOKENS_PER_USER,
  RegisterBody,
  UnregisterBody,
  splitByChannel,
  tokenIdsToPrune,
} from "@/lib/notifications/push-tokens"

const goodToken = "a".repeat(64)

describe("RegisterBody", () => {
  it("accepts ios and android", () => {
    expect(
      RegisterBody.safeParse({ token: goodToken, platform: "ios" }).success
    ).toBe(true)
    expect(
      RegisterBody.safeParse({ token: goodToken, platform: "android" }).success
    ).toBe(true)
  })
  it("rejects web and unknown platforms", () => {
    expect(
      RegisterBody.safeParse({ token: goodToken, platform: "web" }).success
    ).toBe(false)
  })
  it("rejects a too-short token", () => {
    expect(
      RegisterBody.safeParse({ token: "short", platform: "ios" }).success
    ).toBe(false)
  })
  it("rejects unknown fields", () => {
    expect(
      RegisterBody.safeParse({
        token: goodToken,
        platform: "ios",
        userId: "someone-else",
      }).success
    ).toBe(false)
  })
  it("trims the token", () => {
    const r = RegisterBody.parse({ token: `  ${goodToken}  `, platform: "ios" })
    expect(r.token).toBe(goodToken)
  })
})

describe("UnregisterBody", () => {
  it("requires a token and nothing else", () => {
    expect(UnregisterBody.safeParse({ token: goodToken }).success).toBe(true)
    expect(UnregisterBody.safeParse({}).success).toBe(false)
    expect(
      UnregisterBody.safeParse({ token: goodToken, extra: 1 }).success
    ).toBe(false)
  })
})

describe("tokenIdsToPrune", () => {
  const mk = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: `t${i}`,
      lastSeenAt: new Date(2026, 0, 1 + i),
    }))

  it("prunes nothing at or under the cap", () => {
    expect(tokenIdsToPrune(mk(MAX_TOKENS_PER_USER))).toEqual([])
  })
  it("prunes the oldest beyond the cap", () => {
    const pruned = tokenIdsToPrune(mk(12))
    expect(pruned.sort()).toEqual(["t0", "t1"])
  })
  it("does not depend on input order", () => {
    const shuffled = mk(12).reverse()
    expect(tokenIdsToPrune(shuffled).sort()).toEqual(["t0", "t1"])
  })
})

describe("splitByChannel", () => {
  const tokens = [
    { token: "i1", platform: "ios" },
    { token: "a1", platform: "android" },
    { token: "w1", platform: "web" },
    { token: "i2", platform: "ios" },
  ]

  it("sends iPhones to APNs and everything else to FCM when both are set up", () => {
    expect(splitByChannel(tokens, { apns: true, fcm: true })).toEqual({
      apns: ["i1", "i2"],
      fcm: ["a1", "w1"],
    })
  })

  it("skips a channel that isn't configured instead of misrouting it", () => {
    expect(splitByChannel(tokens, { apns: false, fcm: true })).toEqual({
      apns: [],
      fcm: ["a1", "w1"],
    })
    expect(splitByChannel(tokens, { apns: true, fcm: false })).toEqual({
      apns: ["i1", "i2"],
      fcm: [],
    })
  })
})
