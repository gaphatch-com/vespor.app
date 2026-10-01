"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Mascot } from "@/components/brand/mascot"
import { track } from "@/features/marketing/track"
import { cn } from "@/lib/utils"

type Stream = "" | "ENGINEERING" | "MEDICAL" | "COMMERCE" | "OTHER"

const STREAMS: { value: Stream; label: string }[] = [
  { value: "", label: "Choose your stream (optional)" },
  { value: "ENGINEERING", label: "Engineering" },
  { value: "MEDICAL", label: "Medical" },
  { value: "COMMERCE", label: "Commerce" },
  { value: "OTHER", label: "Something else" },
]

const field =
  "h-12 w-full rounded-2xl border-2 border-m-line bg-m-surface px-4 text-base text-m-ink placeholder:text-m-ink-muted outline-none focus:border-m-mint"

/** Waitlist signup against POST /api/waitlist (strict schema: empty optional
 *  fields are omitted, never sent as ""). */
export function WaitlistForm({ compact = false, location }: { compact?: boolean; location: string }) {
  const [email, setEmail] = useState("")
  const [stream, setStream] = useState<Stream>("")
  const [college, setCollege] = useState("")
  const [website, setWebsite] = useState("") // honeypot: people never fill it
  const [state, setState] = useState<"idle" | "sending" | "done">("idle")
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (state === "sending") return
    setState("sending")
    setError(null)
    try {
      const source = new URLSearchParams(window.location.search).get("ref") || location
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          source,
          website,
          ...(stream ? { stream } : {}),
          ...(college.trim() ? { college: college.trim() } : {}),
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        setError(data?.error || "That didn't go through. Check your email address and try again.")
        setState("idle")
        return
      }
      track("waitlist_submit", { location, stream: stream || null })
      setState("done")
    } catch {
      setError("You seem to be offline. Try again when you're connected.")
      setState("idle")
    }
  }

  if (state === "done") {
    return (
      <div role="status" className="flex flex-col items-center rounded-[28px] border border-m-line bg-m-surface p-8 text-center">
        <Mascot pose="celebrating" size={96} />
        <p className="mt-3 text-2xl font-black text-m-ink">You&rsquo;re on the list</p>
        <p className="mt-2 max-w-sm text-m-ink-muted">
          We&rsquo;ll email you when Vespor opens for your college. No spam, just the invite.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className={cn("grid gap-3", !compact && "sm:grid-cols-2")} noValidate={false}>
      <div className={cn(!compact && "sm:col-span-2")}>
        <label htmlFor={`${location}-email`} className="sr-only">
          Email address
        </label>
        <input
          id={`${location}-email`}
          type="email"
          required
          autoComplete="email"
          placeholder="you@college.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={field}
        />
      </div>
      {!compact && (
        <>
          <div>
            <label htmlFor={`${location}-stream`} className="sr-only">
              Your stream
            </label>
            <select
              id={`${location}-stream`}
              value={stream}
              onChange={(e) => setStream(e.target.value as Stream)}
              className={field}
            >
              {STREAMS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${location}-college`} className="sr-only">
              Your college (optional)
            </label>
            <input
              id={`${location}-college`}
              type="text"
              autoComplete="organization"
              placeholder="Your college (optional)"
              value={college}
              maxLength={200}
              onChange={(e) => setCollege(e.target.value)}
              className={field}
            />
          </div>
        </>
      )}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={`${location}-website`}>Website</label>
        <input
          id={`${location}-website`}
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>
      <button
        type="submit"
        disabled={state === "sending"}
        className={cn(
          "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-m-mint px-6 text-base font-extrabold text-m-on-mint transition-transform active:scale-[0.97] disabled:opacity-70",
          !compact && "sm:col-span-2"
        )}
      >
        {state === "sending" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {state === "sending" ? "Joining…" : "Join the waitlist"}
      </button>
      {error && (
        <p role="alert" className={cn("text-sm font-bold text-m-coral", !compact && "sm:col-span-2")}>
          {error}
        </p>
      )}
    </form>
  )
}
