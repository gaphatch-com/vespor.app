"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowLeft,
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
import { Logo, LogoMark } from "@/components/brand/logo"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"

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

const TICKET_DIGITS = 6

// Console ticker strip — restates facts already on the page (see the perks
// list and footnote below), the way a real instrument readout loops its own
// status line rather than advertising.
const TICKER_ITEMS = [
  "WINDOW 1 // ENROLLMENT OPEN",
  "FREE TO JOIN",
  "ONE SIGNAL WHEN IT'S YOUR TURN",
  "NO SPAM, NO SPINNING WHEELS",
]

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReduced(mq.matches)
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches)
    mq.addEventListener("change", handler)
    return () => mq.removeEventListener("change", handler)
  }, [])
  return reduced
}

// A terminal readout board — each tile flips per tick like an instrument
// digit wheel, settling left-to-right on the real enrollment token, the way a
// counter display locks in a number rather than just printing it.
function DigitBoard({
  token,
  reducedMotion,
}: {
  token: number
  reducedMotion: boolean
}) {
  const finalStr = String(token).padStart(TICKET_DIGITS, "0")
  const [displayDigits, setDisplayDigits] = useState(() =>
    reducedMotion ? finalStr : "0".repeat(TICKET_DIGITS)
  )
  const [tick, setTick] = useState(0)
  const [settledCount, setSettledCount] = useState(
    reducedMotion ? TICKET_DIGITS : 0
  )

  useEffect(() => {
    if (reducedMotion) {
      setDisplayDigits(finalStr)
      setSettledCount(TICKET_DIGITS)
      return
    }
    let ticks = 0
    const maxTicks = 14
    const timer = setInterval(() => {
      ticks += 1
      const settled = Math.floor((ticks / maxTicks) * TICKET_DIGITS)
      setSettledCount(settled)
      setTick(ticks)
      setDisplayDigits(
        finalStr
          .split("")
          .map((d, i) =>
            i < settled ? d : String(Math.floor(Math.random() * 10))
          )
          .join("")
      )
      if (ticks >= maxTicks) {
        clearInterval(timer)
        setDisplayDigits(finalStr)
        setSettledCount(TICKET_DIGITS)
      }
    }, 65)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalStr, reducedMotion])

  return (
    <div className="flex items-center gap-1">
      <div aria-hidden className="flex gap-1">
        {displayDigits.split("").map((d, i) => (
          <span
            key={i}
            className="glow-primary relative flex h-10 w-7 items-center justify-center overflow-hidden rounded-sm border border-border bg-card sm:h-12 sm:w-8"
            style={{ perspective: "160px" }}
          >
            <span
              key={i < settledCount ? "settled" : tick}
              className="vespor-flap-inner readout text-glow font-display text-xl font-bold text-primary sm:text-2xl"
            >
              {d}
            </span>
          </span>
        ))}
      </div>
      <span className="sr-only" aria-live="polite">
        {settledCount === TICKET_DIGITS ? `Token number ${finalStr}` : ""}
      </span>
    </div>
  )
}

// One-shot scatter of signal-burst dots — the console flourish that fires the
// moment a token is issued, in the same tri-tone palette as the rest of the
// instrument panel.
function ChadBurst() {
  const bits = useMemo(
    () =>
      Array.from({ length: 12 }).map((_, i) => ({
        left: 6 + Math.random() * 88,
        delay: Math.random() * 120,
        duration: 700 + Math.random() * 400,
        rotate: Math.random() * 360,
        tone: ["bg-primary", "bg-secondary", "bg-tertiary"][i % 3],
      })),
    []
  )
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-14 z-10 h-0 overflow-visible"
    >
      {bits.map((b, i) => (
        <span
          key={i}
          className={cn(
            "vespor-chad absolute h-1.5 w-1.5 rounded-[1px]",
            b.tone
          )}
          style={{
            left: `${b.left}%`,
            animationDelay: `${b.delay}ms`,
            animationDuration: `${b.duration}ms`,
            transform: `rotate(${b.rotate}deg)`,
          }}
        />
      ))}
    </div>
  )
}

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
  const reducedMotion = usePrefersReducedMotion()
  const [email, setEmail] = useState("")
  const [stream, setStream] = useState<string | null>(null)
  const [justSelected, setJustSelected] = useState<string | null>(null)
  const [college, setCollege] = useState("")
  const [website, setWebsite] = useState("") // honeypot
  const [submitting, setSubmitting] = useState(false)
  const [stage, setStage] = useState<"form" | "tearing" | "issued">("form")
  const [token, setToken] = useState<number | null>(null)
  const [showChad, setShowChad] = useState(false)
  const stampTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tearTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const chadTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [queueDate] = useState(() =>
    new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  )

  useEffect(() => {
    return () => {
      if (stampTimer.current) clearTimeout(stampTimer.current)
      if (tearTimer.current) clearTimeout(tearTimer.current)
      if (chadTimer.current) clearTimeout(chadTimer.current)
    }
  }, [])

  function selectStream(id: string) {
    setStream(id)
    if (reducedMotion) return
    if (stampTimer.current) clearTimeout(stampTimer.current)
    setJustSelected(id)
    stampTimer.current = setTimeout(() => setJustSelected(null), 320)
  }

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
        toast.success("Token issued — you're on the list!")
        if (reducedMotion) {
          setStage("issued")
        } else {
          setStage("tearing")
          tearTimer.current = setTimeout(() => {
            setStage("issued")
            setShowChad(true)
            chadTimer.current = setTimeout(() => setShowChad(false), 900)
          }, 320)
        }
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

  const tickerText = TICKER_ITEMS.join("   ·   ")

  return (
    <main className="relative flex min-h-screen flex-col text-foreground">
      <div
        aria-hidden
        className="grid-field scanlines pointer-events-none fixed inset-0 opacity-70"
      />

      {/* Header */}
      <header className="glass safe-top sticky top-0 z-30 border-b border-border/60">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={34} />
          </Link>
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" /> Home
            </Link>
          </Button>
        </div>
      </header>

      {/* Console ticker, like a status line above an instrument */}
      <div
        aria-hidden
        className="relative overflow-hidden border-b border-border bg-card/60"
      >
        <div
          className={cn(
            "label-mono flex whitespace-nowrap py-1.5",
            !reducedMotion && "vespor-marquee-track"
          )}
        >
          {(reducedMotion ? [tickerText] : [tickerText, tickerText]).map(
            (t, i) => (
              <span key={i} className="shrink-0 px-6">
                {t}
              </span>
            )
          )}
        </div>
      </div>

      <section className="relative mx-auto grid w-full max-w-5xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-10">
        {/* Intro */}
        <div className="flex flex-col gap-6">
          <div>
            <div
              className="cr-boot inline-flex"
              style={{ animationDelay: "0.05s" }}
            >
              <StatusLamp tone="live" label="NOW ISSUING TOKENS" />
            </div>
            <h1
              className="cr-boot mt-4 font-display text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl"
              style={{ animationDelay: "0.12s" }}
            >
              Reserve your slot.
              <br />
              <span className="text-glow text-primary">
                We&rsquo;ll signal your terminal.
              </span>
            </h1>
            <p
              className="cr-boot mt-4 max-w-md text-muted-foreground"
              style={{ animationDelay: "0.2s" }}
            >
              Vespor is your academic second brain — notes, files, deadlines,
              attendance with a bunk calculator, AI study tools, and a
              Telegram bot. Leave your details at the terminal and
              we&apos;ll call you in first.
            </p>
          </div>
          <ul className="flex flex-col gap-3 text-sm">
            {perks.map((p, i) => (
              <li
                key={p}
                className="cr-boot flex items-center gap-2.5"
                style={{ animationDelay: `${0.28 + i * 0.08}s` }}
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-tertiary text-tertiary">
                  <Check className="h-3 w-3" />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>

        {/* Terminal */}
        <div
          className="cr-boot relative"
          style={{ animationDelay: "0.16s" }}
        >
          {stage === "issued" && token !== null ? (
            <div
              className={cn(
                "relative mx-auto w-full max-w-sm select-none",
                !reducedMotion && "vespor-ticket-drop"
              )}
            >
              {showChad && !reducedMotion && <ChadBurst />}
              <Panel
                scan
                title="ENROLLMENT TERMINAL"
                headerRight={<StatusLamp tone="safe" label="ISSUED" />}
              >
                <p className="label-mono">TOKEN NO.</p>
                <div className="mt-2">
                  <DigitBoard token={token} reducedMotion={reducedMotion} />
                </div>

                <div className="my-5 border-t border-border" />

                <div className="flex items-center gap-4">
                  <LogoMark size={40} aria-hidden />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-foreground">
                      {email}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {streamLabel}
                      {college ? ` · ${college}` : ""}
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-relaxed text-foreground">
                  You&apos;ll get one signal — the day we call your name.
                </p>
                <p className="label-mono mt-3">ISSUED {queueDate}</p>

                <Button asChild variant="secondary" className="pressable mt-6 w-full">
                  <Link href="/">Back to home</Link>
                </Button>
              </Panel>
            </div>
          ) : (
            <div
              className={cn(
                "relative",
                stage === "tearing" && "vespor-ticket-tear"
              )}
            >
              <Panel
                title="ENROLLMENT TERMINAL // WINDOW 1"
                headerRight={<StatusLamp tone="live" label="FREE TO JOIN" />}
              >
                <form onSubmit={onSubmit} className="flex flex-col gap-5">
                  <div>
                    <label htmlFor="email" className="label-mono mb-1.5 block">
                      Email
                    </label>
                    <div className="relative">
                      <Input
                        id="email"
                        type="email"
                        required
                        placeholder="you@college.edu"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="peer"
                      />
                      <span
                        aria-hidden
                        className="absolute inset-x-0 -bottom-px h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-300 ease-out peer-focus:scale-x-100"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="label-mono mb-1.5">What are you studying?</p>
                    <div className="grid grid-cols-2 gap-2">
                      {STREAMS.map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => selectStream(id)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-sm transition duration-150 hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 active:scale-[0.97]",
                            stream === id
                              ? "border-primary bg-primary/5 font-medium text-primary"
                              : "border-border text-muted-foreground hover:border-primary/40",
                            justSelected === id && "vespor-stamp-select"
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border transition-colors",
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
                    <label htmlFor="college" className="label-mono mb-1.5 block">
                      College{" "}
                      <span className="normal-case tracking-normal text-muted-foreground">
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

                  <Button
                    type="submit"
                    size="lg"
                    disabled={submitting}
                    className="pressable transition-transform active:scale-[0.98]"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        Take my token <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    No spam — we&apos;ll signal you once, when it&apos;s your
                    turn.
                  </p>
                </form>
              </Panel>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
