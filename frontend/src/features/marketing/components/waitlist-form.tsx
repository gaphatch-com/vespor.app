"use client"

import { useState } from "react"
import { useClerk } from "@clerk/nextjs"
import { ArrowRight, Loader2, Mail } from "lucide-react"
import { Mascot } from "@/components/brand/mascot"
import { WAITLIST_CONFIRMATION } from "@/features/marketing/marketing"
import { track } from "@/features/marketing/track"
import { publicAuthModalAppearance } from "@/lib/integrations/clerk-appearance"
import { cn } from "@/lib/utils"

const CLERK_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

/**
 * The waitlist call to action. With Clerk configured it opens Clerk's sign-up
 * (Google, Apple when enabled in the Clerk dashboard, or email). Joining the
 * waitlist is creating an account: the launch gate (middleware) keeps new
 * accounts on /launching-soon until they're let in. Without Clerk it falls
 * back to an email-only form posting to /api/waitlist.
 */
export function WaitlistForm({
  location,
}: {
  compact?: boolean
  location: string
}) {
  return CLERK_CONFIGURED ? (
    <ClerkWaitlistButton location={location} />
  ) : (
    <EmailForm location={location} />
  )
}

/** Where new and returning accounts land while the launch gate is on. */
export const AFTER_AUTH_URL = "/launching-soon?joined=1"

/** Looks like an email field; a click opens Clerk's sign-up. */
function ClerkWaitlistButton({ location }: { location: string }) {
  const clerk = useClerk()
  function openSignup() {
    track("waitlist_open", { location })
    clerk.openSignUp({
      appearance: publicAuthModalAppearance,
      forceRedirectUrl: AFTER_AUTH_URL,
      signInForceRedirectUrl: AFTER_AUTH_URL,
    })
  }

  if (location === "waitlist") {
    return (
      <div className="flex w-full gap-2">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={openSignup}
          className="min-h-12 min-w-0 flex-1 rounded-lg border border-m-line bg-m-bg px-4 text-left text-base text-m-ink-muted"
        >
          Enter your email
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={openSignup}
          className="min-h-12 shrink-0 rounded-lg bg-black px-2.5 text-sm font-extrabold text-white sm:px-5"
        >
          Sign up
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={openSignup}
      className="group flex w-full items-center gap-3 rounded-full border-2 border-m-line bg-white p-1.5 pl-5 text-left shadow-[0_12px_30px_-18px_rgba(18,38,30,0.45)] transition-colors hover:border-m-mint focus-visible:border-m-mint"
    >
      <Mail className="h-5 w-5 shrink-0 text-m-ink-muted" aria-hidden />
      <span className="flex-1 truncate text-base text-m-ink-muted">
        Enter your email
      </span>
      <span className="relative inline-flex min-h-11 shrink-0 items-center gap-2 overflow-hidden rounded-full bg-black px-5 text-sm font-extrabold text-white transition-transform group-hover:-translate-y-0.5 group-active:scale-[0.97]">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent animate-[shine_3.2s_ease-in-out_infinite] motion-reduce:animate-none"
        />
        <span className="relative">Sign up</span>
        <ArrowRight
          className="relative h-4 w-4 transition-transform group-hover:translate-x-1"
          aria-hidden
        />
      </span>
    </button>
  )
}

/** Email only, to POST /api/waitlist (strict schema). */
function EmailForm({ location }: { location: string }) {
  const [email, setEmail] = useState("")
  const [website, setWebsite] = useState("") // honeypot: people never fill it
  const [state, setState] = useState<"idle" | "sending" | "done">("idle")
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (state === "sending") return
    setState("sending")
    setError(null)
    try {
      const source =
        new URLSearchParams(window.location.search).get("ref") || location
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source, website }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        setError(
          data?.error ||
            "That didn't go through. Check your email address and try again."
        )
        setState("idle")
        return
      }
      track("waitlist_submit", { location })
      setState("done")
    } catch {
      setError("You seem to be offline. Try again when you're connected.")
      setState("idle")
    }
  }

  if (state === "done") {
    return (
      <div
        role="status"
        className="flex flex-col items-center rounded-[28px] border border-m-line bg-m-surface p-8 text-center"
      >
        <Mascot pose="celebrating" size={96} />
        <p className="mt-3 text-2xl font-black text-m-ink">
          {WAITLIST_CONFIRMATION.title}
        </p>
        <p className="mt-2 max-w-sm text-m-ink-muted">
          {WAITLIST_CONFIRMATION.description}
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit}>
      <div
        className={cn(
          "flex w-full gap-2 focus-within:border-m-mint",
          location === "waitlist"
            ? "items-stretch"
            : "flex-col items-stretch sm:flex-row sm:items-center sm:gap-3"
        )}
      >
        <label htmlFor={`${location}-email`} className="sr-only">
          Email address
        </label>
        <input
          id={`${location}-email`}
          type="email"
          required
          autoComplete="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-12 min-w-0 flex-1 rounded-lg border border-m-line bg-m-bg px-4 text-base text-m-ink placeholder:text-m-ink-muted focus:border-m-mint"
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className={cn(
            "inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-black text-sm font-extrabold text-white active:scale-[0.97] disabled:opacity-70",
            location === "waitlist" ? "px-2.5 sm:px-5" : "px-5"
          )}
        >
          {state === "sending" && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          )}
          Sign up
        </button>
      </div>
      <div
        aria-hidden
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <label htmlFor={`${location}-website`}>Website</label>
        <input
          id={`${location}-website`}
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-bold text-m-coral">
          {error}
        </p>
      )}
    </form>
  )
}
