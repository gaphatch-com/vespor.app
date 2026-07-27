import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { sendEmail, emailConfigured } from "@/lib/email"
import { sendPush, pushConfigured } from "@/lib/notify"
import { buildDigest, isDueNow, localDate, type DueReason } from "@/lib/digest"
import { renderDigestHtml, renderDigestPush } from "@/lib/digest-render"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/rate-limit"

// The daily briefing cron. Registered in frontend/vercel.json as:
//   { "path": "/api/cron/digest", "schedule": "0 * * * *" }
//
// HOURLY, not nightly. One nightly run cannot serve users in more than one
// timezone: 03:00 UTC is the middle of the night for some of them and the
// middle of the afternoon for others. Instead this runs every hour and asks
// each user whether their OWN clock now reads their chosen digest hour.
//
// Protected by CRON_SECRET (Vercel sends it as a Bearer token).

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/** How many users one invocation will process. Keeps a growing user base from
 *  walking into the function timeout; the next hourly run picks up the rest. */
const BATCH = 200

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  // With no secret set, allow it in dev only. Production without a secret must
  // stay closed rather than fall open.
  if (!secret) return process.env.NODE_ENV !== "production"
  return req.headers.get("authorization") === `Bearer ${secret}`
}

export async function GET(req: Request) {
  // IP-based, ahead of the secret check: the bearer token is the real gate,
  // this just caps the compute spent on repeated unauthorized probing.
  const limit = checkRateLimit(
    `${getClientIp(req)}:cron-digest`,
    RATE_LIMITS.cron.limit,
    RATE_LIMITS.cron.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ skipped: "not configured" })
  }

  // ?dry=1 runs the whole selection and assembly but sends nothing — the way
  // to check "who would get one right now" without mailing anybody.
  const dry = new URL(req.url).searchParams.get("dry") === "1"
  const now = new Date()

  const prefs = await prisma.notificationPref.findMany({
    where: { digestEnabled: true },
    take: BATCH,
    select: {
      userId: true,
      digestEnabled: true,
      digestTime: true,
      emailEnabled: true,
      pushEnabled: true,
      lastSentOn: true,
      user: {
        select: { email: true, studentProfile: { select: { timezone: true } } },
      },
    },
  })

  const reasons: Record<DueReason, number> = {
    due: 0,
    disabled: 0,
    "wrong-hour": 0,
    "already-sent": 0,
    "no-channel": 0,
  }
  let sent = 0
  let suppressed = 0

  for (const p of prefs) {
    const timezone = p.user.studentProfile?.timezone ?? "Asia/Kolkata"
    const { due, reason } = isDueNow(p, timezone, now)
    reasons[reason]++
    if (!due) continue

    const digest = await buildDigest(p.userId, now, timezone)

    // Silence is the feature. A briefing with nothing in it trains people to
    // stop opening the ones that do.
    if (digest.isEmpty) {
      suppressed++
      if (!dry) {
        // Still stamp the day, or every subsequent hour re-derives an empty
        // digest for this user until midnight.
        await prisma.notificationPref.update({
          where: { userId: p.userId },
          data: { lastSentOn: localDate(now, timezone) },
        })
      }
      continue
    }

    if (dry) {
      sent++
      continue
    }

    if (p.emailEnabled && emailConfigured() && p.user.email) {
      const { subject, html } = renderDigestHtml(digest)
      await sendEmail({ to: p.user.email, subject, html })
    }
    if (p.pushEnabled && pushConfigured()) {
      const { title, body } = renderDigestPush(digest)
      await sendPush(p.userId, { title, body, url: "/digest" })
    }

    await prisma.notificationPref.update({
      where: { userId: p.userId },
      data: { lastSentOn: localDate(now, timezone) },
    })
    sent++
  }

  return NextResponse.json({
    dry,
    considered: prefs.length,
    sent,
    suppressed,
    reasons,
  })
}
