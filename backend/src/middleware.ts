import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"
import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server"
import { blockedInBeta } from "@/lib/beta-scope"
import { launchGate } from "@/lib/auth/launch-gate-clerk"
import { devBypassRequested } from "@/lib/auth/dev-bypass"

// Everything not listed here needs a signed-in student. Webhooks and cron jobs
// check their own signature or secret in the route.
const isPublic = createRouteMatcher([
  "/",
  "/privacy",
  "/terms",
  "/delete-account",
  "/api/health",
  "/api/universities",
  "/api/webhooks/(.*)",
  "/api/cron/(.*)",
])

const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

const unauthorized = () =>
  NextResponse.json({ error: "Unauthorized" }, { status: 401 })

// `npm run dev:local` skips Clerk. Route handlers still refuse to trust it
// unless the database is local (lib/auth/dev-bypass.ts).
const auth = devBypassRequested(process.env)
  ? () => NextResponse.next()
  : hasClerk
    ? clerkMiddleware(async (getAuth, req) => {
        if (isPublic(req)) return
        const { userId } = await getAuth()
        if (!userId) return unauthorized()
        // Until LAUNCH_GATE=off only admins and beta testers pass; the apps
        // show "not open yet" for this answer.
        if (!(await launchGate.isAllowed(userId))) {
          return NextResponse.json({ error: "launch_gate" }, { status: 403 })
        }
      })
    : (req: NextRequest) =>
        isPublic(req)
          ? NextResponse.next()
          : NextResponse.json(
              { error: "Authentication service unavailable" },
              { status: 503 }
            )

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  // Features that are switched off are refused before sign-in, in every mode.
  if (blockedInBeta(req.nextUrl.pathname, req.method)) {
    return NextResponse.json({ error: "not_in_beta" }, { status: 403 })
  }
  return auth(req, event)
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico).*)"],
}
