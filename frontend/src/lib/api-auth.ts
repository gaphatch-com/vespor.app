import { auth, currentUser } from "@clerk/nextjs/server"
import type { StudentStream } from "@prisma/client"
import { prisma } from "@/lib/prisma"

// True when the keys needed for authed DB calls are present.
export function serviceConfigured() {
  return Boolean(
    process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL
  )
}

// Returns the DB user for the signed-in Clerk user, creating the row on first
// access. This is a resilient fallback so the app works even if the Clerk
// webhook hasn't synced the user yet. Returns null when signed out.
export async function getOrCreateCurrentUser() {
  const { userId: clerkId } = await auth()
  if (!clerkId) return null

  const existing = await prisma.user.findUnique({ where: { clerkId } })
  if (existing) return existing

  const clerkUser = await currentUser()
  const email = clerkUser?.emailAddresses?.[0]?.emailAddress
  if (!email) return null

  const name =
    [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") ||
    null

  // upsert guards against a race with the webhook creating the same user.
  return prisma.user.upsert({
    where: { clerkId },
    update: {},
    create: {
      clerkId,
      email,
      name,
      avatarUrl: clerkUser?.imageUrl ?? null,
    },
  })
}

// Convenience: just the DB user id (or null if signed out).
export async function getCurrentUserId() {
  const user = await getOrCreateCurrentUser()
  return user?.id ?? null
}

// The user's student stream (persona), or null if unset/no profile.
// null is treated everywhere like OTHER: neutral behavior.
export async function getCurrentStream(
  userId: string
): Promise<StudentStream | null> {
  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: { stream: true },
  })
  return profile?.stream ?? null
}
