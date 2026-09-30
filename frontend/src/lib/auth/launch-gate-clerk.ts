import { clerkClient } from "@clerk/nextjs/server"
import { createLaunchGate } from "@/lib/auth/launch-gate"

// Only verified addresses count; an unverified email a user typed in must not
// be enough to pass the gate.
export const launchGate = createLaunchGate({
  fetchVerifiedEmails: async (userId) => {
    const client = await clerkClient()
    const user = await client.users.getUser(userId)
    return user.emailAddresses
      .filter((e) => e.verification?.status === "verified")
      .map((e) => e.emailAddress)
  },
})
