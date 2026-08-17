import { NextResponse } from "next/server"
import type Stripe from "stripe"
import type { SubscriptionStatus } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { getStripe } from "@/lib/payments/stripe"
import { sendEmail, upgradeEmail } from "@/lib/notifications/email"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// Stripe billing webhook. Configure the endpoint in Stripe → Developers →
// Webhooks (BUILD_PLAN §5.7) with events checkout.session.completed,
// customer.subscription.updated, customer.subscription.deleted. Signature is
// verified with STRIPE_WEBHOOK_SECRET; unverified requests are rejected.

export const runtime = "nodejs"

const STATUS_MAP: Record<string, SubscriptionStatus> = {
  trialing: "TRIALING",
  active: "ACTIVE",
  past_due: "PAST_DUE",
  canceled: "CANCELED",
  unpaid: "EXPIRED",
  incomplete: "PAST_DUE",
  incomplete_expired: "EXPIRED",
  paused: "PAST_DUE",
}

// Sync a Stripe subscription onto our subscription row + the user's plan.
async function applySubscription(customerId: string, sub: Stripe.Subscription) {
  const existing = await prisma.subscription.findFirst({
    where: { customerId },
  })
  const userId =
    existing?.userId ?? (sub.metadata?.userId as string | undefined)
  if (!userId) {
    console.error("Stripe webhook: no user for customer", customerId)
    return
  }

  const status = STATUS_MAP[sub.status] ?? "ACTIVE"
  const plan =
    sub.status === "active" || sub.status === "trialing" ? "PRO" : "FREE"

  // current_period_end lives at the subscription level or on the item, depending
  // on the pinned API version — read defensively so we don't couple to one shape.
  const raw = sub as unknown as {
    current_period_end?: number
    items?: { data?: { current_period_end?: number }[] }
  }
  const periodEndUnix =
    raw.current_period_end ?? raw.items?.data?.[0]?.current_period_end
  const currentPeriodEnd = periodEndUnix ? new Date(periodEndUnix * 1000) : null

  await prisma.subscription.upsert({
    where: { userId },
    update: {
      plan,
      status,
      provider: "STRIPE",
      customerId,
      subscriptionRef: sub.id,
      currentPeriodEnd,
      cancelAtPeriodEnd: sub.cancel_at_period_end ?? false,
    },
    create: {
      userId,
      plan,
      status,
      provider: "STRIPE",
      customerId,
      subscriptionRef: sub.id,
      currentPeriodEnd,
      cancelAtPeriodEnd: sub.cancel_at_period_end ?? false,
    },
  })
  await prisma.user.update({ where: { id: userId }, data: { plan } })
}

export async function POST(req: Request) {
  // IP-based, ahead of signature verification: the signature check is the
  // real gate, this just caps the compute spent on garbage/volumetric spam.
  const limit = checkRateLimit(
    `${getClientIp(req)}:webhooks-stripe`,
    RATE_LIMITS.webhook.limit,
    RATE_LIMITS.webhook.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) {
    return NextResponse.json(
      { error: "STRIPE_WEBHOOK_SECRET not configured" },
      { status: 503 }
    )
  }

  const signature = req.headers.get("stripe-signature")
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature" },
      { status: 400 }
    )
  }

  const body = await req.text()

  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret)
  } catch (err) {
    console.error("Stripe webhook verification failed:", err)
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session
        const customerId =
          typeof session.customer === "string"
            ? session.customer
            : session.customer?.id
        const subId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id
        if (customerId && subId) {
          const sub = await getStripe().subscriptions.retrieve(subId)
          await applySubscription(customerId, sub)
          // Confirmation email (no-op until Resend is configured).
          const dbSub = await prisma.subscription.findFirst({
            where: { customerId },
            include: { user: { select: { email: true, name: true } } },
          })
          if (dbSub?.user?.email) {
            const { subject, html } = upgradeEmail(dbSub.user.name)
            await sendEmail({ to: dbSub.user.email, subject, html })
          }
        }
        break
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription
        const customerId =
          typeof sub.customer === "string" ? sub.customer : sub.customer?.id
        if (customerId) {
          if (event.type === "customer.subscription.deleted") {
            // Downgrade regardless of the reported status on deletion.
            await applySubscription(customerId, { ...sub, status: "canceled" })
          } else {
            await applySubscription(customerId, sub)
          }
        }
        break
      }
      default:
        // Ignore other event types
        break
    }
  } catch (err) {
    console.error("Stripe webhook handler error:", err)
    return NextResponse.json({ error: "Handler failed" }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
