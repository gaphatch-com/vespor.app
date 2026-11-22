import { NextResponse } from "next/server"
import { z } from "zod"
import {
  cloudConfig,
  firebaseCloudPreviewConfigured,
} from "@/lib/integrations/firebase-web-config"
import { prisma } from "@/lib/prisma"
import { sendEmail, waitlistEmail } from "@/lib/notifications/email"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

export const dynamic = "force-dynamic"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Display offset added to the raw signup count everywhere the number is
// shown (landing counter, waitlist eyebrow, issued queue position), so all
// surfaces agree. Founder-set starting point for the public counter.
const WAITLIST_BASE = 9268

// .strict() rejects any field not listed here (extra/unexpected keys 400 instead
// of being silently ignored or passed through).
const WaitlistBody = z
  .object({
    email: z.string().trim().max(254),
    stream: z.enum(["ENGINEERING", "MEDICAL", "COMMERCE", "OTHER"]).optional(),
    college: z.string().trim().max(200).optional(),
    source: z.string().trim().max(100).optional(),
    website: z.string().max(500).optional(), // honeypot — humans never fill this
  })
  .strict()

// GET /api/waitlist — the live signup count, for the public social-proof
// number on the waitlist page and landing hero. Read-only, briefly cached.
export async function GET(req: Request) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ count: WAITLIST_BASE })
  }
  const limit = checkRateLimit(
    `${getClientIp(req)}:waitlist:count`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  try {
    const count = await prisma.waitlistEntry.count()
    return NextResponse.json(
      { count: WAITLIST_BASE + count, emailSignups: count },
      { headers: { "Cache-Control": "public, max-age=30, s-maxage=60" } }
    )
  } catch {
    return NextResponse.json({ count: WAITLIST_BASE })
  }
}

// Public pre-launch waitlist signup. Idempotent on email (repeat signups
// succeed without revealing whether the email already existed).
export async function POST(req: Request) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Waitlist is not available yet. Please try again later." },
      { status: 503 }
    )
  }

  // IP-based: public signup form, no user session to key rate limiting off.
  const limit = checkRateLimit(
    `${getClientIp(req)}:waitlist`,
    RATE_LIMITS.publicForm.limit,
    RATE_LIMITS.publicForm.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  const parsed = WaitlistBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
  const body = parsed.data

  // Honeypot: bots fill the hidden "website" field — pretend success.
  if (body.website) {
    return NextResponse.json({ ok: true })
  }

  const email = body.email.toLowerCase()
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address" },
      { status: 400 }
    )
  }

  if (firebaseCloudPreviewConfigured) {
    const token = req.headers
      .get("authorization")
      ?.match(/^Bearer ([^\s]+)$/)?.[1]
    if (!token || token.length > 8192) {
      return NextResponse.json(
        { error: "Continue with Google or Apple to join the waitlist." },
        { status: 401 }
      )
    }
    try {
      const project = cloudConfig.projectId
      const claims = JSON.parse(
        Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")
      )
      if (
        claims.aud !== project ||
        claims.iss !== `https://securetoken.google.com/${project}` ||
        !["google.com", "apple.com"].includes(claims.firebase?.sign_in_provider)
      ) {
        return NextResponse.json(
          { error: "Continue with Google or Apple again." },
          { status: 401 }
        )
      }
      const endpoint = new URL(
        "https://identitytoolkit.googleapis.com/v1/accounts:lookup"
      )
      endpoint.searchParams.set("key", cloudConfig.apiKey ?? "")
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      })
      if (response.status >= 500) throw new Error("Firebase is unavailable")
      const data = (await response.json()) as {
        users?: {
          email?: string
          emailVerified?: boolean
          disabled?: boolean
        }[]
      }
      const account = data.users?.[0]
      if (
        !response.ok ||
        !account?.emailVerified ||
        account.disabled ||
        account.email?.toLowerCase() !== email
      ) {
        return NextResponse.json(
          { error: "Sign in again with the email you want to register." },
          { status: 401 }
        )
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        return NextResponse.json(
          { error: "Continue with Google or Apple again." },
          { status: 401 }
        )
      }
      return NextResponse.json(
        {
          error:
            "Email verification is temporarily unavailable. Please try again.",
        },
        { status: 503 }
      )
    }
  }

  const stream = body.stream ?? null
  const college = body.college || null
  const source = body.source || null

  try {
    const existing = await prisma.waitlistEntry.findUnique({
      where: { email },
      select: { id: true },
    })
    await prisma.waitlistEntry.upsert({
      where: { email },
      update: {
        stream: stream ?? undefined,
        college: college ?? undefined,
      },
      create: { email, stream, college, source },
    })
    // Confirmation email only on first signup; no-ops until Resend is configured.
    if (!existing) {
      await sendEmail({ to: email, ...waitlistEmail() })
    }
    // Queue position = base offset + real count, matching the public counter.
    const token = WAITLIST_BASE + (await prisma.waitlistEntry.count())
    return NextResponse.json({ ok: true, token })
  } catch (err) {
    console.error("Waitlist signup failed:", err)
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    )
  }
}
