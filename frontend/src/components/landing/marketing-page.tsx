import Link from "next/link"
import { ArrowRight, Check, Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { BunkCalculatorWide } from "@/components/landing/bunk-calculator-wide"
import { Reveal } from "@/components/landing/reveal"
import { WaitlistCount } from "@/components/landing/waitlist-count"
import { CountdownMono } from "@/components/landing/countdown-mono"

// The full marketing page ("Vespor Landing v2"), shared by "/" (auth-aware) and
// "/landing". Warm-black, Bricolage display + Instrument Serif italic accents +
// JetBrains mono labels, orange/gold. Dark-locked via the `.v2-landing` wrapper.
export function MarketingPage() {
  // Pre-launch: primary CTAs point to the waitlist until sign-up goes live.
  const waitlistMode = process.env.NEXT_PUBLIC_WAITLIST_MODE !== "false"
  const ctaHref = waitlistMode ? "/waitlist" : "/sign-up"
  const ctaLabel = waitlistMode ? "Join the waitlist" : "Get started"

  const nav = [
    { href: "#calculator", label: "Calculator" },
    { href: "#how", label: "How it works" },
    { href: "#features", label: "Features" },
    { href: "#pricing", label: "Pricing" },
    { href: "#faq", label: "FAQ" },
  ]

  const marquee = [
    "Telegram bot",
    "WhatsApp",
    "AI flashcards",
    "65+ colleges",
    "Bunk calculator",
    "Free forever plan",
  ]

  const steps = [
    {
      n: "01",
      title: "Add your subjects",
      body: "Set up each course once — notes, files and deadlines organize themselves underneath it.",
    },
    {
      n: "02",
      title: "Log a class in seconds",
      body: "Mark attendance as you go. Vespor tracks the running percentage against your college's minimum.",
    },
    {
      n: "03",
      title: "Let it do the math",
      body: "See exactly how many classes you can skip, and let AI turn your notes into flashcards before the exam.",
    },
  ]

  const freePerks = [
    "Up to 5 subjects",
    "Notes, files & tasks",
    "Attendance + bunk calculator",
    "Browse the community library",
    "1 GB storage",
  ]
  const proPerks = [
    "Unlimited subjects",
    "Unlimited AI flashcards & quizzes",
    "Telegram bot",
    "Upload to the community",
    "10 GB storage",
  ]
  const squadPerks = [
    "Everything in Student Pro",
    "Shared subject hubs & notes",
    "Squad attendance leaderboard",
    "One person pays, everyone's in",
    "10 GB storage each",
  ]

  const notes = [
    {
      quote:
        "The bunk calculator alone is worth it. I finally know exactly when I can skip a class.",
      name: "Priya S.",
      meta: "2nd year, CSE",
    },
    {
      quote:
        "Flashcards from my own notes in seconds. Exam prep went from hours to minutes.",
      name: "Rahul M.",
      meta: "3rd year, ECE",
    },
    {
      quote:
        "Everything's finally in one place instead of buried in WhatsApp groups.",
      name: "Aisha K.",
      meta: "1st year, Commerce",
    },
  ]

  const faqs = [
    {
      q: "Is Vespor free?",
      a: "Yes — the Free plan covers subjects, notes, files, tasks and the bunk calculator, forever. Student Pro (₹99/mo) adds unlimited AI tools, the Telegram bot and community uploads.",
    },
    {
      q: "How does the bunk calculator work?",
      a: "You mark attendance per subject; Vespor tracks your running percentage against your college's minimum (75% by default, adjustable per subject) and tells you exactly how many classes you can still skip — or how many you need to attend to recover.",
    },
    {
      q: "Which colleges does it support?",
      a: "Any college. The community library is organized by college — 65+ Indian universities are registered so far, and yours gets added the moment you join.",
    },
    {
      q: "When does it launch?",
      a: "Beta opens August 1, 2026. Waitlist members get in first, with free Student Pro during the beta.",
    },
  ]

  const eyebrow = "text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground font-mono"

  return (
    <main className="v2-landing relative flex min-h-screen flex-col bg-background text-foreground">
      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="glass sticky top-0 z-50 border-b border-border/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="h-6 w-6 rounded-full bg-primary" aria-hidden />
            <span className="font-display text-lg font-bold tracking-tight">
              Vespor
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            {nav.map((n) => (
              <a key={n.href} href={n.href} className="transition-colors hover:text-foreground">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/sign-in"
              className="hidden text-sm text-muted-foreground transition-colors hover:text-foreground sm:block"
            >
              Sign in
            </Link>
            <Button asChild size="sm" className="rounded-full px-4">
              <Link href={ctaHref}>Join waitlist</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="v2-hero-rings pointer-events-none absolute inset-0 hidden lg:block"
        />
        <div className="safe-top relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pb-28 sm:pt-24">
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <p className={`flex items-center gap-2 ${eyebrow}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
                For India&rsquo;s college students — beta opens Aug 1
              </p>
              <h1 className="mt-6 font-display text-5xl font-extrabold leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
                Know exactly when you can{" "}
                <span className="serif-accent">skip class.</span>
              </h1>
              <p className="mt-7 max-w-md text-base text-muted-foreground sm:text-lg">
                Notes, files, deadlines and attendance — out of six apps and a
                dozen WhatsApp groups, into one calm place that shows you where
                you stand.
              </p>

              <div className="mt-9 flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex flex-row items-stretch gap-3">
                  <Button asChild size="lg" className="rounded-full px-7">
                    <Link href={ctaHref}>{ctaLabel}</Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="rounded-full border-border px-7"
                  >
                    <a href="#calculator">Try the calculator</a>
                  </Button>
                </div>
              </div>

              <p className="mt-6 font-mono text-xs text-muted-foreground">
                <span className="text-muted-foreground/70">launch in</span>{" "}
                <CountdownMono className="text-foreground" />
                <WaitlistCount className="ml-3 border-l border-border pl-3 text-muted-foreground" />
              </p>
            </div>

            {/* Floating attendance stat cards */}
            <div className="relative hidden h-[420px] lg:block">
              <StatCard
                className="absolute right-4 top-6 w-64 rotate-1"
                label="Maths III · today 9am"
                pct="73%"
                pctClass="text-v2-gold"
                note="attend this one."
              />
              <StatCard
                className="absolute right-10 top-44 w-64 -rotate-2"
                label="Data structures"
                pct="81%"
                pctClass="text-primary"
                note="skip 2, you're fine."
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Marquee ────────────────────────────────────────────── */}
      <section className="overflow-hidden border-y border-border py-4">
        <div className="v2-marquee-track font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
          {[0, 1].map((dup) => (
            <span key={dup} className="flex items-center" aria-hidden={dup === 1}>
              {marquee.map((m) => (
                <span key={m} className="flex items-center">
                  <span className="px-6">{m}</span>
                  <span className="h-1 w-1 rounded-full bg-primary" />
                </span>
              ))}
            </span>
          ))}
        </div>
      </section>

      {/* ── Bunk calculator ────────────────────────────────────── */}
      <section id="calculator" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(01)</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              The <span className="serif-accent">bunk</span> calculator.
            </h2>
            <p className="mt-3 max-w-lg text-muted-foreground">
              This is the real thing, live. Drag the sliders and watch your
              margin against the 75% minimum.
            </p>
          </Reveal>
          <div className="mt-10">
            <BunkCalculatorWide />
          </div>
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────────── */}
      <section id="how" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(02)</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Three steps from{" "}
              <span className="serif-accent">scattered</span> to organized.
            </h2>
          </Reveal>
          <div className="mt-12 divide-y divide-border border-t border-border">
            {steps.map((s) => (
              <Reveal key={s.n}>
                <div className="grid gap-4 py-8 sm:grid-cols-[auto_1fr_1.4fr] sm:items-baseline sm:gap-10">
                  <span className="font-display text-3xl font-bold text-primary">
                    {s.n}
                  </span>
                  <h3 className="font-display text-lg font-semibold">{s.title}</h3>
                  <p className="text-sm text-muted-foreground">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features (bento) ───────────────────────────────────── */}
      <section id="features" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(03)</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need{" "}
              <span className="serif-accent">for the term.</span>
            </h2>
            <p className="mt-3 max-w-lg text-muted-foreground">
              Nothing to configure — ready the moment you add your first subject.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {/* Subject library — wide */}
            <div className="rounded-2xl border border-border bg-card p-6 md:col-span-2">
              <div className="mb-6 flex flex-wrap gap-2 font-mono text-xs">
                {[
                  ["Data Structures", "81%"],
                  ["Mathematics III", "73%"],
                  ["DBMS", "88%"],
                ].map(([name, pct]) => (
                  <span
                    key={name}
                    className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1.5"
                  >
                    {name}{" "}
                    <span className="text-primary">{pct}</span>
                  </span>
                ))}
              </div>
              <h3 className="font-display text-lg font-semibold">Subject library</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Every course as its own hub — notes, files and links, organized
                by subject instead of six apps.
              </p>
            </div>

            {/* Bunk calculator — tall accent */}
            <div className="rounded-2xl border border-border bg-card p-6">
              <p className="font-display text-5xl font-extrabold text-primary">
                75<span className="text-2xl align-super">%</span>
              </p>
              <h3 className="mt-4 font-display text-lg font-semibold">
                Bunk calculator
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                See instantly how many classes you can safely skip.
              </p>
            </div>

            {/* AI study tools */}
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="mb-5 flex gap-1.5" aria-hidden>
                {["bg-primary", "bg-v2-gold", "bg-muted-foreground"].map((c, i) => (
                  <span
                    key={i}
                    className={`h-6 w-6 rounded-md ${c === "bg-v2-gold" ? "" : c}`}
                    style={c === "bg-v2-gold" ? { background: "hsl(var(--v2-gold))" } : undefined}
                  />
                ))}
              </div>
              <h3 className="font-display text-lg font-semibold">AI study tools</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Flashcards and quizzes from your own notes in seconds.
              </p>
            </div>

            {/* Telegram bot */}
            <div className="rounded-2xl border border-border bg-card p-6">
              <p className="mb-5 rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-muted-foreground">
                <span className="text-primary">→ /bunk maths</span> · &ldquo;Skip 2,
                you&rsquo;re safe&rdquo;
              </p>
              <h3 className="font-display text-lg font-semibold">Telegram bot</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Notes, AI and bunk counts from the app you live in.
              </p>
            </div>

            {/* College community — wide */}
            <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 md:col-span-1">
              <p className="font-display text-4xl font-extrabold">
                65<span className="text-primary">+</span>
                <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  colleges registered
                </span>
              </p>
              <div className="mt-6">
                <h3 className="font-display text-lg font-semibold">
                  College community
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Verified notes and past-year papers from seniors and
                  classmates at your own college.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pricing (Free + Student Pro + Squad) ───────────────── */}
      <section id="pricing" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(04)</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Simple, <span className="serif-accent">student-priced.</span>
            </h2>
            <p className="mt-3 text-muted-foreground">
              Start free. Upgrade solo, or split it with your hostel floor.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {/* Free */}
            <div className="flex flex-col rounded-2xl border border-border bg-card p-7">
              <h3 className="font-display text-lg font-semibold">Free</h3>
              <p className="mt-3 font-display text-4xl font-extrabold">
                ₹0
                <span className="ml-1 text-sm font-medium text-muted-foreground">
                  / forever
                </span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Everything to survive the term.
              </p>
              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {freePerks.map((p) => (
                  <li key={p} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              <Button asChild variant="outline" className="mt-7 w-full rounded-full border-border">
                <Link href={ctaHref}>Join the waitlist</Link>
              </Button>
            </div>

            {/* Student Pro — highlighted */}
            <div className="relative flex flex-col rounded-2xl border border-primary bg-card p-7">
              <span className="absolute right-6 top-7 rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-primary-foreground">
                Most popular
              </span>
              <h3 className="font-display text-lg font-semibold">Student Pro</h3>
              <p className="mt-3 font-display text-4xl font-extrabold">
                ₹99
                <span className="ml-1 text-sm font-medium text-muted-foreground">
                  / month
                </span>
              </p>
              <p className="mt-2 text-sm text-primary">
                or ₹799 / year — save 33%
              </p>
              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {proPerks.map((p) => (
                  <li key={p} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              <Button asChild className="mt-7 w-full rounded-full">
                <Link href={ctaHref}>Join the waitlist</Link>
              </Button>
            </div>

            {/* Squad */}
            <div className="relative flex flex-col rounded-2xl border border-border bg-card p-7">
              <span className="absolute right-6 top-7 rounded-full border border-primary/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-primary">
                New
              </span>
              <h3 className="font-display text-lg font-semibold">Squad</h3>
              <p className="mt-3 font-display text-4xl font-extrabold">
                ₹69
                <span className="ml-1 text-sm font-medium text-muted-foreground">
                  / month each
                </span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                4–8 friends, one bill — save 30%
              </p>
              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {squadPerks.map((p) => (
                  <li key={p} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              <Button asChild variant="outline" className="mt-7 w-full rounded-full border-border">
                <Link href={ctaHref}>Join the waitlist</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonials ───────────────────────────────────────── */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(05)</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Notes from students{" "}
              <span className="serif-accent">who tried it.</span>
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {notes.map((n) => (
              <Reveal key={n.name}>
                <figure className="flex h-full flex-col rounded-2xl border border-border bg-card p-6">
                  <blockquote className="flex-1 text-sm leading-relaxed">
                    {n.quote}
                  </blockquote>
                  <figcaption className="mt-6 flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground">
                      {n.name[0]}
                    </span>
                    <span className="text-sm">
                      <span className="block font-semibold">{n.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {n.meta}
                      </span>
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────── */}
      <section id="faq" className="border-b border-border">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(06)</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Questions, <span className="serif-accent">answered.</span>
            </h2>
          </Reveal>
          <div className="mt-10 divide-y divide-border border-t border-border">
            {faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display font-semibold">
                  {f.q}
                  <Plus className="h-4 w-4 shrink-0 text-primary group-open:hidden" />
                  <Minus className="hidden h-4 w-4 shrink-0 text-primary group-open:block" />
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ──────────────────────────────────────────── */}
      <section className="safe-bottom px-4 py-20 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-primary px-6 py-16 text-center text-primary-foreground sm:py-20">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary-foreground/70">
            Opens August 1, 2026 — <CountdownMono />
          </p>
          <h2 className="mx-auto mt-5 max-w-2xl font-display text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl">
            Your academic life,{" "}
            <span className="font-serif font-normal italic">
              minus the chaos.
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-primary-foreground/80">
            Join the waitlist now and you&rsquo;re first through the door — free
            Student Pro during the beta.
          </p>
          <div className="mt-8 flex justify-center">
            <Button
              asChild
              size="lg"
              className="rounded-full bg-background px-8 text-foreground hover:bg-background/90"
            >
              <Link href={ctaHref}>
                Join now <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer className="relative overflow-hidden border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="h-6 w-6 rounded-full bg-primary" aria-hidden />
                <span className="font-display text-lg font-bold">Vespor</span>
              </div>
              <p className="mt-4 max-w-xs text-sm text-muted-foreground">
                Your academic second brain — notes, attendance, AI study tools
                and a Telegram bot. Built for Indian college students.
              </p>
              <a
                href="mailto:hello@vespor.app"
                className="mt-4 inline-block font-mono text-sm text-primary"
              >
                hello@vespor.app
              </a>
            </div>
            {[
              {
                head: "Product",
                links: [
                  ["Features", "#features"],
                  ["Pricing", "#pricing"],
                  ["FAQ", "#faq"],
                  ["Waitlist", ctaHref],
                ],
              },
              {
                head: "Company",
                links: [
                  ["About", "/about"],
                  ["Contact", "/contact"],
                  ["News", "/news"],
                ],
              },
              {
                head: "Legal",
                links: [
                  ["Privacy", "/privacy"],
                  ["Terms", "/terms"],
                  ["Refund", "/refund"],
                ],
              },
            ].map((col) => (
              <div key={col.head}>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  {col.head}
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                  {col.links.map(([label, href]) => (
                    <li key={label}>
                      <Link href={href} className="transition-colors hover:text-foreground">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
            <span>© 2026 Vespor. All rights reserved.</span>
            <span>Made in India 🇮🇳</span>
          </div>
        </div>
        {/* VESPOR watermark */}
        <div
          aria-hidden
          className="pointer-events-none select-none overflow-hidden text-center"
        >
          <span className="block font-display text-[19vw] font-extrabold leading-[0.8] tracking-tight text-foreground/[0.04]">
            VESPOR
          </span>
        </div>
      </footer>
    </main>
  )
}

function StatCard({
  className,
  label,
  pct,
  pctClass,
  note,
}: {
  className?: string
  label: string
  pct: string
  pctClass: string
  note: string
}) {
  return (
    <div
      className={`rounded-2xl border border-border bg-card/90 p-4 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)] backdrop-blur ${className}`}
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 flex items-baseline gap-2">
        <span className={`font-display text-3xl font-extrabold ${pctClass}`}>
          {pct}
        </span>
        <span className="text-sm text-muted-foreground">{note}</span>
      </p>
    </div>
  )
}
