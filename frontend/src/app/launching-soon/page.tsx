"use client"

import { useEffect, useRef, useState } from "react"
import { useClerk, useUser } from "@clerk/nextjs"
import Link from "next/link"
import { LogOut, ArrowRight } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

// August 1, 2026 at 00:00 IST (UTC+5:30)
const LAUNCH_DATE = new Date("2026-08-01T00:00:00+05:30")

interface Countdown {
  days: number
  hours: number
  minutes: number
  seconds: number
}

function calcCountdown(): Countdown {
  const diff = Math.max(0, LAUNCH_DATE.getTime() - Date.now())
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  }
}

function pad(n: number): string {
  return n.toString().padStart(2, "0")
}

/** A single split-flap departure-board digit slot. */
function DigitSlot({ value, label }: { value: string; label: string }) {
  // tick increments whenever the value changes, triggering a re-mount + flip
  const [tick, setTick] = useState(0)
  const prevRef = useRef(value)

  useEffect(() => {
    if (prevRef.current !== value) {
      prevRef.current = value
      setTick((t) => t + 1)
    }
  }, [value])

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-[3px]">
        {value.split("").map((d, i) => (
          <div
            key={`${i}`}
            className="flex h-[68px] w-[46px] items-center justify-center rounded-[6px] border border-border bg-muted shadow-sm sm:h-[84px] sm:w-[54px]"
          >
            <span
              key={`${i}-${tick}`}
              className="vespor-flap-inner font-display text-3xl font-extrabold tabular-nums leading-none sm:text-4xl"
            >
              {d}
            </span>
          </div>
        ))}
      </div>
      <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </span>
    </div>
  )
}

export default function LaunchingSoonPage() {
  const { signOut } = useClerk()
  const { user, isLoaded } = useUser()
  const [countdown, setCountdown] = useState<Countdown | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(true)
    setCountdown(calcCountdown())
    const interval = setInterval(() => {
      setCountdown(calcCountdown())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Admin bypass: allowlisted admins see a "Go to Dashboard" link.
  // The middleware also checks ADMIN_EMAILS via clerkClient, so the button
  // below is a UX shortcut — the middleware would redirect back if the user
  // were not an admin.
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
          Launching{" "}
          <span className="text-primary">August 1, 2026</span>
        </h1>

        <p className="mt-2 text-center text-sm text-muted-foreground">
          We&rsquo;re putting the final touches on your academic second brain.
        </p>

        {/* Countdown — placeholder during SSR to avoid hydration mismatch */}
        <div className="mt-8 flex justify-center gap-3 sm:gap-4">
          <DigitSlot value={countdown ? pad(countdown.days) : "--"} label="Days" />
          <DigitSlot value={countdown ? pad(countdown.hours) : "--"} label="Hours" />
          <DigitSlot value={countdown ? pad(countdown.minutes) : "--"} label="Minutes" />
          <DigitSlot value={countdown ? pad(countdown.seconds) : "--"} label="Seconds" />
        </div>

        <div className="perforation my-8" />

        <p className="text-center text-sm text-muted-foreground">
          You&rsquo;re on the list. We&rsquo;ll notify you when your account is
          ready.
        </p>

        {isAdmin ? (
          <div className="mt-6 flex flex-col items-center gap-3">
            <Button asChild className="w-full">
              <Link href="/dashboard">
                Go to Dashboard <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => signOut({ redirectUrl: "/" })}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </Button>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center gap-3">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => signOut({ redirectUrl: "/" })}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </Button>
          </div>
        )}
      </div>
    </main>
  )
}
