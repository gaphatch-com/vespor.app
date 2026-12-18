import { prisma } from "@/lib/prisma"
import {
  decryptToken,
  GOOGLE_PROVIDER,
  revokeToken,
} from "@/lib/integrations/google-calendar"

/**
 * Revoke a student's stored Google grant. Deliberately ignores the feature
 * flag. Never throws; false means a token exists that Google did not revoke.
 * The row is left for the caller to delete.
 */
export async function revokeGoogleCalendar(
  user: { id: string } | { clerkId: string }
): Promise<boolean> {
  try {
    const row = await prisma.integration.findFirst({
      where: {
        provider: GOOGLE_PROVIDER,
        ...("id" in user
          ? { userId: user.id }
          : { user: { clerkId: user.clerkId } }),
      },
      select: { userId: true, refreshToken: true },
    })
    if (!row) return true
    const ok = await revokeToken(decryptToken(row.refreshToken, row.userId))
    if (!ok) console.error("[google-calendar] revoke refused by Google")
    return ok
  } catch (err) {
    console.error("[google-calendar] revoke failed:", err)
    return false
  }
}
