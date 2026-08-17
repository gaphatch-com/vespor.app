import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import {
  getStripe,
  stripeConfigured,
  STRIPE_PRICES,
  type BillingInterval,
} from "@/lib/payments/stripe"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// .strict() rejects any field not listed here.
const Body = z
  .object({
    interval: z.enum(["monthly", "yearly"]).optional(),
  })
  .strict()

function appUrl(req: Request) {
  return (process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin).replace(
    /\/$/,
    ""
  )
}

// POST /api/billing/stripe/checkout — start a Student Pro subscription.
// Body: { interval: "monthly" | "yearly" }. Returns { url } to redirect to.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  if (!stripeConfigured()) {
    return NextResponse.json(
      { error: "Billing not configured" },
      { status: 503 }
    )
  }

  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${user.id}:billing:checkout`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let interval: BillingInterval = "monthly"
  try {
    const raw = await req.json()
    const parsed = Body.safeParse(raw)
    if (parsed.success && parsed.data.interval === "yearly") interval = "yearly"
  } catch {
    // default to monthly on an empty/invalid body
  }

  const priceId = STRIPE_PRICES[interval]
  if (!priceId) {
    return NextResponse.json(
      { error: `No price configured for ${interval}` },
      { status: 503 }
    )
  }

  const stripe = getStripe()
  const sub = await prisma.subscription.findUnique({
    where: { userId: user.id },
  })

  // Reuse an existing Stripe customer, or create one keyed to our user id.
  let customerId = sub?.provider === "STRIPE" ? sub.customerId : null
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      name: user.name ?? undefined,
      metadata: { userId: user.id },
    })
    customerId = customer.id
    await prisma.subscription.upsert({
      where: { userId: user.id },
      update: { provider: "STRIPE", customerId },
      create: {
        userId: user.id,
        plan: "FREE",
        status: "ACTIVE",
        provider: "STRIPE",
        customerId,
      },
    })
  }

  const base = appUrl(req)
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    client_reference_id: user.id,
    metadata: { userId: user.id },
    subscription_data: { metadata: { userId: user.id } },
    success_url: `${base}/settings?upgrade=success`,
    cancel_url: `${base}/pricing?upgrade=cancelled`,
    allow_promotion_codes: true,
  })

  return NextResponse.json({ url: session.url })
}
