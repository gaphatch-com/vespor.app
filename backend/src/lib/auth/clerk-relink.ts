import { clerkClient } from "@clerk/nextjs/server"
import { prisma } from "@/lib/prisma"

/**
 * Re-attach an existing User row to a new Clerk id, matched by verified email.
 *
 * Why this exists: `User.email` is @unique and rows key on `clerkId`. Moving
 * from the dev Clerk instance to production (DEC-054) gives every existing
 * student a NEW clerkId. Without this, their first request tries to INSERT a
 * second row with the same email, hits P2002 on `email`, and 500s — as does
 * the Clerk `user.created` webhook for the same person.
 *
 * Safety — two conditions, both required:
 *  1. Callers pass only an email Clerk has VERIFIED for the new user.
 *  2. The row's current clerkId must NOT exist in this Clerk instance. Dev-
 *     instance ids 404 against production, so migrated students relink. But if
 *     the old id is a live user here, the stored email is merely stale (e.g. a
 *     missed `user.updated` after an email change) and handing the row to
 *     whoever now holds that address would be an account takeover — refuse.
 *
 * Returns the row now linked to `clerkId`, or null when no row owns the email.
 */
export async function relinkUserByVerifiedEmail(
  clerkId: string,
  verifiedEmail: string
) {
  const existing = await prisma.user.findFirst({
    where: { email: { equals: verifiedEmail, mode: "insensitive" } },
  })
  if (!existing) return null
  if (existing.clerkId === clerkId) return existing

  if (await clerkUserExists(existing.clerkId)) {
    console.warn(
      `[clerk-relink] refused: email of user ${existing.id} belongs to live Clerk user ${existing.clerkId}, not ${clerkId}`
    )
    return null
  }

  // Compare-and-swap on the old clerkId: two concurrent first requests both
  // try to relink; the loser updates 0 rows and just re-reads the winner's.
  const { count } = await prisma.user.updateMany({
    where: { id: existing.id, clerkId: existing.clerkId },
    data: { clerkId },
  })
  const linked = await prisma.user.findUnique({ where: { clerkId } })
  if (linked && count > 0) {
    console.info(
      `[clerk-relink] user ${linked.id} moved ${existing.clerkId} -> ${clerkId}`
    )
  }
  return linked
}

/** True if `clerkId` is a user in the instance our keys point at. Any error
 *  other than a clean 404 counts as "exists" — fail closed, never relink. */
async function clerkUserExists(clerkId: string): Promise<boolean> {
  try {
    const client = await clerkClient()
    await client.users.getUser(clerkId)
    return true
  } catch (err) {
    const status = (err as { status?: number })?.status
    return status !== 404
  }
}
