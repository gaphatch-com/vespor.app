import { NextResponse } from "next/server"
import { isAdminSession } from "@/lib/auth/admin-auth"
import { serviceConfigured } from "@/lib/auth/api-auth"

/**
 * Is the caller an admin? Server-side answer to a question the client used to
 * answer for itself.
 *
 * `/launching-soon` needs to know whether to offer the dashboard shortcut, and
 * it used to decide by reading NEXT_PUBLIC_ADMIN_EMAILS — which inlines the
 * allowlist into the JS bundle every visitor downloads. That was never an auth
 * bypass (the real check is server-side and requires a *verified* Clerk email),
 * but it published the exact list of accounts whose compromise yields /admin
 * and the waitlist PII export — a free targeting list for phishing, stapled to
 * the one page strangers are meant to visit before launch.
 *
 * Returns a bare boolean. It never echoes the allowlist back.
 */
export async function GET() {
  if (!serviceConfigured()) {
    return NextResponse.json({ isAdmin: false })
  }
  return NextResponse.json({ isAdmin: await isAdminSession() })
}
