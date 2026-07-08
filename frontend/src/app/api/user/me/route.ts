import { NextResponse } from "next/server"
import type { StudentStream } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/api-auth"

// Returns the current user's DB record (auto-created on first access if the
// Clerk webhook hasn't synced yet), with student profile and subscription.
// Used by the use-user hook.
export async function GET() {
  if (!serviceConfigured()) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 })
  }

  const base = await getOrCreateCurrentUser()
  if (!base) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { id: base.id },
    include: { studentProfile: true, subscription: true },
  })
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  // BigInt (storageUsed) isn't JSON-serializable — coerce to number.
  return NextResponse.json({ ...user, storageUsed: Number(user.storageUsed) }, {
    headers: { "Cache-Control": "private, max-age=120, stale-while-revalidate=300" },
  })
}

const STREAM_MAP: Record<string, StudentStream> = {
  ENGINEERING: "ENGINEERING",
  MEDICAL: "MEDICAL",
  COMMERCE: "COMMERCE",
  OTHER: "OTHER",
}

// Update profile fields the user can change post-onboarding (currently just
// stream — the backfill path for users who onboarded before streams existed).
export async function PATCH(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 })
  }

  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  let body: { stream?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  const stream = body.stream ? STREAM_MAP[body.stream] : undefined
  if (body.stream && !stream) {
    return NextResponse.json({ error: "Invalid stream" }, { status: 400 })
  }

  const profile = await prisma.studentProfile.upsert({
    where: { userId: user.id },
    update: { ...(stream ? { stream } : {}) },
    create: { userId: user.id, stream: stream ?? null },
  })
  return NextResponse.json({ ok: true, stream: profile.stream })
}
