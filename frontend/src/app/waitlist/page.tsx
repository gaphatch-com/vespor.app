"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Check, CornerDownLeft, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { CountUp } from "@/components/control/count-up"
import { StatusLamp } from "@/components/control/status-lamp"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/features/marketing/components/reveal"
import { LaunchCountdown } from "@/components/shared/launch-countdown"
import { LAUNCH_LABEL } from "@/features/marketing/marketing"
import { JoinCta } from "@/features/marketing/components/join-cta"

const perks = [
  "First in line for early access",
  "Free Student Pro during the beta",
  "Your college's community library, seeded first",
]

type WaitlistStream = "" | "ENGINEERING" | "MEDICAL" | "COMMERCE" | "OTHER"

const streamOptions: { value: WaitlistStream; label: string }[] = [
  { value: "", label: "Your stream (optional)" },
  { value: "ENGINEERING", label: "Engineering" },
  { value: "MEDICAL", label: "Medical" },
  { value: "COMMERCE", label: "Commerce" },
  { value: "OTHER", label: "Other" },
]

export default function WaitlistPage() {
  const [email, setEmail] = useState("")
  const [stream, setStream] = useState<WaitlistStream>("")
  const [college, setCollege] = useState("")
  const [website, setWebsite] = useState("") // honeypot
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [token, setToken] = useState<number | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    try {
      const source =
        new URLSearchParams(window.location.search).get("ref") || undefined
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Empty values are omitted, never sent: the schema is .strict() and
        // `stream` is an enum — `stream: ""` would 400.
        body: JSON.stringify({
          email,
          source,
          website,
          ...(stream ? { stream } : {}),
          ...(college.trim() ? { college: college.trim() } : {}),
        }),
      })
      if (res.ok) {
        const data = await res.json().catch(() => null)
        const issuedToken = typeof data?.token === "number" ? data.token : 1
        setToken(issuedToken)
        setSubmitted(true)
        toast.success("You're on the list!")
      } else {
        const data = await res.json().catch(() => null)
        toast.error(data?.error || "Something went wrong. Please try again.")
      }
    } catch {
      toast.error("Network error. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
      <SiteHeader />

      {/* Hero — the one ember moment, same language as the landing page */}
      <section className="relative flex-1">
        <div
          aria-hidden
          className="ember-glow pointer-events-none absolute inset-x-0 top-0 h-[480px]"
        />
        <div className="safe-top relative mx-auto max-w-lg px-4 pb-20 pt-14 text-center sm:px-6 sm:pt-20">
          <Reveal>
            <JoinCta showButton={false} />
            <p className="mx-auto mt-5 max-w-md text-base text-muted-foreground sm:text-lg">
              Notes, attendance with a bunk calculator, marks and CGPA, and AI
              study tools — one place. Leave your email and we&rsquo;ll call you
              in first.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <ul className="mt-8 flex flex-col items-center gap-2.5 text-sm text-muted-foreground sm:flex-row sm:justify-center sm:gap-6">
              {perks.map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 shrink-0 text-tertiary" /> {p}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.14}>
            <div className="mt-12 text-left">
              {submitted && token !== null ? (
                <div className="panel mx-auto max-w-md rounded-xl p-6 text-center sm:p-8">
                  <StatusLamp
                    tone="safe"
                    label="Confirmed"
                    className="justify-center"
                  />
                  <p className="mt-4 text-base text-foreground">
                    You&rsquo;re{" "}
                    <span className="readout font-display text-2xl font-semibold text-primary">
                      #<CountUp value={token} />
                    </span>{" "}
                    in line.
                  </p>
                  <p className="mt-1.5 truncate text-sm text-muted-foreground">
                    {email}
                  </p>

                  <p className="mt-5 text-xs text-muted-foreground">
                    No spam — we&apos;ll email you once, the day your spot
                    opens.
                  </p>

                  <Button asChild variant="secondary" className="mt-6 w-full">
                    <Link href="/">Back to home</Link>
                  </Button>
                </div>
              ) : (
                /* One question, asked big — nothing else to fill in. */
                <form
                  onSubmit={onSubmit}
                  className="panel mx-auto max-w-md rounded-xl p-6 sm:p-8"
                >
                  <label
                    htmlFor="email"
                    className="block font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
                  >
                    What&rsquo;s your email?
                  </label>
                  <div className="mt-4 flex items-center gap-2 border-b-2 border-border transition-colors focus-within:border-primary">
                    <input
                      id="email"
                      type="email"
                      required
                      autoFocus
                      placeholder="you@college.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-transparent py-2.5 text-lg text-foreground outline-hidden placeholder:text-muted-foreground/50"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      disabled={submitting}
                      aria-label="Join the waitlist"
                      className="shrink-0"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                    press Enter{" "}
                    <CornerDownLeft className="h-3 w-3" aria-hidden />
                    <span className="mx-1" aria-hidden>
                      ·
                    </span>
                    No spam — one email when it&apos;s your turn.
                  </p>

                  <div className="mt-5 grid gap-3 border-t border-border pt-5 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">
                        Stream
                      </span>
                      <select
                        value={stream}
                        onChange={(e) =>
                          setStream(e.target.value as WaitlistStream)
                        }
                        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                      >
                        {streamOptions.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">
                        College
                      </span>
                      <input
                        type="text"
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        placeholder="Your college (optional)"
                        maxLength={200}
                        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-hidden placeholder:text-muted-foreground/50 focus-visible:ring-1 focus-visible:ring-ring"
                      />
                    </label>
                  </div>

                  {/* Honeypot — hidden from humans, bots fill it */}
                  <input
                    type="text"
                    name="website"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="hidden"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                  />
                </form>
              )}
            </div>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="mt-10">
              <LaunchCountdown compact />
              <p className="mt-2.5 text-xs text-muted-foreground">
                until launch — {LAUNCH_LABEL}
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
