import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { sendEmail, waitlistEmail } from "@/lib/email"

export const dynamic = "force-dynamic"

const STREAMS = ["ENGINEERING", "MEDICAL", "COMMERCE", "OTHER"]
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Public pre-launch waitlist signup. Idempotent on email (repeat signups
// succeed without revealing whether the email already existed).
export async function POST(req: Request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json(
      { error: "Waitlist is not available yet. Please try again later." },
      { status: 503 }
    )
  }

  let body: {
    email?: string
    stream?: string
    college?: string
    source?: string
    website?: string
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  // Honeypot: bots fill the hidden "website" field — pretend success.
  if (body.website) {
    return NextResponse.json({ ok: true })
  }

  const email = (body.email || "").trim().toLowerCase()
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json(
      { error: "Please enter a valid email address" },
      { status: 400 }
    )
  }

  const stream =
    body.stream && STREAMS.includes(body.stream) ? body.stream : null
  const college = (body.college || "").trim().slice(0, 200) || null
  const source = (body.source || "").trim().slice(0, 100) || null

  try {
    const existing = await prisma.waitlistEntry.findUnique({
      where: { email },
      select: { id: true },
    })
    await prisma.waitlistEntry.upsert({
      where: { email },
      update: { stream: stream ?? undefined, college: college ?? undefined },
      create: { email, stream, college, source },
    })
    // Confirmation email only on first signup; no-ops until Resend is configured.
    if (!existing) {
      void sendEmail({ to: email, ...waitlistEmail() })
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error("Waitlist signup failed:", err)
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    )
  }
}
