import { redirect } from "next/navigation"
import { auth } from "@clerk/nextjs/server"
import { HomePage } from "@/features/marketing/components/home-page"
import { launchGateOn } from "@/lib/auth/launch-gate"

// Auth-aware root: signed-in users go to the launching-soon countdown while
// the launch gate is on, and straight into the app once it's off; everyone
// else sees the home page. auth() only runs once Clerk keys are
// configured. The page itself lives in components/landing/home-page so
// /landing can render it without the redirect.
export default async function Home() {
  if (process.env.CLERK_SECRET_KEY) {
    const { userId } = await auth()
    if (userId) redirect(launchGateOn() ? "/launching-soon" : "/dashboard")
  }
  return <HomePage />
}
