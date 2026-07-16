"use client"

import { useMemo, useRef, useState, useEffect } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  Cog,
  GraduationCap,
  Loader2,
  Stethoscope,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { CountUp } from "@/components/control/count-up"
import { StatusLamp } from "@/components/control/status-lamp"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/components/landing/reveal"

const STREAMS = [
  { id: "ENGINEERING", label: "Engineering", icon: Cog },
  { id: "MEDICAL", label: "Medical", icon: Stethoscope },
  { id: "COMMERCE", label: "Commerce", icon: BriefcaseBusiness },
  { id: "OTHER", label: "Other", icon: GraduationCap },
]

type University = {
  id: string
  name: string
  shortName: string | null
  city: string | null
}

const perks = [
  "First in line for early access",
  "Free Student Pro during the beta",
  "Your college's community library, seeded first",
]

// College field — a searchable dropdown over the real universities registry
// (the same /api/universities list onboarding uses), falling back to
// free text if a college isn't in the list yet or the registry is offline.
function CollegePicker({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["universities"],
    queryFn: async () => {
      const res = await fetch("/api/universities")
      if (!res.ok) return []
      return res.json()
    },
    staleTime: 5 * 60 * 1000,
  })

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase()
    if (!q) return universities.slice(0, 6)
    return universities
      .filter((u) =>
        `${u.name} ${u.shortName ?? ""} ${u.city ?? ""}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6)
  }, [universities, value])

  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    return () => document.removeEventListener("mousedown", onPointerDown)
  }, [])

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative">
        <Input
          id="college"
          placeholder="Search your college…"
          value={value}
          onChange={(e) => {
            onChange(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          autoComplete="off"
          className="peer pr-8"
        />
        <ChevronDown
          aria-hidden
          className={cn(
            "pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
        <span
          aria-hidden
          className="absolute inset-x-0 -bottom-px h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-300 ease-out peer-focus:scale-x-100"
        />
      </div>

      {open && (
        <div className="vespor-dropdown-in absolute z-20 mt-1.5 w-full overflow-hidden rounded-md border border-border bg-background shadow-lg">
          {filtered.length > 0 ? (
            <ul className="max-h-56 overflow-y-auto py-1">
              {filtered.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(u.shortName ?? u.name)
                      setOpen(false)
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                  >
                    <span>
                      {u.name}
                      {u.city ? (
                        <span className="text-muted-foreground">
                          {" "}
                          · {u.city}
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-3 py-2.5 text-xs text-muted-foreground">
              {value.trim()
                ? `No match — we'll use "${value.trim()}".`
                : "Type to search, or enter your college."}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export default function WaitlistPage() {
  const [email, setEmail] = useState("")
  const [stream, setStream] = useState<string | null>(null)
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
        body: JSON.stringify({ email, stream, college, source, website }),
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

  const streamLabel =
    STREAMS.find((s) => s.id === stream)?.label ?? "Undeclared"

  return (
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
      <SiteHeader />

      {/* Hero — the one ember moment, same language as the landing page */}
      <section className="relative">
        <div
          aria-hidden
          className="ember-glow pointer-events-none absolute inset-x-0 top-0 h-[480px]"
        />
        <div className="safe-top relative mx-auto max-w-lg px-4 pb-20 pt-14 text-center sm:px-6 sm:pt-20">
          <Reveal>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              Now issuing spots
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-5xl">
              Be first through the door.
            </h1>
            <p className="mx-auto mt-4 max-w-md text-base text-muted-foreground sm:text-lg">
              Vespor is your academic second brain — notes, files, deadlines,
              attendance with a bunk calculator, AI study tools, and a
              Telegram bot. Leave your email and we&rsquo;ll call you in
              first.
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
            <div className="mt-10 text-left">
              {submitted && token !== null ? (
                <div className="panel mx-auto max-w-sm rounded-xl p-6 text-center sm:p-8">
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

                  <div className="my-6 border-t border-border" />

                  <p className="truncate text-sm font-medium text-foreground">
                    {email}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {streamLabel}
                    {college ? ` · ${college}` : ""}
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
                <div className="panel mx-auto max-w-sm rounded-xl p-6 sm:p-8">
                  <form onSubmit={onSubmit} className="flex flex-col gap-5">
                    <div>
                      <label
                        htmlFor="email"
                        className="mb-1.5 block text-xs font-medium text-muted-foreground"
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
                      <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                        What are you studying?
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {STREAMS.map(({ id, label, icon: Icon }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setStream(id)}
                            className={cn(
                              "flex items-center gap-2 rounded-md border px-3 py-2.5 text-sm transition-colors",
                              stream === id
                                ? "border-primary bg-primary/5 font-medium text-primary"
                                : "border-border text-muted-foreground hover:border-primary/40"
                            )}
                          >
                            <Icon className="h-4 w-4 shrink-0" aria-hidden />
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="college"
                        className="mb-1.5 block text-xs font-medium text-muted-foreground"
                      >
                        College{" "}
                        <span className="font-normal normal-case text-muted-foreground">
                          (optional)
                        </span>
                      </label>
                      <CollegePicker value={college} onChange={setCollege} />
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
                          Join the waitlist <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                    <p className="text-center text-xs text-muted-foreground">
                      No spam — we&apos;ll email you once, when it&apos;s your
                      turn.
                    </p>
                  </form>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
