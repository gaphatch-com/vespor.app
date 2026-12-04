import { webBetaEnabled } from "@/lib/auth/web-beta"
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"
import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server"
import { blockedInBeta } from "@/lib/beta-scope"
import { launchGate } from "@/lib/auth/launch-gate-clerk"
import { devBypassRequested } from "@/lib/auth/dev-bypass"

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
  ...(webBetaEnabled() ? ["/sign-up(.*)", "/workspace/preview"] : []),
  ...(process.env.NODE_ENV === "development" ? ["/firebase-preview"] : []),
  "/",
  "/sign-in(.*)",
  "/waitlist(.*)",
  "/launching-soon(.*)",
  "/contact(.*)",
  "/pricing(.*)",
  "/features(.*)",
  "/faq(.*)",
  "/support(.*)",
  "/sitemap.xml",
  "/robots.txt",
  "/privacy(.*)",
  "/terms(.*)",
  "/refund(.*)",
  "/api/webhooks/(.*)",
  "/api/waitlist",
  "/api/universities",
  "/api/cron/(.*)",
  "/monitoring(.*)",
])

// Paths that signed-in users can access while LAUNCH_GATE is on.
// Everything else is gated (see launchGate below).
const isLaunchWhitelist = createRouteMatcher([
  ...(webBetaEnabled() ? ["/workspace/preview"] : []),
  ...(process.env.NODE_ENV === "development" ? ["/firebase-preview"] : []),
  "/",
  "/sign-in(.*)",
  "/waitlist(.*)",
  "/launching-soon(.*)",
  "/contact(.*)",
  "/pricing(.*)",
  "/features(.*)",
  "/faq(.*)",
  "/support(.*)",
  "/sitemap.xml",
  "/robots.txt",
  "/privacy(.*)",
  "/terms(.*)",
  "/refund(.*)",
  "/api/webhooks/(.*)",
  "/api/waitlist",
  "/api/universities",
])

// Local previews can run without Clerk. Production still requires authentication
// on protected routes even if the Clerk configuration is missing.
const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

// Local-development sign-in bypass (`npm run dev:local`): skip Clerk entirely.
// Route handlers still refuse to trust it unless the database is local — see
// lib/auth/dev-bypass.ts — so this alone can never expose production data.
const devBypass = devBypassRequested(process.env)

function passthrough() {
  return NextResponse.next()
}

const authMiddleware = devBypass
  ? passthrough
  : hasClerk
    ? clerkMiddleware(async (auth, req) => {
        const { userId } = await auth()

        // Launch gating (LAUNCH_GATE, default on): only admins and BETA_EMAILS
        // pass until LAUNCH_GATE=off. API callers get a machine-readable 403 the
        // native apps can map to a "not open yet" screen; pages redirect.
        if (userId && !isLaunchWhitelist(req)) {
          const allowed = await launchGate.isAllowed(userId)
          if (!allowed) {
            if (req.nextUrl.pathname.startsWith("/api/")) {
              return NextResponse.json(
                { error: "launch_gate" },
                { status: 403 }
              )
            }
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
    : function middleware(req: Parameters<typeof isPublicRoute>[0]) {
        if (process.env.NODE_ENV === "development" || isPublicRoute(req)) {
          return NextResponse.next()
        }
        return NextResponse.json(
          { error: "Authentication service unavailable" },
          { status: 503 }
        )
      }

// Features cut from the web beta are refused before auth, in every mode.
export default function middleware(req: NextRequest, event: NextFetchEvent) {
  if (blockedInBeta(req.nextUrl.pathname, req.method)) {
    return NextResponse.json({ error: "not_in_beta" }, { status: 403 })
  }
  return authMiddleware(req, event)
}

export const config = {
  matcher: [
    // Skip Next internals and static files unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
}
