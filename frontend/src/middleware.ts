import {
  clerkMiddleware,
  createRouteMatcher,
  clerkClient,
} from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { launchGateOn } from "@/lib/auth/launch-gate"

// PUBLIC routes. Everything not listed here requires a signed-in user.
//
// This used to be the inverse — a list of protected routes, `/dashboard(.*)`
// and `/onboarding(.*)` — which silently protected exactly one page. `(dashboard)`
// is a Next.js route GROUP: the parentheses contribute nothing to the URL, so
// its children serve at /subjects, /notes, /marks, /attendance, /resume,
// /settings and twenty more, none of which match "/dashboard(.*)". The layout
// at app/(dashboard)/layout.tsx meanwhile documents "Route protection is
// handled by middleware.ts", which was false for 24 of the 25 trees under it.
//
// Nothing leaked, because every page under the group is a client component that
// fetches through the API and the API does check auth. But the first server
// component anyone adds there would have leaked user data with no review signal.
// Deny-by-default removes the whole class of mistake.
const isPublicRoute = createRouteMatcher([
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
  "/api/cron(.*)",
  "/monitoring(.*)",
])

// Paths that signed-in users can access while the launch gate is on
// (lib/auth/launch-gate.ts). Everything else redirects to /launching-soon.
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

const isLaunchingSoon = createRouteMatcher(["/launching-soon(.*)"])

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

      // Launch gating: while the gate is on, signed-in users get redirected to
      // /launching-soon unless they are on the whitelist or are an admin.
      // Once it's off, the countdown page has nothing left to say — send
      // anyone who lands there (old bookmark, stale tab) into the app.
      const gated = launchGateOn()
      if (!gated && isLaunchingSoon(req)) {
        return NextResponse.redirect(
          new URL(userId ? "/dashboard" : "/", req.url)
        )
      }
      if (gated && userId && !isLaunchWhitelist(req)) {
        const admin = await isAdminUser(userId)
        if (!admin) {
          return NextResponse.redirect(new URL("/launching-soon", req.url))
        }
      }

      // Deny by default: anything not on the public list needs a session.
      //
      // Pages redirect to sign-in with a return path; API routes get a bare
      // 401. `auth.protect()` alone answers 404 for both, which is right for an
      // API and wrong for a student who clicked a link to /marks while signed
      // out — they should land on sign-in and come back, not on a dead end.
      if (!isPublicRoute(req) && !userId) {
        if (req.nextUrl.pathname.startsWith("/api/")) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }
        const signIn = new URL("/sign-in", req.url)
        signIn.searchParams.set(
          "redirect_url",
          req.nextUrl.pathname + req.nextUrl.search
        )
        return NextResponse.redirect(signIn)
      }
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
