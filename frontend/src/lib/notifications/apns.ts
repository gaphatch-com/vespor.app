import { createSign } from "node:crypto"
import { connect } from "node:http2"
import type { PushMessage, SendOutcome } from "@/lib/notifications/fcm"

// Apple Push Notification service, token-based auth (.p8 key). The iOS app
// registers its raw APNs device token, so iPhones are reached here directly,
// with no Firebase SDK in the app; Android and web stay on FCM.

// Apple accepts a provider token for up to an hour and rejects one refreshed
// more than every 20 minutes; 50 minutes sits safely between the two.
const TOKEN_TTL_MS = 50 * 60 * 1000

const b64url = (input: string | Buffer) =>
  Buffer.from(input).toString("base64url")

export function signApnsJwt(
  keyP8: string,
  keyId: string,
  teamId: string,
  nowSeconds: number
): string {
  const header = b64url(JSON.stringify({ alg: "ES256", kid: keyId }))
  const claims = b64url(JSON.stringify({ iss: teamId, iat: nowSeconds }))
  const signer = createSign("SHA256")
  signer.update(`${header}.${claims}`)
  // JWS wants the raw r||s signature, not DER.
  const signature = signer.sign({ key: keyP8, dsaEncoding: "ieee-p1363" })
  return `${header}.${claims}.${b64url(signature)}`
}

/**
 * The screen a notification opens, as the app's `vespor://` link. Pushes are
 * written with web paths (shared with FCM); this is the one translation.
 */
export function appLinkFor(url: string | undefined): string {
  if (url?.startsWith("vespor://")) return url
  const parts = (url ?? "").split("/").filter(Boolean)
  const [first, id] = parts
  if (first === "plan") return "vespor://plan"
  if (first === "tasks" && id) return `vespor://task/${encodeURIComponent(id)}`
  if (first === "subjects" && id) {
    return `vespor://subject/${encodeURIComponent(id)}`
  }
  return "vespor://today"
}

export function buildApnsPayload(m: PushMessage) {
  return {
    aps: { alert: { title: m.title, body: m.body }, sound: "default" },
    link: appLinkFor(m.url),
  }
}

// Only reasons that are about this one device may delete its token. Topic and
// auth errors are ours and would otherwise wipe every iPhone's registration.
export function classifyApnsFailure(
  status: number,
  bodyText: string
): "unregistered" | "auth" | "failed" {
  if (status === 410) return "unregistered"
  let reason: string | undefined
  try {
    reason = (JSON.parse(bodyText) as { reason?: string }).reason
  } catch {
    return "failed"
  }
  if (status === 403) return "auth"
  if (status === 400 && reason === "BadDeviceToken") return "unregistered"
  return "failed"
}

export type ApnsRequest = {
  host: string
  path: string
  headers: Record<string, string>
  body: string
}
export type ApnsResponse = { status: number; body: string }
export type ApnsTransport = (req: ApnsRequest) => Promise<ApnsResponse>

interface ClientOptions {
  keyP8: string
  keyId: string
  teamId: string
  bundleId: string
  production: boolean
  send?: ApnsTransport
  now?: () => number
}

export function createApnsClient(opts: ClientOptions) {
  const send = opts.send ?? http2Transport
  const now = opts.now ?? Date.now
  const host = opts.production
    ? "https://api.push.apple.com"
    : "https://api.sandbox.push.apple.com"
  let cached: { token: string; at: number } | null = null

  function providerToken(): string {
    if (cached && now() - cached.at < TOKEN_TTL_MS) return cached.token
    const token = signApnsJwt(
      opts.keyP8,
      opts.keyId,
      opts.teamId,
      Math.floor(now() / 1000)
    )
    cached = { token, at: now() }
    return token
  }

  return {
    async send(
      deviceToken: string,
      message: PushMessage
    ): Promise<SendOutcome> {
      try {
        const res = await send({
          host,
          path: `/3/device/${deviceToken}`,
          headers: {
            authorization: `bearer ${providerToken()}`,
            "apns-topic": opts.bundleId,
            "apns-push-type": "alert",
            "apns-priority": "10",
            "content-type": "application/json",
          },
          body: JSON.stringify(buildApnsPayload(message)),
        })
        if (res.status === 200) return "sent"
        const kind = classifyApnsFailure(res.status, res.body)
        if (kind === "auth") cached = null
        console.error("[apns] send failed", res.status, res.body.slice(0, 200))
        return kind === "unregistered" ? "unregistered" : "failed"
      } catch (err) {
        console.error("[apns] transport error:", err)
        return "failed"
      }
    },
  }
}

/** One HTTP/2 request (APNs speaks HTTP/2 only; fetch is HTTP/1.1). */
function http2Transport(req: ApnsRequest): Promise<ApnsResponse> {
  return new Promise((resolve, reject) => {
    const session = connect(req.host)
    session.on("error", reject)
    const stream = session.request({
      ":method": "POST",
      ":path": req.path,
      ...req.headers,
    })
    stream.setTimeout(10_000, () => {
      stream.close()
      session.close()
      reject(new Error("APNs request timed out"))
    })
    let status = 0
    let body = ""
    stream.on("response", (h) => {
      status = Number(h[":status"])
    })
    stream.setEncoding("utf8")
    stream.on("data", (chunk: string) => {
      body += chunk
    })
    stream.on("end", () => {
      session.close()
      resolve({ status, body })
    })
    stream.on("error", (err) => {
      session.close()
      reject(err)
    })
    stream.end(req.body)
  })
}
