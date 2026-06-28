import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// Returns the current user's DB record (synced from Clerk via the webhook),
// with student profile and subscription. Used by the use-user hook.
export async function GET() {
  if (!process.env.CLERK_SECRET_KEY) {
    return NextResponse.json({ error: "Auth not configured" }, { status: 503 })
  }

  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
    include: { studentProfile: true, subscription: true },
  })

  if (!user) {
    // Webhook may not have synced yet right after sign-up.
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  // BigInt (storageUsed) isn't JSON-serializable — coerce to number.
  return NextResponse.json({ ...user, storageUsed: Number(user.storageUsed) })
}
