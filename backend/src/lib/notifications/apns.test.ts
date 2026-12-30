import { createPublicKey, createVerify, generateKeyPairSync } from "node:crypto"
import { describe, expect, it, vi } from "vitest"
import {
  appLinkFor,
  buildApnsPayload,
  classifyApnsFailure,
  createApnsClient,
  signApnsJwt,
} from "@/lib/notifications/apns"

const { privateKey, publicKey } = generateKeyPairSync("ec", {
  namedCurve: "prime256v1",
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
})

function decode(part: string) {
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8"))
}

describe("signApnsJwt", () => {
  it("builds a verifiable ES256 provider token", () => {
    const jwt = signApnsJwt(privateKey, "KEY123", "TEAM456", 1_000)
    const [h, c, s] = jwt.split(".")
    expect(decode(h)).toEqual({ alg: "ES256", kid: "KEY123" })
    expect(decode(c)).toEqual({ iss: "TEAM456", iat: 1_000 })
    const ok = createVerify("SHA256")
      .update(`${h}.${c}`)
      .verify(
        { key: createPublicKey(publicKey), dsaEncoding: "ieee-p1363" },
        Buffer.from(s, "base64url")
      )
    expect(ok).toBe(true)
  })
})

describe("appLinkFor", () => {
  it("maps web paths to the app's vespor:// links", () => {
    expect(appLinkFor("/digest")).toBe("vespor://today")
    expect(appLinkFor(undefined)).toBe("vespor://today")
    expect(appLinkFor("/plan")).toBe("vespor://plan")
    expect(appLinkFor("/tasks")).toBe("vespor://today")
    expect(appLinkFor("/tasks/abc")).toBe("vespor://task/abc")
    expect(appLinkFor("/subjects/s1")).toBe("vespor://subject/s1")
    expect(appLinkFor("/attendance")).toBe("vespor://today")
  })

  it("passes app links through unchanged", () => {
    expect(appLinkFor("vespor://subject/s9")).toBe("vespor://subject/s9")
  })
})

describe("buildApnsPayload", () => {
  it("puts the text in aps.alert and the screen in link", () => {
    expect(
      buildApnsPayload({ title: "Morning", body: "2 classes", url: "/plan" })
    ).toEqual({
      aps: { alert: { title: "Morning", body: "2 classes" }, sound: "default" },
      link: "vespor://plan",
    })
  })
})

describe("classifyApnsFailure", () => {
  it("treats only device-specific rejections as dead tokens", () => {
    expect(classifyApnsFailure(410, '{"reason":"Unregistered"}')).toBe(
      "unregistered"
    )
    expect(classifyApnsFailure(400, '{"reason":"BadDeviceToken"}')).toBe(
      "unregistered"
    )
    // Our misconfiguration, not the student's device: never delete for it.
    expect(
      classifyApnsFailure(400, '{"reason":"DeviceTokenNotForTopic"}')
    ).toBe("failed")
    expect(classifyApnsFailure(403, '{"reason":"InvalidProviderToken"}')).toBe(
      "auth"
    )
    expect(classifyApnsFailure(500, "not json")).toBe("failed")
  })
})

describe("createApnsClient", () => {
  const base = {
    keyP8: privateKey,
    keyId: "KEY123",
    teamId: "TEAM456",
    bundleId: "com.vespor.ios",
    production: false,
  }

  it("posts to the sandbox host with topic, push type and bearer token", async () => {
    const send = vi.fn().mockResolvedValue({ status: 200, body: "" })
    const client = createApnsClient({ ...base, send, now: () => 5_000_000 })
    const outcome = await client.send("abcd", { title: "T", body: "B" })
    expect(outcome).toBe("sent")
    const req = send.mock.calls[0][0]
    expect(req.host).toBe("https://api.sandbox.push.apple.com")
    expect(req.path).toBe("/3/device/abcd")
    expect(req.headers["apns-topic"]).toBe("com.vespor.ios")
    expect(req.headers["apns-push-type"]).toBe("alert")
    expect(req.headers.authorization).toMatch(/^bearer /)
    expect(JSON.parse(req.body).aps.alert).toEqual({ title: "T", body: "B" })
  })

  it("uses the production host and reuses its token for 50 minutes", async () => {
    const send = vi.fn().mockResolvedValue({ status: 200, body: "" })
    let t = 0
    const client = createApnsClient({
      ...base,
      production: true,
      send,
      now: () => t,
    })
    await client.send("a", { title: "T", body: "B" })
    t = 49 * 60 * 1000
    await client.send("b", { title: "T", body: "B" })
    t = 51 * 60 * 1000
    await client.send("c", { title: "T", body: "B" })
    const auth = send.mock.calls.map((c) => c[0].headers.authorization)
    expect(send.mock.calls[0][0].host).toBe("https://api.push.apple.com")
    expect(auth[0]).toBe(auth[1])
    expect(auth[2]).not.toBe(auth[1])
  })

  it("reports dead tokens and survives transport errors", async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce({ status: 410, body: '{"reason":"Unregistered"}' })
      .mockRejectedValueOnce(new Error("socket hang up"))
    const client = createApnsClient({ ...base, send })
    expect(await client.send("a", { title: "T", body: "B" })).toBe(
      "unregistered"
    )
    expect(await client.send("b", { title: "T", body: "B" })).toBe("failed")
  })
})
