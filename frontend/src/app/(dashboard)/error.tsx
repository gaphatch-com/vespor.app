"use client"

import { useEffect } from "react"
import { RefreshCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * Error boundary for the signed-in app. Without this, any render-time throw
 * white-screened into Next's unstyled default — no brand, no recovery path.
 * The shell (sidebar/topbar) survives because this boundary sits inside the
 * layout, so recovery is one click, not a hard reload.
 */
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Surface it where a dev will see it; Sentry picks this up once its key
    // lands (the client is already guarded).
    console.error(error)
  }, [error])

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-24 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <RefreshCcw className="h-6 w-6" />
      </span>
      <h1 className="font-display text-xl font-semibold tracking-tight text-foreground">
        Something broke on this page
      </h1>
      <p className="text-sm text-muted-foreground">
        Your data is fine — this is a display error, not a data one. Try again;
        if it keeps happening, sign out and back in.
      </p>
      <Button onClick={reset} className="mt-2">
        <RefreshCcw className="h-4 w-4" />
        Try again
      </Button>
    </div>
  )
}
