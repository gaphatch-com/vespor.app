import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@clerk/nextjs/server"
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  Check,
  FileText,
  Quote,
  Send,
  Sparkles,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { TiltCard } from "@/components/control/tilt-card"
import { BunkInstrument } from "@/components/landing/bunk-instrument"
import { Reveal } from "@/components/landing/reveal"
import { LaunchCountdown } from "@/components/shared/launch-countdown"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"

// Auth-aware landing page. Signed-in users go to the launching-soon countdown;
// everyone else sees the marketing page. auth() only runs once Clerk keys are
// configured.
export default async function Home() {
  if (process.env.CLERK_SECRET_KEY) {
    const { userId } = await auth()
    if (userId) redirect("/launching-soon")
  }

  // Pre-launch: primary CTAs point to the waitlist until sign-up goes live.
  // Flip NEXT_PUBLIC_WAITLIST_MODE=false at launch to restore sign-up CTAs.
  const waitlistMode = process.env.NEXT_PUBLIC_WAITLIST_MODE !== "false"
  const ctaHref = waitlistMode ? "/waitlist" : "/sign-up"
  const ctaLabel = waitlistMode ? "Join the waitlist" : "Get started"

  const chaos = [
    "Notion",
    "Google Drive",
    "6 WhatsApp groups",
    "Quizlet",
    "a Chegg tab",
    "the screenshot graveyard",
    "a PDF called “Untitled(3).pdf”",
  ]

  const subjects = [
    {
      route: "/subjects",
      title: "Subject Library",
      icon: BookOpen,
      starred: false,
      body: "Every course as its own hub — notes, files, and links, organized by subject instead of six different apps.",
    },
    {
      route: "/attendance",
      title: "Bunk Calculator",
      icon: CalendarCheck,
      starred: true,
      body: "Mark attendance, see instantly how many classes you can safely skip and stay above 75%.",
    },
    {
      route: "/timetable",
      title: "Timetable",
      icon: CalendarDays,
      starred: false,
      body: "Your weekly schedule, synced with attendance — see the next class and exactly what's riding on it.",
    },
    {
      route: "/ai",
      title: "AI Study Tools",
      icon: Sparkles,
      starred: false,
      body: "Flashcards and quizzes generated from your own notes in seconds — not a blank prompt box.",
    },
    {
      route: "Telegram ↔ app",
      title: "Telegram Bot",
      icon: Send,
      starred: false,
      body: "Save a note, ask the AI, or check a bunk count — right from the app you already live in.",
    },
    {
      route: "/community",
      title: "College Community",
      icon: Users,
      starred: false,
      body: "Verified notes and past-year papers from seniors and classmates at your own college.",
    },
    {
      route: "/notes",
      title: "Rich Notes",
      icon: FileText,
      starred: false,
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
    <main className="relative flex min-h-screen flex-col text-foreground">
      <SiteHeader />

      {/* Hero — mission-control thesis: a live, draggable bunk-verdict instrument */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="grid-field scanlines pointer-events-none absolute inset-0 opacity-70"
        />
        <div className="safe-top relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
            <div>
              <div
                className="cr-boot inline-flex items-center gap-2 rounded-sm border border-border bg-card/60 px-3 py-1.5"
                style={{ animationDelay: "0s" }}
              >
                <StatusLamp tone="live" label="ACADEMIC OS // INDIA-FIRST" />
              </div>
              <h1
                className="cr-boot mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
                style={{ animationDelay: "0.08s" }}
              >
                Every subject,
                <br />
                every class,
                <br />
                <span className="text-glow text-primary">one live panel.</span>
              </h1>
              <p
                className="cr-boot mt-6 max-w-md text-base text-muted-foreground sm:text-lg"
                style={{ animationDelay: "0.16s" }}
              >
                Notes, files, deadlines, and attendance — out of six apps and a
                dozen WhatsApp groups, onto one instrument panel that shows you
                exactly where you stand.
              </p>
              <div
                className="cr-boot mt-8 flex flex-col gap-3 sm:flex-row"
                style={{ animationDelay: "0.24s" }}
              >
                <Button asChild size="lg" className="pressable font-semibold">
                  <Link href={ctaHref}>
                    {waitlistMode ? "Join the waitlist" : "Get started free"}{" "}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="pressable"
                >
                  <Link href="/sign-in">I already have an account</Link>
                </Button>
              </div>
              <p
                className="cr-boot label-mono mt-4"
                style={{ animationDelay: "0.3s" }}
              >
                {waitlistMode
                  ? "Launching soon · Early access for waitlist members"
                  : "Free forever plan · No credit card needed"}
              </p>
            </div>

            <div className="cr-boot" style={{ animationDelay: "0.2s" }}>
              <BunkInstrument />
            </div>
          </div>
        </div>
      </section>

      {/* System check — the chaos, diagnosed */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <Reveal>
            <p className="label-mono text-secondary">
              SYSTEM CHECK // BEFORE VESPOR
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Right now, your academic life is running on seven different
              systems.
            </h2>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="panel tick-corners mt-10 grid overflow-hidden rounded-md sm:grid-cols-2">
              <div className="flex flex-col gap-4 border-b border-border p-6 sm:border-b-0 sm:border-r">
                <StatusLamp
                  tone="danger"
                  label="LEGACY STACK // OFFLINE"
                  pulse={false}
                />
                <div className="flex flex-wrap gap-2">
                  {chaos.map((item) => (
                    <span
                      key={item}
                      className="label-mono rounded border border-border px-2.5 py-1 text-muted-foreground/80"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col justify-center gap-3 p-6">
                <StatusLamp tone="safe" label="VESPOR // ONE PANEL" />
                <p className="text-sm text-muted-foreground">
                  Subjects, notes, files, tasks, attendance, and AI — all
                  reading from the same live panel.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Features — the instrument cluster */}
      <section id="features" className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <Reveal>
            <p className="label-mono text-secondary">
              INSTRUMENT CLUSTER // WHAT&rsquo;S ON THE PANEL
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              One console, seven instruments.
            </h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Everything you actually need for the term — nothing you have to
              configure.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map(({ icon: Icon, title, body, route, starred }, i) => (
              <Reveal key={title} delay={0.05 * (i % 3)}>
                <TiltCard max={4} className="h-full">
                  <Panel
                    title={route}
                    scan={starred}
                    headerRight={
                      starred ? (
                        <StatusLamp tone="live" label="SIGNATURE" />
                      ) : undefined
                    }
                    className="h-full"
                    bodyClassName="flex h-full flex-col gap-3"
                  >
                    <Icon className="h-5 w-5 text-primary" aria-hidden />
                    <h3 className="font-display text-lg font-bold text-foreground">
                      {title}
                    </h3>
                    <p className="text-sm text-muted-foreground">{body}</p>
                  </Panel>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing — access tiers */}
      <section id="pricing" className="border-t border-border">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="label-mono text-secondary">ACCESS TIERS</p>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Simple, student-priced.
              </h2>
              <p className="mt-3 text-muted-foreground">
                Start free. Upgrade when you want the AI and the bot.
              </p>
            </div>
          </Reveal>

          <div className="mx-auto mt-10 grid max-w-3xl gap-5 sm:grid-cols-2">
            <Reveal>
              <Panel
                title="TIER // FREE"
                headerRight={
                  <StatusLamp tone="idle" label="STANDBY" pulse={false} />
                }
                className="h-full"
                bodyClassName="flex h-full flex-col"
              >
                <p className="readout font-display text-4xl font-bold text-foreground">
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
                <Button asChild variant="secondary" className="pressable mt-6">
                  <Link href={ctaHref}>{ctaLabel}</Link>
                </Button>
              </Panel>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="rounded-md ring-1 ring-primary/50">
                <Panel
                  title="TIER // PRO"
                  scan
                  headerRight={<StatusLamp tone="live" label="MOST SELECTED" />}
                  className="h-full"
                  bodyClassName="flex h-full flex-col"
                >
                  <p className="readout font-display text-4xl font-bold text-foreground">
                    ₹99
                    <span className="text-base font-medium text-muted-foreground">
                      {" "}
                      / month
                    </span>
                  </p>
                  <p className="label-mono mt-1">OR ₹799 / YEAR — SAVE 33%</p>
                  <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
                    {proPerks.map((p) => (
                      <li key={p} className="flex items-center gap-2">
                        <Check className="h-4 w-4 shrink-0 text-primary" /> {p}
                      </li>
                    ))}
                  </ul>
                  <Button asChild className="pressable mt-6">
                    <Link href={ctaHref}>
                      {waitlistMode
                        ? "Join the waitlist"
                        : "Start free, upgrade later"}
                    </Link>
                  </Button>
                </Panel>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Field reports — notes from students */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <Reveal>
            <p className="label-mono text-secondary">
              FIELD REPORTS // FROM STUDENTS
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Notes from students who tried it.
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {notes.map((t, i) => (
              <Reveal key={t.name} delay={0.05 * i}>
                <Panel
                  className="h-full"
                  bodyClassName="flex h-full flex-col gap-3"
                >
                  <Quote className="h-5 w-5 text-primary/70" aria-hidden />
                  <p className="flex-1 text-sm leading-relaxed text-foreground">
                    {t.quote}
                  </p>
                  <p className="label-mono">
                    {t.name} — {t.meta}
                  </p>
                </Panel>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Launch window — countdown */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-20">
          <Reveal>
            <StatusLamp tone="warn" label="LAUNCH WINDOW // T-MINUS" />
            <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Launching{" "}
              <span className="text-glow text-primary">August 1, 2026</span>
            </h2>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
              Join the waitlist now and you&rsquo;re first through the gate —
              free Student Pro during the beta.
            </p>
            <LaunchCountdown className="mt-10" />
          </Reveal>
        </div>
      </section>

      {/* Final CTA */}
      <section className="safe-bottom relative overflow-hidden border-t border-border">
        <div
          aria-hidden
          className="grid-field scanlines pointer-events-none absolute inset-0 opacity-70"
        />
        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <Reveal>
            <StatusLamp tone="live" label="SYSTEMS READY" />
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Your academic life,{" "}
              <span className="text-glow text-primary">minus the chaos.</span>
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              Join students getting organized, attending smarter, and studying
              with AI.
            </p>
            <Button asChild size="lg" className="pressable mt-8 font-semibold">
              <Link href={ctaHref}>
                {waitlistMode ? "Join the waitlist" : "Get started free"}{" "}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
