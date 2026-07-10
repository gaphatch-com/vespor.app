import { currentUser } from "@clerk/nextjs/server"

// Founder/admin access to /admin is gated by a Clerk email allowlist:
// ADMIN_EMAILS is a comma-separated list of emails. A signed-in Clerk user
// whose verified email is on the list is an admin. No separate password.

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

export function adminConfigured() {
  return adminEmails().length > 0
}

// Server components + route handlers: is the current Clerk user an allowlisted
// admin? Only verified emails count, so an unverified alias can't grant access.
export async function isAdminSession() {
  if (!adminConfigured()) return false
  const user = await currentUser()
  if (!user) return false
  const allow = adminEmails()
  return user.emailAddresses.some(
    (e) =>
      e.verification?.status === "verified" &&
      allow.includes(e.emailAddress.toLowerCase())
  )
}
