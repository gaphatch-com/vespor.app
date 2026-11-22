"use client"

import { useState } from "react"
import {
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth"
import { useClerk } from "@clerk/nextjs"
import { ArrowRight, Loader2, Mail } from "lucide-react"
import { Mascot } from "@/components/brand/mascot"
import { WAITLIST_CONFIRMATION } from "@/features/marketing/marketing"
import { track } from "@/features/marketing/track"
import { publicAuthModalAppearance } from "@/lib/integrations/clerk-appearance"
import {
  firebaseCloudPreviewConfigured,
  getFirebasePreviewAuth,
} from "@/lib/integrations/firebase-auth-preview"
import { cn } from "@/lib/utils"

const CLERK_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

/** Dedicated waitlist registrations use the form. Other calls to action can open Clerk. */
export function WaitlistForm({
  location,
}: {
  compact?: boolean
  location: string
}) {
  return CLERK_CONFIGURED &&
    location !== "waitlist" &&
    !firebaseCloudPreviewConfigured ? (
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

function ProviderLogo({ provider }: { provider: "Google" | "Apple" }) {
  if (provider === "Apple") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-4 shrink-0"
        fill="currentColor"
      >
        <path d="M17.05 12.54c-.03-2.16 1.77-3.21 1.85-3.26-1.01-1.48-2.59-1.68-3.15-1.7-1.34-.14-2.63.79-3.32.79-.68 0-1.73-.78-2.84-.76-1.46.02-2.81.85-3.55 2.16-1.52 2.63-.39 6.52 1.07 8.65.73 1.04 1.58 2.22 2.72 2.18 1.1-.04 1.51-.71 2.83-.71 1.32 0 1.69.71 2.85.69 1.18-.02 1.93-1.07 2.64-2.12.82-1.22 1.16-2.4 1.18-2.46-.02-.01-2.25-.86-2.28-3.46ZM14.9 6.18c.59-.72 1-1.71.89-2.7-.86.04-1.92.57-2.55 1.29-.55.64-1.04 1.65-.91 2.61.96.07 1.96-.49 2.57-1.2Z" />
      </svg>
    )
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M43.61 24.46c0-1.36-.12-2.65-.34-3.92H24v7.43h11a9.4 9.4 0 0 1-4.08 6.17v5.15h6.61c3.86-3.55 6.08-8.78 6.08-14.83Z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.12-1.82 13.5-4.91l-6.61-5.15c-1.82 1.22-4.15 1.95-6.89 1.95-5.31 0-9.81-3.58-11.42-8.4H5.76v5.28A20 20 0 0 0 24 44Z"
      />
      <path
        fill="#FBBC05"
        d="M12.58 27.49A12 12 0 0 1 12 24c0-1.22.21-2.39.58-3.49v-5.28H5.76a20 20 0 0 0 0 17.54l6.82-5.28Z"
      />
      <path
        fill="#EA4335"
        d="M24 12.11c2.99 0 5.67 1.03 7.78 3.05l5.83-5.83A19.14 19.14 0 0 0 24 4 20 20 0 0 0 5.76 15.23l6.82 5.28c1.61-4.82 6.11-8.4 11.42-8.4Z"
      />
    </svg>
  )
}

/** Collects waitlist registration details and verifies email when Firebase is configured. */
function EmailForm({ location }: { location: string }) {
  const [email, setEmail] = useState("")
  const [providerPending, setProviderPending] = useState(false)
  const showProviders = firebaseCloudPreviewConfigured
  const [verified, setVerified] = useState<{
    email: string
    token: string
  } | null>(null)
  const [website, setWebsite] = useState("") // honeypot: people never fill it
  const [state, setState] = useState<"idle" | "sending" | "done">("idle")
  const [error, setError] = useState<string | null>(null)

  async function fillFromProvider(provider: "Google" | "Apple") {
    setProviderPending(true)
    setVerified(null)
    setError(null)
    try {
      const auth = getFirebasePreviewAuth("cloud", false, true)
      const credential = await signInWithPopup(
        auth,
        provider === "Google"
          ? new GoogleAuthProvider()
          : new OAuthProvider("apple.com")
      )
      const { email: providerEmail, emailVerified } = credential.user
      const token =
        providerEmail && emailVerified
          ? await credential.user.getIdToken()
          : null
      await signOut(auth)
      if (!providerEmail || !token) {
        setError("Use a Google or Apple account with a verified email address.")
        return
      }
      setEmail(providerEmail)
      setVerified({ email: providerEmail, token })
    } catch (error) {
      const code = error instanceof Error && "code" in error ? error.code : null
      if (code === "auth/operation-not-allowed") {
        setError(
          `${provider} sign-in is unavailable. Try the other sign-in option.`
        )
      } else if (code === "auth/popup-blocked") {
        setError("Allow pop-ups for this site, then try again.")
      } else if (
        code !== "auth/popup-closed-by-user" &&
        code !== "auth/cancelled-popup-request"
      ) {
        setError(`Could not continue with ${provider}. Please try again.`)
      }
    } finally {
      setProviderPending(false)
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (state === "sending" || providerPending) return
    if (showProviders && !verified) {
      setError("Continue with Google or Apple to join the waitlist.")
      return
    }
    setState("sending")
    setError(null)
    try {
      const source =
        new URLSearchParams(window.location.search).get("ref") || location
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(verified ? { Authorization: `Bearer ${verified.token}` } : {}),
        },
        body: JSON.stringify({
          email: verified?.email ?? email.trim(),
          source,
          website,
        }),
      })
      if (!res.ok) {
        if (res.status === 401) setVerified(null)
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
      {showProviders && verified && (
        <p className="mb-3 text-sm text-m-ink-muted">
          Verified as {verified.email}
        </p>
      )}
      {showProviders && (
        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(["Google", "Apple"] as const).map((provider) => (
            <button
              key={provider}
              type="button"
              disabled={providerPending || state === "sending"}
              onClick={() => void fillFromProvider(provider)}
              className={cn(
                "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border px-3 text-sm font-semibold transition-colors disabled:opacity-60",
                provider === "Apple"
                  ? "border-black bg-black text-white hover:bg-neutral-800"
                  : "border-m-line bg-white text-neutral-950 hover:bg-neutral-100"
              )}
            >
              <ProviderLogo provider={provider} />
              Continue with {provider}
            </button>
          ))}
        </div>
      )}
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
          required={!showProviders}
          readOnly={Boolean(verified)}
          autoComplete="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-12 min-w-0 flex-1 rounded-lg border border-m-line bg-m-bg px-4 text-base text-m-ink placeholder:text-m-ink-muted focus:border-m-mint"
        />
        <button
          type="submit"
          disabled={state === "sending" || providerPending}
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
