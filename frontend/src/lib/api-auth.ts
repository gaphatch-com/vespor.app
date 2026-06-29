import { auth } from "@clerk/nextjs/server"
import { prisma } from "@/lib/prisma"

// True when the keys needed for authed DB calls are present.
// API routes return 503 until then, so the app builds before services connect.
export function serviceConfigured() {
  return Boolean(
    process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL
  )
}

// Resolves the DB user id for the signed-in Clerk user.
// Returns null when signed out or not yet synced by the webhook.
export async function getCurrentUserId() {
  const { userId: clerkId } = await auth()
  if (!clerkId) return null
  const user = await prisma.user.findUnique({
    where: { clerkId },
    select: { id: true },
  })
  return user?.id ?? null
}
