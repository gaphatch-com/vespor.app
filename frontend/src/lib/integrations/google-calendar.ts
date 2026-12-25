import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto"

// Read-only Google Calendar connection. Not part of the web beta: the code is
// here, switched off. Events are fetched live and never stored.

export const GOOGLE_PROVIDER = "google_calendar"
export const GOOGLE_SCOPE =
  "https://www.googleapis.com/auth/calendar.events.readonly"
export const STATE_COOKIE = "vespor_google_state"
export const CALLBACK_PATH = "/api/integrations/google-calendar/callback"

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
const TOKEN_URL = "https://oauth2.googleapis.com/token"
const REVOKE_URL = "https://oauth2.googleapis.com/revoke"
const EVENTS_URL =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events"
const TIMEOUT_MS = 10_000

export function googleCalendarEnabled() {
  return (
    process.env.GOOGLE_CALENDAR === "true" &&
    process.env.NEXT_PUBLIC_WEB_BETA !== "true" &&
    Boolean(
      process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.GOOGLE_TOKEN_KEY
    )
  )
}

// ── Token encryption (AES-256-GCM) ───────────────────────────────────

function tokenKey() {
  const secret = process.env.GOOGLE_TOKEN_KEY
  if (!secret) throw new Error("GOOGLE_TOKEN_KEY is not set")
  return createHash("sha256").update(secret).digest()
}

// The user id is authenticated with the ciphertext, so a token copied onto
// another user's row does not decrypt.
export function encryptToken(token: string, userId: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", tokenKey(), iv)
  cipher.setAAD(Buffer.from(userId))
  const body = Buffer.concat([cipher.update(token, "utf8"), cipher.final()])
  return [iv, cipher.getAuthTag(), body]
    .map((part) => part.toString("base64"))
    .join(".")
}

export function decryptToken(stored: string, userId: string) {
  const [iv, tag, body] = stored
    .split(".")
    .map((part) => Buffer.from(part, "base64"))
  const decipher = createDecipheriv("aes-256-gcm", tokenKey(), iv, {
    authTagLength: 16,
  })
  decipher.setAAD(Buffer.from(userId))
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(body), decipher.final()]).toString(
    "utf8"
  )
}

// ── OAuth ────────────────────────────────────────────────────────────

export function newState() {
  return randomBytes(32).toString("base64url")
}

// The cookie ties the state to the browser and to the student who started.
export function stateCookieValue(userId: string, state: string) {
  return `${state}.${userId}`
}

export function validState(
  cookie: string | undefined,
  state: string | null,
  userId: string
) {
  if (!cookie || !state) return false
  const expected = Buffer.from(cookie)
  const given = Buffer.from(stateCookieValue(userId, state))
  return expected.length === given.length && timingSafeEqual(expected, given)
}

export function authorizationUrl(redirectUri: string, state: string) {
  const url = new URL(AUTH_URL)
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: redirectUri,
    response_type: "code",
    scope: GOOGLE_SCOPE,
    // offline + consent: Google only returns a refresh token this way.
    access_type: "offline",
    prompt: "consent",
    state,
  }).toString()
  return url.toString()
}

function tokenRequest(params: Record<string, string>) {
  return fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      ...params,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  })
}

/** Returns the refresh token, or null if the student did not grant the scope. */
export async function exchangeCode(code: string, redirectUri: string) {
  const res = await tokenRequest({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
  })
  if (!res.ok) throw new Error(`Google code exchange failed (${res.status})`)
  const data = (await res.json()) as { refresh_token?: string; scope?: string }
  if (!data.scope?.split(" ").includes(GOOGLE_SCOPE)) return null
  return data.refresh_token ?? null
}

/** Returns null when the grant is gone (revoked or expired at Google). */
export async function accessToken(refreshToken: string) {
  const res = await tokenRequest({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  })
  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string
    error?: string
  }
  if (data.error === "invalid_grant") return null
  if (!res.ok || !data.access_token) {
    throw new Error(`Google token refresh failed (${res.status})`)
  }
  return data.access_token
}

/** True once the token no longer works, including if it already did not. */
export async function revokeToken(token: string) {
  const res = await fetch(REVOKE_URL, {
    method: "POST",
    body: new URLSearchParams({ token }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  })
  if (res.ok) return true
  const data = (await res.json().catch(() => ({}))) as { error?: string }
  return data.error === "invalid_token"
}

// ── Events ───────────────────────────────────────────────────────────

export interface GoogleEvent {
  id: string
  title: string
  /** ISO date-time, or YYYY-MM-DD when allDay. */
  start: string
  /** Exclusive when allDay, as Google sends it. */
  end: string
  allDay: boolean
  location: string | null
  description: string | null
  url: string | null
}

interface RawEvent {
  id?: string
  status?: string
  summary?: string
  location?: string
  description?: string
  htmlLink?: string
  start?: { date?: string; dateTime?: string }
  end?: { date?: string; dateTime?: string }
}

export function toGoogleEvent(raw: RawEvent): GoogleEvent | null {
  const start = raw.start?.dateTime ?? raw.start?.date
  const end = raw.end?.dateTime ?? raw.end?.date
  if (!raw.id || !start || !end || raw.status === "cancelled") return null
  return {
    id: raw.id,
    title: raw.summary || "(No title)",
    start,
    end,
    allDay: !raw.start?.dateTime,
    location: raw.location ?? null,
    description: raw.description ?? null,
    url: raw.htmlLink?.startsWith("https://") ? raw.htmlLink : null,
  }
}

const MAX_PAGES = 4

export async function listEvents(token: string, from: string, to: string) {
  const events: GoogleEvent[] = []
  let pageToken: string | undefined
  for (let page = 0; page < MAX_PAGES; page++) {
    const url = new URL(EVENTS_URL)
    url.search = new URLSearchParams({
      timeMin: from,
      timeMax: to,
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "250",
      ...(pageToken ? { pageToken } : {}),
    }).toString()
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    })
    if (!res.ok) throw new Error(`Google events failed (${res.status})`)
    const data = (await res.json()) as {
      items?: RawEvent[]
      nextPageToken?: string
    }
    for (const item of data.items ?? []) {
      const event = toGoogleEvent(item)
      if (event) events.push(event)
    }
    pageToken = data.nextPageToken
    if (!pageToken) break
  }
  return events
}
