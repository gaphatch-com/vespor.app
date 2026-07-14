"use client"

import { useClerk, useUser } from "@clerk/nextjs"
import Link from "next/link"
import { LogOut, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * Clerk-dependent controls for the launching-soon page. Rendered only when
 * Clerk is configured (the parent gates on the publishable key), so the page
 * never crashes or hangs when auth isn't available — matching the codebase's
 * "guarded service" convention.
 */
export function LaunchActions() {
  const { signOut } = useClerk()
  const { user, isLoaded } = useUser()

  // Admin bypass: allowlisted admins get a "Go to Dashboard" shortcut. The
  // middleware also enforces ADMIN_EMAILS, so this is only a UX affordance.
  const adminEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  const isAdmin =
    isLoaded &&
    user?.emailAddresses.some(
      (e) =>
        adminEmails.includes(e.emailAddress.toLowerCase()) &&
        e.verification?.status === "verified"
    )

  return (
    <div className="mt-6 flex flex-col items-center gap-3">
      {isAdmin && (
        <Button asChild className="w-full">
          <Link href="/dashboard">
            Go to Dashboard <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      )}
      <Button
        variant={isAdmin ? "ghost" : "outline"}
        size={isAdmin ? "sm" : "default"}
        className={
          isAdmin
            ? "text-muted-foreground hover:text-foreground"
            : "w-full"
        }
        onClick={() => signOut({ redirectUrl: "/" })}
      >
        <LogOut className="mr-2 h-4 w-4" />
        Sign out
      </Button>
    </div>
  )
}
