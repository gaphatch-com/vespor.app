"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Check,
  Cog,
  GraduationCap,
  Loader2,
  Stethoscope,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { Logo, LogoMark } from "@/components/brand/logo"

const STREAMS = [
  { id: "ENGINEERING", label: "Engineering", icon: Cog },
  { id: "MEDICAL", label: "Medical", icon: Stethoscope },
  { id: "COMMERCE", label: "Commerce", icon: BriefcaseBusiness },
  { id: "OTHER", label: "Other", icon: GraduationCap },
]

const perks = [
  "First in line for early access",
  "Free Student Pro during the beta",
  "Your college's community library, seeded first",
]

const TICKET_DIGITS = 6

// Ticket booklet spine — a row of punched holes down the card's left edge.
function PunchHoles() {
  return (
    <div
      aria-hidden
      className="absolute -left-[7px] top-6 bottom-6 flex flex-col justify-between"
    >
      {Array.from({ length: 7 }).map((_, i) => (
        <span
          key={i}
          className="h-3 w-3 rounded-full border border-border bg-surface"
        />
      ))}
    </div>
  )
}

export default function WaitlistPage() {
  const [email, setEmail] = useState("")
  const [stream, setStream] = useState<string | null>(null)
  const [college, setCollege] = useState("")
  const [website, setWebsite] = useState("") // honeypot
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [token, setToken] = useState<number | null>(null)
  const [displayDigits, setDisplayDigits] = useState(
    "0".repeat(TICKET_DIGITS)
  )
  const rollTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const [queueDate] = useState(() =>
    new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
  )

  // Once a real token number comes back, run a brief "printing" roll before
  // settling on the true digits — skipped entirely under reduced motion.
  useEffect(() => {
    if (token === null) return
    const finalStr = String(token).padStart(TICKET_DIGITS, "0")
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (reduceMotion) {
      setDisplayDigits(finalStr)
      return
    }

    let ticks = 0
    const maxTicks = 10
    rollTimer.current = setInterval(() => {
      ticks += 1
      const settled = Math.floor((ticks / maxTicks) * TICKET_DIGITS)
      setDisplayDigits(
        finalStr
          .split("")
          .map((d, i) => (i < settled ? d : String(Math.floor(Math.random() * 10))))
          .join("")
      )
      if (ticks >= maxTicks) {
        if (rollTimer.current) clearInterval(rollTimer.current)
        setDisplayDigits(finalStr)
      }
    }, 55)

    return () => {
      if (rollTimer.current) clearInterval(rollTimer.current)
    }
  }, [token])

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
        body: JSON.stringify({ email, stream, college, source, website }),
      })
      if (res.ok) {
        const data = await res.json().catch(() => null)
        setToken(typeof data?.token === "number" ? data.token : 1)
        setDone(true)
        toast.success("Token issued — you're on the list!")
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

  const streamLabel =
    STREAMS.find((s) => s.id === stream)?.label ?? "Undeclared"

  return (
    <main className="flex min-h-screen flex-col bg-surface text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={36} tilt />
          </Link>
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" /> Home
            </Link>
          </Button>
        </div>
      </header>

      <section className="relative mx-auto grid w-full max-w-5xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-8">
        <div className="margin-rule hidden lg:block" />

        {/* Intro */}
        <div className="flex flex-col gap-6 lg:pl-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-sm border border-border px-3 py-1 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />
              Now issuing tokens
            </span>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
              Take a token.{" "}
              <span className="font-serif-accent italic">
                We&apos;ll call your name.
              </span>
            </h1>
            <p className="mt-3 text-muted-foreground">
              Vespor is your academic second brain — notes, files, deadlines,
              attendance with a bunk calculator, AI study tools, and a
              WhatsApp bot. Leave your details at the counter and we&apos;ll
              call you in first.
            </p>
          </div>
          <ul className="flex flex-col gap-3 text-sm">
            {perks.map((p) => (
              <li key={p} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-tertiary text-tertiary">
                  <Check className="h-3 w-3" />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>

        {/* Ticket */}
        <div className="lg:pl-2">
          {done ? (
            <div className="mx-auto w-full max-w-sm rotate-[1.5deg] select-none">
              <div className="relative rounded-lg border border-border bg-background p-6 pl-8 shadow-[0_18px_50px_-15px_hsl(var(--foreground)/0.35)] sm:p-7 sm:pl-9">
                <PunchHoles />
                <div className="flex items-center justify-between">
                  <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                    Vespor Counter
                  </span>
                  <span className="rounded-sm bg-tertiary/10 px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wide text-tertiary">
                    Issued
                  </span>
                </div>

                <p className="mt-5 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Token no.
                </p>
                <p
                  aria-live="polite"
                  className="font-mono text-4xl font-bold tabular-nums tracking-[0.12em] text-primary sm:text-5xl"
                >
                  {displayDigits}
                </p>

                <div className="perforation mt-5" />

                <div className="mt-5 flex items-center gap-4">
                  <LogoMark size={48} aria-hidden />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold">
                      {email}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {streamLabel}
                      {college ? ` · ${college}` : ""}
                    </p>
                  </div>
                </div>

                <p className="mt-5 font-serif-accent text-lg italic leading-snug text-foreground">
                  You&apos;ll get one email — the day we call your name.
                </p>
                <p className="mt-3 text-xs text-muted-foreground">
                  Issued {queueDate}
                </p>

                <Button asChild variant="secondary" className="mt-6 w-full">
                  <Link href="/">Back to home</Link>
                </Button>
              </div>
              <div
                aria-hidden
                className="relative -mt-2 h-6 w-6 rotate-45 rounded-sm bg-secondary/80 shadow-md"
                style={{ marginLeft: "auto", marginRight: "1.5rem" }}
              />
            </div>
          ) : (
            <div className="relative rounded-lg border border-border bg-background p-6 pl-8 sm:p-8 sm:pl-10">
              <PunchHoles />
              <div className="flex items-center justify-between">
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Vespor Counter · Window 1
                </span>
                <span className="font-display text-[11px] font-bold uppercase tracking-wide text-secondary">
                  Free to join
                </span>
              </div>
              <div className="perforation my-4" />

              <form onSubmit={onSubmit} className="flex flex-col gap-5">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    Email
                  </label>
                  <Input
                    id="email"
                    type="email"
                    required
                    placeholder="you@college.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <p className="mb-1.5 text-sm font-medium">
                    What are you studying?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {STREAMS.map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setStream(id)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-sm transition",
                          stream === id
                            ? "border-primary bg-primary/5 font-medium text-primary"
                            : "border-border text-muted-foreground hover:border-primary/40"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border",
                            stream === id
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border"
                          )}
                        >
                          {stream === id && <Check className="h-3 w-3" />}
                        </span>
                        <Icon className="h-4 w-4 shrink-0" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="college"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    College{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </label>
                  <Input
                    id="college"
                    placeholder="e.g. NIT Trichy"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                  />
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

                <Button type="submit" size="lg" disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Take my token <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  No spam — we&apos;ll email you once, when it&apos;s your turn.
                </p>
              </form>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
