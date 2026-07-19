import Link from "next/link"
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  Check,
  FileText,
  MessageCircle,
  Quote,
  Send,
  Sparkles,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { StatusLamp } from "@/components/control/status-lamp"
import { BunkInstrument } from "@/components/landing/bunk-instrument"
import { JoinCta } from "@/components/landing/join-cta"
import { Reveal } from "@/components/landing/reveal"
import { LaunchCountdown } from "@/components/shared/launch-countdown"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"

// The full marketing page, shared by "/" (auth-aware) and "/landing"
// (always renders, even signed in — a stable preview URL).
export function MarketingPage() {
  // Pre-launch: primary CTAs point to the waitlist until sign-up goes live.
  // Flip NEXT_PUBLIC_WAITLIST_MODE=false at launch to restore sign-up CTAs.
  const waitlistMode = process.env.NEXT_PUBLIC_WAITLIST_MODE !== "false"
  const ctaHref = waitlistMode ? "/waitlist" : "/sign-up"
  const ctaLabel = waitlistMode ? "Join the waitlist" : "Get started"


  const steps = [
    {
      step: "1",
      title: "Add your subjects",
      body: "Set up each course once — notes, files, and deadlines organize themselves underneath it.",
    },
    {
      step: "2",
      title: "Log a class in seconds",
      body: "Mark attendance as you go. Vespor tracks the running percentage against your college's minimum.",
    },
    {
      step: "3",
      title: "Let it do the math",
      body: "See exactly how many classes you can skip, and let AI turn your notes into flashcards before the exam.",
    },
  ]

  const features = [
    {
      icon: BookOpen,
      title: "Subject library",
      body: "Every course as its own hub — notes, files, and links, organized by subject instead of six different apps.",
    },
    {
      icon: CalendarCheck,
      title: "Bunk calculator",
      body: "Mark attendance and see instantly how many classes you can safely skip and stay above 75%.",
    },
    {
      icon: CalendarDays,
      title: "Timetable",
      body: "Your weekly schedule, synced with attendance — see the next class and exactly what's riding on it.",
    },
    {
      icon: Sparkles,
      title: "AI study tools",
      body: "Flashcards and quizzes generated from your own notes in seconds — not a blank prompt box.",
    },
    {
      icon: Send,
      title: "Telegram bot",
      body: "Save a note, ask the AI, or check a bunk count — right from the app you already live in.",
    },
    {
      icon: Users,
      title: "College community",
      body: "Verified notes and past-year papers from seniors and classmates at your own college.",
    },
    {
      icon: FileText,
      title: "Rich notes",
      body: "A clean, auto-saving editor with tags and search, kept right next to the files for that subject.",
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

  return (
    <main className="kinso-landing relative flex min-h-screen flex-col bg-surface text-foreground">
      <SiteHeader />

      {/* Hero — the one ember moment */}
      <section className="relative">
        <div
          aria-hidden
          className="kinso-wash pointer-events-none absolute inset-x-0 top-0 h-[680px]"
        />
        <div className="safe-top relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                Built for India&rsquo;s college students
              </p>
              <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-5xl">
                Know exactly when you can skip class.
              </h1>
              <p className="mt-6 max-w-md text-base text-muted-foreground sm:text-lg">
                Notes, files, deadlines, and attendance — out of six apps and
                a dozen WhatsApp groups, into one calm place that shows you
                exactly where you stand.
              </p>
              {/* Mobile: both actions share one row (equal width, labels wrap
                  inside instead of truncating). ≥sm: normal auto-width row. */}
              <div className="mt-8 flex flex-row items-stretch gap-3">
                <Button
                  asChild
                  size="lg"
                  className="h-auto min-h-10 flex-1 whitespace-normal px-4 py-2 text-center sm:flex-none sm:px-8"
                >
                  <Link href={ctaHref}>
                    {waitlistMode ? "Join the waitlist" : "Get started free"}
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-auto min-h-10 flex-1 whitespace-normal px-4 py-2 text-center sm:flex-none sm:px-8"
                >
                  <Link href="/sign-in">I already have an account</Link>
                </Button>
              </div>
              <JoinCta showButton={false} className="mt-10" />
              <div className="mt-6">
                <LaunchCountdown compact className="justify-center" />
                <p className="mt-2 text-center text-xs text-muted-foreground">
                  until launch — August 1, 2026
                </p>
              </div>
            </div>

            <div>
              <BunkInstrument />
              <p className="mt-3 text-center text-xs font-medium text-muted-foreground">
                Try it — this is the real calculator, live.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Works with the tools students already use */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Works where you already are
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-medium text-muted-foreground">
              <span className="flex items-center gap-2">
                <Send className="h-4 w-4" aria-hidden /> Telegram
              </span>
              <span className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
              </span>
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" aria-hidden /> AI flashcards
              </span>
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4" aria-hidden /> 65+ colleges
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-primary">How it works</p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Three steps from scattered to organized.
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={0.06 * i}>
                <div className="panel h-full rounded-xl p-6">
                  <span className="font-display text-2xl font-semibold text-primary">
                    {s.step}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold text-foreground">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {s.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-primary">Features</p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Everything you need for the term.
            </h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Nothing you have to configure — it&apos;s ready the moment you add
              your first subject.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} delay={0.05 * (i % 3)}>
                <div className="panel flex h-full flex-col gap-3 rounded-xl p-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    {title}
                  </h3>
                  <p className="text-sm text-muted-foreground">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-border">
        <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-primary">Pricing</p>
              <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Simple, student-priced.
              </h2>
              <p className="mt-3 text-muted-foreground">
                Start free. Upgrade when you want the AI and the bot.
              </p>
            </div>
          </Reveal>

          <div className="mx-auto mt-10 grid max-w-3xl gap-5 sm:grid-cols-2">
            <Reveal>
              <div className="panel flex h-full flex-col rounded-xl p-6">
                <p className="font-display text-2xl font-semibold text-foreground">
                  Free
                </p>
                <p className="readout mt-1 font-display text-4xl font-semibold text-foreground">
                  ₹0
                  <span className="text-base font-medium text-muted-foreground">
                    {" "}
                    / forever
                  </span>
                </p>
                <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
                  {freePerks.map((p) => (
                    <li key={p} className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-tertiary" /> {p}
                    </li>
                  ))}
                </ul>
                <Button asChild variant="secondary" className="mt-6">
                  <Link href={ctaHref}>{ctaLabel}</Link>
                </Button>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="relative h-full rounded-xl ring-1 ring-primary/30">
                <div className="panel flex h-full flex-col rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <p className="font-display text-2xl font-semibold text-foreground">
                      Student Pro
                    </p>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                      Popular
                    </span>
                  </div>
                  <p className="readout mt-1 font-display text-4xl font-semibold text-foreground">
                    ₹99
                    <span className="text-base font-medium text-muted-foreground">
                      {" "}
                      / month
                    </span>
                  </p>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">
                    or ₹799 / year — save 33%
                  </p>
                  <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
                    {proPerks.map((p) => (
                      <li key={p} className="flex items-center gap-2">
                        <Check className="h-4 w-4 shrink-0 text-primary" /> {p}
                      </li>
                    ))}
                  </ul>
                  <Button asChild className="mt-6">
                    <Link href={ctaHref}>
                      {waitlistMode
                        ? "Join the waitlist"
                        : "Start free, upgrade later"}
                    </Link>
                  </Button>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-primary">From students</p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Notes from students who tried it.
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {notes.map((t, i) => (
              <Reveal key={t.name} delay={0.05 * i}>
                <div className="panel flex h-full flex-col gap-3 rounded-xl p-6">
                  <Quote className="h-5 w-5 text-primary/70" aria-hidden />
                  <p className="flex-1 text-sm leading-relaxed text-foreground">
                    {t.quote}
                  </p>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t.name} — {t.meta}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-border">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <Reveal>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              FAQ
            </p>
            <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Questions, answered.
            </h2>
          </Reveal>
          <div className="mt-10 flex flex-col gap-4">
            {[
              {
                q: "Is Vespor free?",
                a: "Yes — the Free plan covers subjects, notes, files, tasks, and the bunk calculator, forever. Student Pro (₹99/mo) adds unlimited AI tools, the Telegram bot, and community uploads.",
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
            ].map((item, i) => (
              <Reveal key={item.q} delay={0.05 * i}>
                <div className="panel rounded-xl p-6">
                  <h3 className="font-display text-base font-semibold text-foreground">
                    {item.q}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.a}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Launch window — countdown */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
          <Reveal>
            <StatusLamp tone="live" label="Opens August 1, 2026" className="justify-center" />
            <h2 className="mt-4 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Launching August 1, 2026.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
              Join the waitlist now and you&rsquo;re first through the door —
              free Student Pro during the beta.
            </p>
            <LaunchCountdown className="mt-10" />
          </Reveal>
        </div>
      </section>

      {/* Final CTA — the kinso wash returns */}
      <section className="safe-bottom relative border-t border-border">
        <div
          aria-hidden
          className="kinso-wash pointer-events-none absolute inset-0"
        />
        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <Reveal>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Your academic life, minus the chaos.
            </h2>
            <Button asChild size="lg" className="mt-8">
              <Link href={ctaHref}>
                {waitlistMode ? "Join now" : "Get started free"}{" "}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <p className="mt-6 text-sm text-muted-foreground">
              Questions? Write to{" "}
              <a
                href="mailto:hello@vespor.app"
                className="font-medium text-primary hover:underline"
              >
                hello@vespor.app
              </a>{" "}
              or{" "}
              <Link
                href="/contact"
                className="font-medium text-primary hover:underline"
              >
                get in touch
              </Link>
              .
            </p>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
