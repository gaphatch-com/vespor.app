import { headers } from "next/headers"
import { NextResponse } from "next/server"
import type { WebhookEvent } from "@clerk/nextjs/server"
import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { revokeGoogleCalendar } from "@/lib/integrations/google-calendar-store"
import { verifyClerkWebhook } from "@/lib/auth/clerk-webhook"
import { relinkUserByVerifiedEmail } from "@/lib/auth/clerk-relink"
import { sendEmail, waitlistEmail, welcomeEmail } from "@/lib/notifications/email"
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// Clerk → Supabase user sync. Configure in Clerk → Webhooks with events
// user.created, user.updated, user.deleted (BUILD_PLAN §5.2). The signing secret
// is CLERK_WEBHOOK_SECRET. Verified with svix; unverified requests are rejected.

export async function POST(req: Request) {
  // IP-based, ahead of signature verification: the signature check is the
  // real gate, this just caps the compute spent on garbage/volumetric spam.
  const limit = checkRateLimit(
    `${getClientIp(req)}:webhooks-clerk`,
    RATE_LIMITS.webhook.limit,
    RATE_LIMITS.webhook.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const secret = process.env.CLERK_WEBHOOK_SECRET
  if (!secret) {
    return NextResponse.json(
      { error: "CLERK_WEBHOOK_SECRET not configured" },
      { status: 503 }
    )
  }

  const headerPayload = await headers()
  const svixId = headerPayload.get("svix-id")
  const svixTimestamp = headerPayload.get("svix-timestamp")
  const svixSignature = headerPayload.get("svix-signature")

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: "Missing svix headers" }, { status: 400 })
  }

  const body = await req.text()

  let evt: WebhookEvent
  try {
    evt = verifyClerkWebhook(secret, body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    })
  } catch (err) {
    console.error("Clerk webhook verification failed:", err)
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  try {
    switch (evt.type) {
      case "user.created":
      case "user.updated": {
        const {
          id,
          email_addresses,
          primary_email_address_id,
          first_name,
          last_name,
          image_url,
        } = evt.data
        const primary =
          email_addresses.find((e) => e.id === primary_email_address_id) ??
          email_addresses[0]
        const email = primary?.email_address
        if (!email) {
          return NextResponse.json(
            { error: "No email on user" },
            { status: 400 }
          )
        }
        const name = [first_name, last_name].filter(Boolean).join(" ") || null

        // Existing student on a new Clerk instance (DEC-054): move their row
        // to this clerkId first, so the upsert below updates it instead of
        // colliding on the unique email.
        const known = await prisma.user.findUnique({
          where: { clerkId: id },
          select: { id: true },
        })
        const relinked =
          !known && primary?.verification?.status === "verified"
            ? await relinkUserByVerifiedEmail(id, email)
            : null

        try {
          await prisma.user.upsert({
            where: { clerkId: id },
            update: { email, name, avatarUrl: image_url || null },
            create: {
              clerkId: id,
              email,
              name,
              avatarUrl: image_url || null,
              subscription: { create: { plan: "FREE", status: "ACTIVE" } },
            },
          })
        } catch (err) {
          // Email owned by another row and the relink was refused (or the
          // address is unverified). Retrying won't change that — acknowledge
          // so svix stops redelivering, and leave a trail.
          if (
            err instanceof Prisma.PrismaClientKnownRequestError &&
            err.code === "P2002"
          ) {
            console.warn(
              `Clerk webhook: ${id} email collides with an existing user; skipped`
            )
            return NextResponse.json({
              received: true,
              skipped: "email-conflict",
            })
          }
          throw err
        }
        // Welcome email on first creation only (no-op until Resend is configured).
        // Not for a relinked student — they aren't new, just on a new instance.
        if (evt.type === "user.created" && !relinked) {
          const { subject, html } =
            process.env.LAUNCH_GATE === "off" ? welcomeEmail(name) : waitlistEmail()
          await sendEmail({ to: email, subject, html })
        }
        break
      }
      case "user.deleted": {
        if (evt.data.id) {
          await revokeGoogleCalendar({ clerkId: evt.data.id })
          await prisma.user.deleteMany({ where: { clerkId: evt.data.id } })
        }
        break
      }
      default:
        // Ignore other event types
        break
    }
  } catch (err) {
    console.error("Clerk webhook handler error:", err)
    return NextResponse.json({ error: "Handler failed" }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
