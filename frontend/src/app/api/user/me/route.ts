import { NextResponse } from "next/server"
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
  return NextResponse.json({ ...user, storageUsed: Number(user.storageUsed) })
}
