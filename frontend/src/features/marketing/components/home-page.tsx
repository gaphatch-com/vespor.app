import Link from "next/link"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { BunkCalculatorWide } from "@/features/marketing/components/bunk-calculator-wide"
import { CountdownMono } from "@/features/marketing/components/countdown-mono"
import { HeroBunkWidget } from "@/features/marketing/components/hero-bunk-widget"
import { JoinCta } from "@/features/marketing/components/join-cta"
import { Reveal } from "@/features/marketing/components/reveal"
import { WaitlistCount } from "@/features/marketing/components/waitlist-count"
import {
  getPrimaryCta,
  LAUNCH_LABEL,
  LAUNCH_LABEL_SHORT,
} from "@/features/marketing/marketing"

// The one home page, shared by "/" (auth-aware) and "/landing" (no-redirect
// preview alias). Warm editorial: paper surfaces, Bricolage display with one
// Instrument Serif accent per heading, JetBrains mono eyebrows, orange as
// warmth. Built on the shared SiteHeader/SiteFooter shell — the old inline
// 669-line MarketingPage shell (and its phantom Squad tier, 65+ colleges
// claim, and marquee) is gone.
//
// Design thesis: the bunk calculator IS the pitch, so it doesn't wait for a
// scroll — the tilted "attendance slip" widget sits in the hero next to the
// headline, answering the question the H1 asks before the visitor has to
// take our word for it. The full instrument (BunkCalculatorWide) follows
// immediately after as the same math at full size, with real controls.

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

const features = [
  {
    title: "Subject library",
    body: "Every course as its own hub — notes, files and links, organized by subject instead of six apps.",
    wide: true,
  },
  {
    title: "Bunk calculator",
    body: "See instantly how many classes you can safely skip — live against your college's minimum.",
  },
  {
    title: "AI study tools",
    body: "Flashcards and quizzes from your own notes in seconds — not a blank prompt box.",
  },
  {
    title: "Marks & CGPA",
    body: "Your real grades on your own college's scale — not a guess.",
  },
  {
    title: "Community library",
    body: "Verified notes and past-year papers from seniors and classmates at your own college — your library starts the moment you type your college's name.",
    wide: true,
  },
]

const freePerks = [
  "Up to 5 subjects",
  "Notes, files & tasks",
  "Attendance + bunk calculator",
  "3 AI generations / day",
  "1 GB storage",
]

const proPerks = [
  "Unlimited subjects",
  "Unlimited AI flashcards & quizzes",
  "Unlimited marks, grades & CGPA history",
  "Upload to the community",
  "10 GB storage",
]

const faqs = [
  {
    q: "Is Vespor free?",
    a: "Yes — the Free plan covers subjects, notes, files, tasks and the bunk calculator, forever. Student Pro (₹99/mo) adds unlimited AI tools, full marks history and community uploads.",
  },
  {
    q: "How does the bunk calculator work?",
    a: "You mark attendance per subject; Vespor tracks your running percentage against your college's minimum (75% by default, adjustable per subject) and tells you exactly how many classes you can still skip — or how many you need to attend to recover.",
  },
  {
    q: "Which colleges does it support?",
    a: "Any college. You type your college's name when you set up your account, and your community library organizes itself around it from day one — no preset list to wait for.",
  },
  {
    q: "When does it launch?",
    a: `Beta opens ${LAUNCH_LABEL}. Waitlist members get in first, with free Student Pro during the beta.`,
  },
]

const eyebrow =
  "font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground"

export function HomePage() {
  const cta = getPrimaryCta()

  return (
    <main className="relative flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      {/* ── Hero — the question, and the answer, in the same breath ── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="ember-glow pointer-events-none absolute inset-x-0 top-0 h-[480px]"
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
            <div className="text-center lg:text-left">
              <p
                className={`justify-center lg:justify-start ${eyebrow} flex items-center gap-2`}
              >
                For India&rsquo;s college students — beta opens{" "}
                {LAUNCH_LABEL_SHORT}
              </p>
              <h1 className="mx-auto mt-6 max-w-xl font-display text-5xl font-extrabold leading-[0.98] tracking-tight sm:text-6xl lg:mx-0 lg:text-6xl xl:text-7xl">
                How many classes can you{" "}
                <em className="serif-accent">actually skip?</em>
              </h1>
              <p className="mx-auto mt-7 max-w-md text-base text-muted-foreground sm:text-lg lg:mx-0">
                That slip on the right isn&rsquo;t a mockup — it&rsquo;s the
                real math, live. Notes, files, deadlines and attendance, out
                of six apps and a dozen WhatsApp groups, into one place that
                always knows the number.
              </p>

              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
                <Button asChild size="lg" className="rounded-full px-7">
                  <Link href={cta.href}>{cta.label}</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="rounded-full border-border px-7"
                >
                  <a href="#calculator">See the full instrument</a>
                </Button>
              </div>

              <p className="mt-6 font-mono text-xs text-muted-foreground">
                <span className="text-muted-foreground/70">launch in</span>{" "}
                <CountdownMono className="text-foreground" />
                <WaitlistCount className="ml-3 border-l border-border pl-3 text-muted-foreground" />
              </p>
            </div>

            <div className="flex justify-center lg:justify-end">
              <HeroBunkWidget />
            </div>
          </div>
        </div>
      </section>

      {/* ── Bunk calculator — the honest demo, at full size ─────── */}
      <section id="calculator" className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(01) — Same math, full instrument</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              The <em className="serif-accent">bunk</em> calculator, in full.
            </h2>
            <p className="mt-3 max-w-lg text-muted-foreground">
              You just saw the one-slider glance. This is the whole
              instrument — attended vs. held, a live gauge, and the exact
              margin against your college&rsquo;s minimum. Same production
              code the app runs.
            </p>
          </Reveal>
          <div className="mt-10">
            <BunkCalculatorWide />
          </div>
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────────── */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(02) — How it works</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Three steps from <em className="serif-accent">scattered</em> to
              organized.
            </h2>
          </Reveal>
          <div className="mt-12 divide-y divide-border border-t border-border">
            {steps.map((s) => (
              <Reveal key={s.n}>
                <div className="grid gap-4 py-8 sm:grid-cols-[auto_1fr_1.4fr] sm:items-baseline sm:gap-10">
                  <span className="font-display text-3xl font-bold text-primary">
                    {s.n}
                  </span>
                  <h3 className="font-display text-lg font-semibold">
                    {s.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────────── */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(03) — Features</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need <em className="serif-accent">for the term.</em>
            </h2>
            <p className="mt-3 max-w-lg text-muted-foreground">
              Nothing to configure — ready the moment you add your first
              subject.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {features.map((f, i) => (
              <Reveal
                key={f.title}
                className={f.wide ? "md:col-span-2" : undefined}
              >
                <div className="panel h-full rounded-xl p-6">
                  <span className="font-mono text-xs text-muted-foreground/70">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-1 font-display text-lg font-semibold">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <p className="mt-8 text-sm text-muted-foreground">
              Want the live demos?{" "}
              <Link
                href="/features"
                className="font-medium text-primary underline underline-offset-2"
              >
                Try two of them on the features page
              </Link>
              .
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── Pricing (Free + Student Pro — the only two tiers) ──── */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(04) — Pricing</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Simple, <em className="serif-accent">student-priced.</em>
            </h2>
            <p className="mt-3 text-muted-foreground">
              Start free, forever. Upgrade when you want unlimited AI.
            </p>
          </Reveal>

          <div className="mx-auto mt-12 grid max-w-3xl gap-5 sm:grid-cols-2">
            <Reveal>
              <div className="panel flex h-full flex-col rounded-xl p-7">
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
                <Button
                  asChild
                  variant="outline"
                  className="mt-7 w-full rounded-full border-border"
                >
                  <Link href={cta.href}>{cta.label}</Link>
                </Button>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="h-full rounded-xl ring-1 ring-primary/30">
                <div className="panel flex h-full flex-col rounded-xl p-7">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-semibold">
                      Student Pro
                    </h3>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-primary">
                      Most popular
                    </span>
                  </div>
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
                    <Link href={cta.href}>{cta.label}</Link>
                  </Button>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal>
            <p className="mt-8 text-center text-sm text-muted-foreground">
              <Link
                href="/pricing"
                className="font-medium text-primary underline underline-offset-2"
              >
                Compare plans in full
              </Link>
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────── */}
      <section id="faq" className="border-t border-border">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-28">
          <Reveal>
            <p className={eyebrow}>(05) — FAQ</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Questions, <em className="serif-accent">answered.</em>
            </h2>
          </Reveal>
          <div className="mt-10 divide-y divide-border border-t border-border">
            {faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display font-semibold">
                  {f.q}
                  <span
                    aria-hidden
                    className="text-primary transition-transform group-open:rotate-45"
                    style={{
                      transition: "transform var(--dur-fast) var(--ease-out)",
                    }}
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA — the live counter is the social proof ───── */}
      <section className="safe-bottom border-t border-border">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-24">
          <Reveal>
            <JoinCta ctaHref={cta.href} ctaLabel={cta.label} />
            <p className="mx-auto mt-4 max-w-lg text-sm text-muted-foreground">
              Opens {LAUNCH_LABEL} — <CountdownMono />. First through the door
              get free Student Pro during the beta.
            </p>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
