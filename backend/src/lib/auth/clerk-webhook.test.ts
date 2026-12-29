import { describe, expect, it } from "vitest"
import { Webhook } from "svix"
import { verifyClerkWebhook } from "./clerk-webhook"

const secret = `whsec_${Buffer.from("test-signing-secret-for-vitest!!").toString("base64")}`
const body = JSON.stringify({ type: "user.deleted", data: { id: "user_1" } })

function signed(at = new Date(), payload = body) {
  return {
    "svix-id": "msg_1",
    "svix-timestamp": String(Math.floor(at.getTime() / 1000)),
    "svix-signature": new Webhook(secret).sign("msg_1", at, payload),
  }
}

describe("verifyClerkWebhook", () => {
  it("returns the event for a valid signature", () => {
    expect(verifyClerkWebhook(secret, body, signed())).toEqual(JSON.parse(body))
  })

  it("rejects a tampered body", () => {
    const tampered = body.replace("user_1", "user_2")
    expect(() => verifyClerkWebhook(secret, tampered, signed())).toThrow()
  })

  it("rejects a forged signature", () => {
    const headers = { ...signed(), "svix-signature": "v1,AAAA" }
    expect(() => verifyClerkWebhook(secret, body, headers)).toThrow()
  })

  it("rejects an old timestamp", () => {
    const old = new Date(Date.now() - 60 * 60 * 1000)
    expect(() => verifyClerkWebhook(secret, body, signed(old))).toThrow()
  })
})
