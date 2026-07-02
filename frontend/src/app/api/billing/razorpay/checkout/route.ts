import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/api-auth"
import {
  getRazorpay,
  razorpayConfigured,
  RAZORPAY_PLANS,
  RAZORPAY_TOTAL_COUNT,
  type RazorpayInterval,
} from "@/lib/razorpay"

// POST /api/billing/razorpay/checkout — create a Razorpay subscription and
// return its hosted checkout URL. Body: { interval: "monthly" | "yearly" }.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  if (!razorpayConfigured()) {
    return NextResponse.json(
      { error: "Billing not configured" },
      { status: 503 }
    )
  }

  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  let interval: RazorpayInterval = "monthly"
  try {
    const body = (await req.json()) as { interval?: string }
    if (body.interval === "yearly") interval = "yearly"
  } catch {
    // default to monthly
  }

  const planId = RAZORPAY_PLANS[interval]
  if (!planId) {
    return NextResponse.json(
      { error: `No plan configured for ${interval}` },
      { status: 503 }
    )
  }

  const subscription = await getRazorpay().subscriptions.create({
    plan_id: planId,
    total_count: RAZORPAY_TOTAL_COUNT[interval],
    customer_notify: 1,
    notes: { userId: user.id },
  })

  // Record the pending subscription so the webhook can map it back to the user.
  await prisma.subscription.upsert({
    where: { userId: user.id },
    update: { provider: "RAZORPAY", subscriptionRef: subscription.id },
    create: {
      userId: user.id,
      plan: "FREE",
      status: "ACTIVE",
      provider: "RAZORPAY",
      subscriptionRef: subscription.id,
    },
  })

  return NextResponse.json({
    subscriptionId: subscription.id,
    url: subscription.short_url,
    keyId: process.env.RAZORPAY_KEY_ID,
  })
}
