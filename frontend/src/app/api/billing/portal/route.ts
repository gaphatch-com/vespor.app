import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import { getStripe, stripeConfigured } from "@/lib/stripe"

function appUrl(req: Request) {
  return (process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin).replace(
    /\/$/,
    ""
  )
}

// POST /api/billing/portal — open the Stripe customer portal to manage/cancel
// the subscription. Returns { url }.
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

  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const sub = await prisma.subscription.findUnique({ where: { userId } })
  if (sub?.provider !== "STRIPE" || !sub.customerId) {
    return NextResponse.json(
      { error: "No Stripe customer for this user" },
      { status: 400 }
    )
  }

  const session = await getStripe().billingPortal.sessions.create({
    customer: sub.customerId,
    return_url: `${appUrl(req)}/settings`,
  })

  return NextResponse.json({ url: session.url })
}
