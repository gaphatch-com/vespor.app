import crypto from "crypto"
import { NextResponse } from "next/server"
import { Prisma, type SubscriptionStatus } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { getRazorpay } from "@/lib/payments/razorpay"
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

  // Headers are not covered by Razorpay's body HMAC. Key replay protection to
  // the verified payload itself: changing/omitting x-razorpay-event-id must not
  // turn a captured active event into a new entitlement grant.
  const eventId = `body:${crypto.createHash("sha256").update(body).digest("hex")}`

  try {
    const existing = await prisma.subscription.findFirst({
      where: { subscriptionRef: entity.id },
    })
    const userId = existing?.userId ?? entity.notes?.userId
    if (!userId) {
      console.error("Razorpay webhook: no user for subscription", { subscriptionId: entity.id })
      return NextResponse.json({ received: true })
    }

    // Reconcile against the provider's current subscription, not the captured
    // event's historical status. This also covers delayed/out-of-order events
    // and first replays after switching from the old header-based dedup keys.
    const current = await getRazorpay().subscriptions.fetch(entity.id)
    const { status, pro } = mapStatus(current.status ?? "")
    const plan = pro ? "PRO" : "FREE"
    const currentPeriodEnd = current.current_end
      ? new Date(current.current_end * 1000)
      : null

    // Persist the signed-body fingerprint and entitlement changes together.
    // The unique key aborts a replay before any subscription mutation runs.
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
