import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { sendEmail, emailConfigured } from "@/lib/notifications/email"
import { sendPush, pushConfigured } from "@/lib/notifications/notify"
import { buildDigest, isDueNow, localDate, type DueReason } from "@/lib/notifications/digest"
import { renderDigestHtml, renderDigestPush } from "@/lib/notifications/digest-render"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// The daily briefing cron.
//
// This handler is BUILT to run hourly (DEC-035): one run per hour, asking each
// user whether their own clock now reads their chosen digestTime. That is what
// lets a single schedule serve every timezone, and it is why the idempotency
// key is the user's LOCAL date — extra invocations are harmless by design.
//
// ⚠️ It is currently SCHEDULED DAILY, at `30 1 * * *` in frontend/vercel.json.
// Vercel's Hobby plan refuses any cron running more than once a day, and the
// refusal fails the entire deploy, not just the cron. 01:30 UTC is 07:00 IST —
// the default digestTime for the India-first launch market — so IST users are
// served at the right local hour and users elsewhere only get a briefing if
// their chosen hour happens to coincide with that one run.
//
// To restore the intended behaviour, either move to a Vercel plan that allows
// sub-daily crons and set the schedule back to `0 * * * *`, or drive this
// endpoint hourly from outside Vercel (a GitHub Actions `schedule` can curl it
// with CRON_SECRET at no cost) and drop the `crons` block entirely.
//
// Academic until then: sendEmail and sendPush both no-op without
// RESEND_API_KEY / FCM_PROJECT_ID + FCM_SERVICE_ACCOUNT_JSON, none of which are
// configured yet.
//
// Protected by CRON_SECRET (Vercel sends it as a Bearer token).

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Two different budgets, because the two costs are wildly different.
//
// Deciding whether a user is due is pure arithmetic on a row we already have
// (isDueNow), so scanning is cheap and we page through EVERY enabled user.
// Building and sending a digest is ~7 queries plus network, so that is what
// gets capped. At any given hour only about 1/24 of users are due, so this cap
// is far from binding in practice.
//
// An earlier version took a flat 200 rows with no ordering and filtered by hour
// afterwards. Postgres returns rows in roughly physical order, so the same 200
// were examined every run and user 201 would never have received a briefing.
const SCAN_PAGE = 500
const MAX_DIGESTS = 200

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

  const reasons: Record<DueReason, number> = {
    due: 0,
    disabled: 0,
    "wrong-hour": 0,
    "already-sent": 0,
    "no-channel": 0,
  }
  let sent = 0
  let suppressed = 0
  let considered = 0
  let exhausted = false

  // Cursor pagination over every enabled user, ordered so the walk is stable
  // across invocations. userId is @unique on NotificationPref, so it is a
  // valid cursor.
  let cursor: string | undefined

  scan: for (;;) {
    const page = await prisma.notificationPref.findMany({
      where: { digestEnabled: true },
      orderBy: { userId: "asc" },
      take: SCAN_PAGE,
      ...(cursor ? { skip: 1, cursor: { userId: cursor } } : {}),
      select: {
        userId: true,
        digestEnabled: true,
        digestTime: true,
        emailEnabled: true,
        pushEnabled: true,
        lastSentOn: true,
        user: {
          select: {
            email: true,
            studentProfile: { select: { timezone: true } },
          },
        },
      },
    })
    if (page.length === 0) break

    for (const p of page) {
      considered++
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
      } else if (dry) {
        sent++
      } else {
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

      // The budget is on digests built, not rows scanned. Anyone left keeps
      // their place: lastSentOn is untouched for them, so the next hourly run
      // still finds them due.
      if (sent + suppressed >= MAX_DIGESTS) {
        exhausted = true
        break scan
      }
    }

    cursor = page[page.length - 1].userId
    if (page.length < SCAN_PAGE) break
  }

  return NextResponse.json({
    dry,
    considered,
    sent,
    suppressed,
    // true = the digest budget ran out with users still unscanned. If this
    // persists across runs, MAX_DIGESTS needs raising or the work splitting.
    exhausted,
    reasons,
  })
}
