import { NextResponse } from "next/server"
import { blankToNull, ProfilePatch, validTimezone } from "@/lib/user-profile"
import { prisma } from "@/lib/prisma"
import {
  getOrCreateCurrentUser,
  invalidateUserCache,
  serviceConfigured,
} from "@/lib/auth/api-auth"
import { auth, clerkClient } from "@clerk/nextjs/server"
import { createServerSupabaseClient } from "@/lib/integrations/supabase-server"
import { devBypassConfig } from "@/lib/auth/dev-bypass"
import {
  DeleteBody,
  removeUserObjects,
  STORAGE_BUCKET,
} from "@/lib/account-deletion"
import { revokeGoogleCalendar } from "@/lib/integrations/google-calendar-store"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import { paymentsConfigured } from "@/lib/payments/availability"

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

  const limit = checkRateLimit(
    `${base.id}:user-me:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const user = await prisma.user.findUnique({
    where: { id: base.id },
    include: {
      studentProfile: {
        include: { university: { select: { name: true } } },
      },
      subscription: true,
    },
  })
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  // BigInt (storageUsed) isn't JSON-serializable — coerce to number.
  // `paymentsAvailable` lets client upgrade surfaces say "coming soon" instead
  // of offering a checkout that doesn't exist yet (DEC-054).
  return NextResponse.json(
    {
      ...user,
      storageUsed: Number(user.storageUsed),
      paymentsAvailable: paymentsConfigured(),
    },
    {
      headers: {
        "Cache-Control": "private, max-age=120, stale-while-revalidate=300",
      },
    }
  )
}

// Update the profile fields a student can change after onboarding: name, the
// college and course details, and the attendance rule and timezone. The body
// is validated by ProfilePatch (.strict()), so nothing else is writable here.
export async function PATCH(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 })
  }

  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${user.id}:user-me:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
  const parsed = ProfilePatch.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
  const { name, universityName, timezone, ...rest } = parsed.data

  if (timezone && !validTimezone(timezone)) {
    return NextResponse.json({ error: "Unknown timezone" }, { status: 400 })
  }

  // Colleges are typed, not picked: match case-insensitively, create on first
  // use (same rule as onboarding). An empty string clears the college.
  let universityId: string | null | undefined
  if (universityName !== undefined) {
    const typed = blankToNull(universityName)
    if (!typed) universityId = null
    else {
      const match = await prisma.university.findFirst({
        where: { name: { equals: typed, mode: "insensitive" } },
        select: { id: true },
      })
      universityId = match
        ? match.id
        : (
            await prisma.university.create({
              data: { name: typed },
              select: { id: true },
            })
          ).id
    }
  }

  const fields = {
    ...(rest.stream ? { stream: rest.stream } : {}),
    ...(rest.branch !== undefined ? { branch: blankToNull(rest.branch) } : {}),
    ...(rest.year !== undefined ? { year: rest.year } : {}),
    ...(rest.batch !== undefined ? { batch: blankToNull(rest.batch) } : {}),
    ...(rest.rollNumber !== undefined
      ? { rollNumber: blankToNull(rest.rollNumber) }
      : {}),
    ...(rest.minAttendancePct !== undefined
      ? { minAttendancePct: rest.minAttendancePct }
      : {}),
    ...(timezone ? { timezone } : {}),
    ...(universityId !== undefined ? { universityId } : {}),
  }

  const [, profile] = await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: name ? { name } : {},
      select: { id: true },
    }),
    prisma.studentProfile.upsert({
      where: { userId: user.id },
      update: fields,
      create: { userId: user.id, ...fields },
      include: { university: { select: { name: true } } },
    }),
  ])
  const clerkId = (
    await prisma.user.findUnique({
      where: { id: user.id },
      select: { clerkId: true },
    })
  )?.clerkId
  if (clerkId) invalidateUserCache(clerkId)
  return NextResponse.json({
    ok: true,
    name: name ?? user.name,
    profile: {
      stream: profile.stream,
      universityName: profile.university?.name ?? null,
      branch: profile.branch,
      year: profile.year,
      batch: profile.batch,
      rollNumber: profile.rollNumber,
      timezone: profile.timezone,
      minAttendancePct: profile.minAttendancePct,
    },
  })
}

// DELETE /api/user/me — permanently delete the account and everything in it.
//
// Required for App Store review (in-app account deletion). Order matters:
//   1. storage objects   — nothing else references them once the rows are gone
//   2. database row      — cascades every user-owned table
//   3. Clerk identity    — last, because after this the caller can no longer
//                          authenticate, so it must be the final step
// Steps 1 and 2 are safe to repeat. If step 3 fails the data is already gone;
// retrying signs in again, recreates an empty row, and finishes the job.
// (The Clerk user.deleted webhook also runs deleteMany by clerkId, harmlessly.)
export async function DELETE(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 })
  }
  const user = await getOrCreateCurrentUser()
  // Under the local dev bypass there is no Clerk session (and auth() throws
  // without the middleware), so there is no identity to delete: the fixed dev
  // row is removed and the next request recreates it.
  const bypassConfig = devBypassConfig(process.env)
  const devBypass = Boolean(bypassConfig)
  let clerkId: string | null = null
  if (!devBypass) clerkId = (await auth()).userId
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${user.id}:user-me:delete`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "confirm_required" }, { status: 400 })
  }
  if (!DeleteBody.safeParse(raw).success) {
    return NextResponse.json({ error: "confirm_required" }, { status: 400 })
  }

  // Read before deleting: the cascade removes the subscription row too. The
  // apps use this to tell the user a paid plan needs cancelling separately
  // (the payment phase is not built yet).
  const sub = await prisma.subscription.findUnique({
    where: { userId: user.id },
    select: { plan: true, status: true },
  })
  const activeSubscription = Boolean(
    sub &&
    sub.plan === "PRO" &&
    ["ACTIVE", "TRIALING", "PAST_DUE"].includes(sub.status)
  )

  // The local dev bypass runs without a storage key on purpose (it must never
  // touch the production bucket), so there is nothing to clean up there. In
  // every other mode a storage failure aborts, so files are never orphaned.
  if (!devBypass) {
    try {
      const bucket = createServerSupabaseClient().storage.from(STORAGE_BUCKET)
      await removeUserObjects(
        {
          async list(prefix, opts) {
            const { data, error } = await bucket.list(prefix, opts)
            if (error) throw error
            return (data ?? []).map((o) => ({ name: o.name }))
          },
          async remove(paths) {
            const { error } = await bucket.remove(paths)
            if (error) throw error
          },
        },
        user.id
      )
    } catch (err) {
      console.error("[account-delete] storage cleanup failed:", err)
      return NextResponse.json(
        { error: "storage_cleanup_failed" },
        { status: 500 }
      )
    }
  }

  // Best effort, and not behind the feature flag: a stored token is revoked
  // even if the connection has since been switched off.
  await revokeGoogleCalendar({ id: user.id })

  await prisma.user.deleteMany({ where: { id: user.id } })
  // The cache is keyed by Clerk id, or by the fixed dev id under the bypass.
  const cacheKey = clerkId ?? bypassConfig?.clerkId
  if (cacheKey) invalidateUserCache(cacheKey)

  if (clerkId) {
    try {
      const client = await clerkClient()
      await client.users.deleteUser(clerkId)
    } catch (err) {
      console.error("[account-delete] Clerk delete failed:", err)
      return NextResponse.json(
        { error: "identity_delete_failed" },
        { status: 500 }
      )
    }
  }

  return NextResponse.json({ ok: true, activeSubscription })
}
