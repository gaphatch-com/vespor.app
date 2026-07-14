"use client"

import { type ReactNode, useEffect, useState } from "react"
import { ClerkLoaded, ClerkLoading } from "@clerk/nextjs"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * Wraps the Clerk `<SignIn/>` / `<SignUp/>` widget so it never renders as a
 * silent blank. While Clerk boots we show a skeleton; if it hasn't mounted
 * within the timeout (e.g. the browser can't reach the auth service) we swap
 * to an honest, actionable message instead of an empty card.
 *
 * Note: a Clerk *development* instance cannot authenticate a browser on a
 * production custom domain, which is the failure this fallback surfaces
 * clearly. The real fix is a Clerk production instance — see
 * docs/CLERK_PRODUCTION_SETUP.md.
 */
export function ClerkGate({ children }: { children: ReactNode }) {
  const [timedOut, setTimedOut] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), 7000)
    return () => clearTimeout(t)
  }, [])

  return (
    <>
      <ClerkLoaded>{children}</ClerkLoaded>
      <ClerkLoading>
        {timedOut ? <ClerkUnavailable /> : <WidgetSkeleton />}
      </ClerkLoading>
    </>
  )
}

function WidgetSkeleton() {
  return (
    <div className="flex flex-col gap-3 py-1" aria-hidden>
      <div className="h-10 rounded-md border border-border bg-muted/60" />
      <div className="h-10 rounded-md border border-border bg-muted/60" />
      <div className="h-10 rounded-md bg-primary/25" />
      <div className="mx-auto mt-1 h-3 w-40 rounded bg-muted/60" />
    </div>
  )
}

function ClerkUnavailable() {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 py-2 text-center"
    >
      <p className="text-sm font-medium text-foreground">
        Sign-in didn&rsquo;t load
      </p>
      <p className="max-w-xs text-sm text-muted-foreground">
        The authentication service didn&rsquo;t respond. Refresh to try again —
        this usually clears on its own.
      </p>
      <Button
        variant="outline"
        size="sm"
        onClick={() => window.location.reload()}
        className="mt-1"
      >
        <RefreshCw className="mr-2 h-4 w-4" />
        Refresh
      </Button>
    </div>
  )
}
