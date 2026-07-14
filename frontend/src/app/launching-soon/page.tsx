"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { LaunchActions } from "@/components/launching-soon/launch-actions"
import { LaunchCountdown } from "@/components/shared/launch-countdown"

// Clerk hooks would crash the page if auth isn't configured, so the sign-out /
// admin controls are gated behind this guard (same convention as the rest of
// the app). Without Clerk, the page still renders — it just offers "Back home".
const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

export default function LaunchingSoonPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-4">
      {/* Ambient mesh background */}
      <div className="pointer-events-none fixed inset-0 vespor-mesh-bg" aria-hidden />

      <div className="relative mx-auto w-full max-w-lg rounded-lg border border-border bg-background p-8 shadow-lg sm:p-12">
        {/* Perforation top */}
        <div className="perforation mb-8" />

        <div className="flex flex-col items-center text-center">
          <Logo size={48} tilt />
        </div>

        <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          Launching <span className="text-primary">August 1, 2026</span>
        </h1>

        <p className="mt-2 text-center text-sm text-muted-foreground">
          We&rsquo;re putting the final touches on your academic second brain.
        </p>

        <LaunchCountdown className="mt-8" />

        <div className="perforation my-8" />

        <p className="text-center text-sm text-muted-foreground">
          You&rsquo;re on the list. We&rsquo;ll notify you when your account is
          ready.
        </p>

        {clerkConfigured ? (
          <LaunchActions />
        ) : (
          <div className="mt-6 flex flex-col items-center gap-3">
            <Button asChild variant="outline" className="w-full">
              <Link href="/">
                Back to home <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </main>
  )
}
