import { createSign } from "node:crypto"

// Firebase Cloud Messaging HTTP v1. The legacy `fcm/send` endpoint with a
// server key is retired; v1 authenticates with an OAuth2 access token minted
// from a service-account key. iOS devices are reached through FCM as well
// (an APNs key is uploaded to the Firebase project), so one path serves both.

export type ServiceAccount = { client_email: string; private_key: string }
export type PushMessage = { title: string; body: string; url?: string }
export type SendOutcome = "sent" | "unregistered" | "failed"

const SCOPE = "https://www.googleapis.com/auth/firebase.messaging"
const TOKEN_URL = "https://oauth2.googleapis.com/token"
const REFRESH_MARGIN_MS = 5 * 60 * 1000

const b64url = (input: string | Buffer) =>
  Buffer.from(input).toString("base64url")

export function signServiceAccountJwt(
  sa: ServiceAccount,
  nowSeconds: number
): string {
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))
  const claims = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: SCOPE,
      aud: TOKEN_URL,
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    })
  )
  const signer = createSign("RSA-SHA256")
  signer.update(`${header}.${claims}`)
  const signature = signer.sign(sa.private_key)
  return `${header}.${claims}.${b64url(signature)}`
}

export function buildFcmMessage(token: string, m: PushMessage) {
  return {
    message: {
      token,
      notification: { title: m.title, body: m.body },
      // FCM v1 data values must all be strings.
      data: { url: m.url ?? "/digest" },
      android: { priority: "HIGH" as const },
      apns: { payload: { aps: { sound: "default" } } },
    },
  }
}

interface FcmErrorBody {
  error?: {
    status?: string
    message?: string
    details?: { errorCode?: string }[]
  }
}

// Only a token FCM says is dead may be deleted. INVALID_ARGUMENT alone is not
// enough: it is also what a malformed message of ours looks like, and deleting
// every user's token because we shipped a bad payload would silently end push.
export function classifyFcmFailure(
  status: number,
  bodyText: string
): "unregistered" | "auth" | "failed" {
  if (status === 401 || status === 403) return "auth"
  let parsed: FcmErrorBody | null = null
  try {
    parsed = JSON.parse(bodyText) as FcmErrorBody
  } catch {
    return "failed"
  }
  const err = parsed?.error
  const codes = Array.isArray(err?.details)
    ? err.details.map((d) => d?.errorCode).filter(Boolean)
    : []
  if (codes.includes("UNREGISTERED")) return "unregistered"
  if (
    status === 400 &&
    err?.status === "INVALID_ARGUMENT" &&
    typeof err.message === "string" &&
    /registration token/i.test(err.message)
  ) {
    return "unregistered"
  }
  return "failed"
}

interface ClientOptions {
  projectId: string
  serviceAccount: ServiceAccount
  fetchImpl?: typeof fetch
  now?: () => number
}

export function createFcmClient(opts: ClientOptions) {
  const doFetch = opts.fetchImpl ?? fetch
  const now = opts.now ?? Date.now
  let cached: { token: string; expiresAt: number } | null = null

  async function accessToken(force = false): Promise<string> {
    if (!force && cached && now() < cached.expiresAt - REFRESH_MARGIN_MS) {
      return cached.token
    }
    const assertion = signServiceAccountJwt(
      opts.serviceAccount,
      Math.floor(now() / 1000)
    )
    const res = await doFetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }).toString(),
      // A hung upstream must fail fast rather than ride the serverless limit.
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) throw new Error(`FCM token exchange failed: ${res.status}`)
    const json = (await res.json()) as {
      access_token: string
      expires_in: number
    }
    cached = {
      token: json.access_token,
      expiresAt: now() + json.expires_in * 1000,
    }
    return cached.token
  }

  function post(deviceToken: string, message: PushMessage, bearer: string) {
    return doFetch(
      `https://fcm.googleapis.com/v1/projects/${opts.projectId}/messages:send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${bearer}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildFcmMessage(deviceToken, message)),
        signal: AbortSignal.timeout(10_000),
      }
    )
  }

  async function send(
    deviceToken: string,
    message: PushMessage
  ): Promise<SendOutcome> {
    try {
      let res = await post(deviceToken, message, await accessToken())
      if (res.status === 401 || res.status === 403) {
        res = await post(deviceToken, message, await accessToken(true))
      }
      if (res.ok) return "sent"
      const text = await res.text()
      return classifyFcmFailure(res.status, text) === "unregistered"
        ? "unregistered"
        : "failed"
    } catch (err) {
      console.error("[fcm] send failed:", err)
      return "failed"
    }
  }

  return { send }
}
