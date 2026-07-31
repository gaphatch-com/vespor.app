import { clerkMiddleware, createRouteMatcher, clerkClient } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"

// Routes that require a signed-in user. Everything else (landing, /sign-in,
// /sign-up, webhooks) is public.
const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/onboarding(.*)",
])

// Paths that signed-in users can access during the launch-gating period.
// Everything else redirects to /launching-soon.
const isLaunchWhitelist = createRouteMatcher([
  "/",
  "/landing(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/waitlist(.*)",
  "/launching-soon(.*)",
  "/contact(.*)",
  "/pricing(.*)",
  "/about(.*)",
  "/features(.*)",
  "/news(.*)",
  "/privacy(.*)",
  "/terms(.*)",
  "/refund(.*)",
  "/api/webhooks(.*)",
  "/api/waitlist(.*)",
  "/api/universities(.*)",
])

// Clerk middleware only runs once keys are configured, so the app builds and runs
// before auth is wired in. Without keys, middleware is a pass-through.
const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

/** Fetch the Clerk user record and check their email against ADMIN_EMAILS. */
async function isAdminUser(userId: string): Promise<boolean> {
  try {
    const adminEmails = (process.env.ADMIN_EMAILS || "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
    if (adminEmails.length === 0) return false

    const client = await clerkClient()
    const user = await client.users.getUser(userId)
    return user.emailAddresses.some(
      (e) =>
        e.verification?.status === "verified" &&
        adminEmails.includes(e.emailAddress.toLowerCase())
    )
  } catch {
    // On error, err on the side of gating — redirect to launching-soon.
    return false
  }
}

export default hasClerk
  ? clerkMiddleware(async (auth, req) => {
      const { userId } = await auth()

      // Launch gating: signed-in users get redirected to /launching-soon
      // unless they are on the whitelist or are an admin.
      if (userId && !isLaunchWhitelist(req)) {
        const admin = await isAdminUser(userId)
        if (!admin) {
          return NextResponse.redirect(new URL("/launching-soon", req.url))
        }
      }

      // Existing protected route logic
      if (isProtectedRoute(req)) await auth.protect()
    })
  : function middleware() {
      return NextResponse.next()
    }

export const config = {
  matcher: [
    // Skip Next internals and static files unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
}
