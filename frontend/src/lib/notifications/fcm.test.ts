import { createPublicKey, createVerify, generateKeyPairSync } from "node:crypto"
import { describe, expect, it, vi } from "vitest"
import {
  buildFcmMessage,
  classifyFcmFailure,
  createFcmClient,
  signServiceAccountJwt,
} from "@/lib/notifications/fcm"

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
})
const sa = {
  client_email: "svc@proj.iam.gserviceaccount.com",
  private_key: privateKey,
}

function decode(part: string) {
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8"))
}

describe("signServiceAccountJwt", () => {
  it("builds a verifiable RS256 assertion with the FCM scope", () => {
    const jwt = signServiceAccountJwt(sa, 1_000)
    const [h, c, s] = jwt.split(".")
    expect(decode(h)).toEqual({ alg: "RS256", typ: "JWT" })
    expect(decode(c)).toEqual({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: 1_000,
      exp: 1_000 + 3600,
    })
    const ok = createVerify("RSA-SHA256")
      .update(`${h}.${c}`)
      .verify(createPublicKey(publicKey), Buffer.from(s, "base64url"))
    expect(ok).toBe(true)
  })
})

describe("buildFcmMessage", () => {
  it("wraps token, notification, string-only data, and platform hints", () => {
    const m = buildFcmMessage("tok", { title: "T", body: "B", url: "/plan" })
    expect(m.message.token).toBe("tok")
    expect(m.message.notification).toEqual({ title: "T", body: "B" })
    expect(m.message.data).toEqual({ url: "/plan" })
    expect(m.message.android.priority).toBe("HIGH")
    expect(m.message.apns.payload.aps.sound).toBe("default")
  })
  it("defaults the deep link to /digest", () => {
    expect(
      buildFcmMessage("t", { title: "a", body: "b" }).message.data.url
    ).toBe("/digest")
  })
})

describe("classifyFcmFailure", () => {
  it("flags UNREGISTERED error codes", () => {
    const body = JSON.stringify({
      error: {
        status: "NOT_FOUND",
        details: [
          {
            "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError",
            errorCode: "UNREGISTERED",
          },
        ],
      },
    })
    expect(classifyFcmFailure(404, body)).toBe("unregistered")
  })
  it("flags an invalid registration token", () => {
    const body = JSON.stringify({
      error: {
        status: "INVALID_ARGUMENT",
        message: "The registration token is not a valid FCM registration token",
      },
    })
    expect(classifyFcmFailure(400, body)).toBe("unregistered")
  })
  it("does not treat a malformed message as a dead token", () => {
    const body = JSON.stringify({
      error: {
        status: "INVALID_ARGUMENT",
        message: "Invalid JSON payload received. Unknown name",
      },
    })
    expect(classifyFcmFailure(400, body)).toBe("failed")
  })
  it("flags auth failures", () => {
    expect(classifyFcmFailure(401, "{}")).toBe("auth")
    expect(classifyFcmFailure(403, "")).toBe("auth")
  })
  it("treats other or unparseable errors as failed", () => {
    expect(classifyFcmFailure(500, "boom")).toBe("failed")
  })
})

function res(status: number, body: unknown) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
  })
}
const tokenOk = () => res(200, { access_token: "AT", expires_in: 3600 })
const asFetch = (fn: unknown) => fn as typeof fetch

describe("createFcmClient", () => {
  it("exchanges a token then sends, and reuses the token", async () => {
    const calls: string[] = []
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      calls.push(String(url))
      return String(url).includes("oauth2")
        ? tokenOk()
        : res(200, { name: "m" })
    })
    const c = createFcmClient({
      projectId: "proj",
      serviceAccount: sa,
      fetchImpl: asFetch(fetchImpl),
      now: () => 0,
    })
    expect(await c.send("d1", { title: "a", body: "b" })).toBe("sent")
    expect(await c.send("d2", { title: "a", body: "b" })).toBe("sent")
    expect(calls.filter((u) => u.includes("oauth2"))).toHaveLength(1)
    expect(
      calls.filter((u) => u.includes("/v1/projects/proj/messages:send"))
    ).toHaveLength(2)
  })

  it("sends the bearer token and a v1 body", async () => {
    let seen: { headers?: HeadersInit; body?: BodyInit | null } = {}
    const fetchImpl = vi.fn(
      async (url: string | URL | Request, init?: RequestInit) => {
        if (String(url).includes("oauth2")) return tokenOk()
        seen = { headers: init?.headers, body: init?.body }
        return res(200, {})
      }
    )
    const c = createFcmClient({
      projectId: "proj",
      serviceAccount: sa,
      fetchImpl: asFetch(fetchImpl),
      now: () => 0,
    })
    await c.send("dev", { title: "Hi", body: "There" })
    expect((seen.headers as Record<string, string>).Authorization).toBe(
      "Bearer AT"
    )
    expect(JSON.parse(String(seen.body)).message.token).toBe("dev")
  })

  it("refreshes the token once on a 401 and retries", async () => {
    let sends = 0
    let tokens = 0
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      if (String(url).includes("oauth2")) {
        tokens++
        return tokenOk()
      }
      sends++
      return sends === 1 ? res(401, {}) : res(200, {})
    })
    const c = createFcmClient({
      projectId: "p",
      serviceAccount: sa,
      fetchImpl: asFetch(fetchImpl),
      now: () => 0,
    })
    expect(await c.send("d", { title: "a", body: "b" })).toBe("sent")
    expect(tokens).toBe(2)
    expect(sends).toBe(2)
  })

  it("re-exchanges after the cached token nears expiry", async () => {
    let tokens = 0
    let t = 0
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      if (String(url).includes("oauth2")) {
        tokens++
        return tokenOk()
      }
      return res(200, {})
    })
    const c = createFcmClient({
      projectId: "p",
      serviceAccount: sa,
      fetchImpl: asFetch(fetchImpl),
      now: () => t,
    })
    await c.send("d", { title: "a", body: "b" })
    t = 3600 * 1000 - 4 * 60_000 // inside the 5-minute refresh margin
    await c.send("d", { title: "a", body: "b" })
    expect(tokens).toBe(2)
  })

  it("reports unregistered tokens", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) =>
      String(url).includes("oauth2")
        ? tokenOk()
        : res(404, {
            error: {
              status: "NOT_FOUND",
              details: [{ errorCode: "UNREGISTERED" }],
            },
          })
    )
    const c = createFcmClient({
      projectId: "p",
      serviceAccount: sa,
      fetchImpl: asFetch(fetchImpl),
      now: () => 0,
    })
    expect(await c.send("d", { title: "a", body: "b" })).toBe("unregistered")
  })

  it("returns failed instead of throwing when the network fails", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("network down")
    })
    const c = createFcmClient({
      projectId: "p",
      serviceAccount: sa,
      fetchImpl: asFetch(fetchImpl),
      now: () => 0,
    })
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(await c.send("d", { title: "a", body: "b" })).toBe("failed")
    spy.mockRestore()
  })
})
