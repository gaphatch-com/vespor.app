import crypto from "crypto"
import { NextResponse } from "next/server"
import { Prisma, type SubscriptionStatus } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// Razorpay billing webhook. Configure in Razorpay Dashboard → Webhooks
// (BUILD_PLAN §5.6) with subscription.* events. Verified via HMAC-SHA256 of the
// raw body against RAZORPAY_WEBHOOK_SECRET; unverified requests are rejected.

export const runtime = "nodejs"

// Razorpay subscription status → our enum + whether it grants Pro.
function mapStatus(status: string): {
  status: SubscriptionStatus
  pro: boolean
} {
  switch (status) {
    case "active":
    case "authenticated":
    case "charged":
      return { status: "ACTIVE", pro: true }
    case "pending":
    case "halted":
      return { status: "PAST_DUE", pro: false }
    case "cancelled":
      return { status: "CANCELED", pro: false }
    case "completed":
    case "expired":
      return { status: "EXPIRED", pro: false }
    default:
      return { status: "ACTIVE", pro: false }
  }
}

export async function POST(req: Request) {
  // IP-based, ahead of signature verification: the signature check is the
  // real gate, this just caps the compute spent on garbage/volumetric spam.
  const limit = checkRateLimit(
    `${getClientIp(req)}:webhooks-razorpay`,
    RATE_LIMITS.webhook.limit,
    RATE_LIMITS.webhook.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const secret = process.env.RAZORPAY_WEBHOOK_SECRET
  if (!secret) {
    return NextResponse.json(
      { error: "RAZORPAY_WEBHOOK_SECRET not configured" },
      { status: 503 }
    )
  }

  const signature = req.headers.get("x-razorpay-signature")
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 })
  }

  const body = await req.text()
  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex")

  const sigBuf = Buffer.from(signature)
  const expBuf = Buffer.from(expected)
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  let event: {
    event?: string
    payload?: {
      subscription?: {
        entity?: {
          id?: string
          status?: string
          current_end?: number
          notes?: { userId?: string }
        }
      }
    }
  }
  try {
    event = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const entity = event.payload?.subscription?.entity
  if (!entity?.id) {
    return NextResponse.json({ received: true })
  }

  // Per-delivery event id used for replay/idempotency dedup (BUG-018).
  // Header lookup is case-insensitive, same as x-razorpay-signature above.
  // Fail CLOSED if it's missing: the HMAC above signs the body only, not
  // headers, so an attacker replaying a captured body+signature can strip
  // this header without invalidating the signature. Razorpay always sends it
  // per its docs, so rejecting its absence costs nothing on genuine traffic
  // while closing that bypass.
  const eventId = req.headers.get("x-razorpay-event-id")
  if (!eventId) {
    return NextResponse.json({ error: "Missing event id" }, { status: 400 })
  }

  try {
    const existing = await prisma.subscription.findFirst({
      where: { subscriptionRef: entity.id },
    })
    const userId = existing?.userId ?? entity.notes?.userId
    if (!userId) {
      console.error("Razorpay webhook: no user for subscription", entity.id)
      return NextResponse.json({ received: true })
    }

    const { status, pro } = mapStatus(entity.status ?? "")
    const plan = pro ? "PRO" : "FREE"
    const currentPeriodEnd = entity.current_end
      ? new Date(entity.current_end * 1000)
      : null

    // Replay protection (BUG-018). Razorpay signatures carry no timestamp, so a
    // captured valid payload+signature could be replayed to re-grant Pro after a
    // cancel/downgrade. We dedup on Razorpay's per-delivery event id, persisted
    // with a unique (provider, event_id) constraint — cross-instance, since an
    // in-memory cache can't dedup money-bearing events across serverless
    // instances. Keying on the event id (not the billing period_end, which is
    // identical across every event in a period) means a captured `active` event
    // is blocked on replay while a *different* legitimate cancel/downgrade event
    // is never blocked.
    //
    // The marker insert and the subscription/user mutation run in ONE
    // transaction: the insert is the first statement, so a replay hits the
    // unique constraint (P2002) and aborts the tx before any Pro is granted; and
    // if the marker inserts but a downstream write fails, the whole tx rolls
    // back so the event isn't lost to a partial failure and can be reprocessed.
    try {
      await prisma.$transaction(async (tx) => {
        await tx.processedWebhookEvent.create({
          data: { provider: "RAZORPAY", eventId },
        })
        await tx.subscription.upsert({
          where: { userId },
          update: {
            plan,
            status,
            provider: "RAZORPAY",
            subscriptionRef: entity.id,
            currentPeriodEnd,
          },
          create: {
            userId,
            plan,
            status,
            provider: "RAZORPAY",
            subscriptionRef: entity.id,
            currentPeriodEnd,
          },
        })
        await tx.user.update({ where: { id: userId }, data: { plan } })
      })
    } catch (err) {
      // Duplicate delivery of an already-processed event id: idempotent no-op,
      // no mutation ran (the tx aborted on the first statement).
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        return NextResponse.json({ received: true })
      }
      throw err
    }
  } catch (err) {
    console.error("Razorpay webhook handler error:", err)
    return NextResponse.json({ error: "Handler failed" }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
