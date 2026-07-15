"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { LaunchActions } from "@/components/launching-soon/launch-actions"
import { LaunchCountdown } from "@/components/shared/launch-countdown"

// Clerk hooks would crash the page if auth isn't configured, so the sign-out /
// admin controls are gated behind this guard (same convention as the rest of
// the app). Without Clerk, the page still renders — it just offers "Back home".
const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

export default function LaunchingSoonPage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-4 py-16 text-foreground">
      <div
        aria-hidden
        className="grid-field scanlines pointer-events-none fixed inset-0 opacity-70"
      />

      <div className="cr-boot relative mx-auto w-full max-w-lg">
        <Panel scan title="LAUNCH CONSOLE // T-MINUS" bodyClassName="p-8 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <Logo size={44} showWordmark={false} />

            <StatusLamp tone="warn" label="SYSTEMS BOOTING" className="mt-5" />

            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Launching{" "}
              <span className="text-glow text-primary">August 1, 2026</span>
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              We&rsquo;re putting the final touches on your academic second
              brain.
            </p>

            <LaunchCountdown className="mt-8" />

            <p className="label-mono mt-8">
              YOU&rsquo;RE ON THE LIST // WE&rsquo;LL NOTIFY YOU
            </p>

            {clerkConfigured ? (
              <LaunchActions />
            ) : (
              <div className="mt-6 flex w-full flex-col items-center gap-3">
                <Button asChild variant="outline" className="pressable w-full">
                  <Link href="/">
                    Back to home <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </Panel>
      </div>
    </main>
  )
}
