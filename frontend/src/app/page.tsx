import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@clerk/nextjs/server"
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Check,
  FileText,
  MessageCircle,
  Sparkles,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { HeroBunkWidget } from "@/components/landing/hero-bunk-widget"
import { LaunchCountdown } from "@/components/shared/launch-countdown"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { Logo, LogoMark } from "@/components/brand/logo"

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
      code: "SUB 101",
      title: "Subject Library",
      icon: BookOpen,
      body: "Every course as its own hub — notes, files, and links, organized by subject instead of six different apps.",
    },
    {
      code: "ATN 204",
      title: "Bunk Calculator",
      icon: CalendarCheck,
      body: "Mark attendance, see instantly how many classes you can safely skip and stay above 75%.",
      starred: true,
    },
    {
      code: "AI 310",
      title: "AI Study Tools",
      icon: Sparkles,
      body: "Flashcards and quizzes generated from your own notes in seconds — not a blank prompt box.",
    },
    {
      code: "WA 204",
      title: "WhatsApp Bot",
      icon: MessageCircle,
      body: "Save a note, ask the AI, or check a bunk count — right from the app you already live in.",
    },
    {
      code: "COM 220",
      title: "College Community",
      icon: Users,
      body: "Verified notes and past-year papers from seniors and classmates at your own college.",
    },
    {
      code: "NOT 150",
      title: "Rich Notes",
      icon: FileText,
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
    "WhatsApp bot",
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
    <main className="flex min-h-screen flex-col text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur">
        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={36} tilt />
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground sm:flex">
            <Link href="/features" className="hover:text-foreground">
              Features
            </Link>
            <Link href="/pricing" className="hover:text-foreground">
              Pricing
            </Link>
            <Link href="/news" className="hover:text-foreground">
              News
            </Link>
            <Link href="/contact" className="hover:text-foreground">
              Contact
            </Link>
          </nav>
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href={ctaHref}>{ctaLabel}</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero — register cover, torn edge into paper */}
      <section className="hero-register relative overflow-hidden bg-primary text-primary-foreground">
        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-16 sm:px-6 sm:pt-20">
          <div className="margin-rule hidden sm:block" />
          <div className="grid items-center gap-14 sm:pl-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
            <div>
              <span className="inline-flex items-center gap-2 rounded-sm border border-primary-foreground/25 px-3 py-1 font-display text-[11px] font-bold uppercase tracking-[0.18em] text-primary-foreground/80">
                Academic second brain · India-first
              </span>
              <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl">
                Save everything.
                <br />
                Attend smarter.
                <br />
                <span className="font-serif-accent italic text-primary-foreground/90">
                  Study with AI.
                </span>
              </h1>
              <p className="mt-6 max-w-md text-lg text-primary-foreground/75">
                Notes, files, deadlines, and attendance — out of six apps and a
                dozen WhatsApp groups, into one calm subject library.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button
                  asChild
                  size="lg"
                  variant="secondary"
                  className="font-semibold"
                >
                  <Link href={ctaHref}>
                    {waitlistMode ? "Join the waitlist" : "Get started free"}{" "}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                >
                  <Link href="/sign-in">I already have an account</Link>
                </Button>
              </div>
              <p className="mt-4 text-xs text-primary-foreground/60">
                {waitlistMode
                  ? "Launching soon · Early access for waitlist members"
                  : "Free forever plan · No credit card needed"}
              </p>
            </div>

            <HeroBunkWidget />
          </div>
        </div>
        <div className="torn-edge-surface" aria-hidden />
      </section>

      {/* The chaos, today */}
      <section className="bg-surface">
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="margin-rule hidden sm:block" />
          <div className="sm:pl-16">
            <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-secondary">
              Right now, your academic life lives in—
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {chaos.map((item, i) => (
                <span
                  key={item}
                  className="rounded-sm border border-border bg-background px-3.5 py-2 text-sm text-muted-foreground shadow-sm"
                  style={{
                    transform: `rotate(${(i % 2 === 0 ? -1 : 1) * (1.5 + (i % 3))}deg)`,
                  }}
                >
                  {item}
                </span>
              ))}
            </div>
            <div className="mt-10 flex items-center gap-4">
              <span className="font-serif-accent text-3xl italic text-muted-foreground">
                becomes
              </span>
              <span className="flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-display text-sm font-bold text-primary-foreground">
                <LogoMark size={20} className="rounded-[3px]" aria-hidden />
                One subject library.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features — timetable of subjects */}
      <section id="features" className="ruled-lines border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="mb-12 max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              One app, organized like your timetable.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Six periods. Everything you actually need for the term.
            </p>
          </div>
          <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map(({ icon: Icon, title, body, code, starred }) => (
              <div
                key={title}
                className="flex flex-col gap-3 bg-surface p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold tracking-wider text-secondary">
                    {code}
                  </span>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <h3 className="font-display text-lg font-bold">
                  {title}
                  {starred && (
                    <span className="ml-1.5 text-primary">★</span>
                  )}
                </h3>
                <p className="text-sm text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing — student ID cards */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Simple, student-priced.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Start free. Upgrade when you want the AI and the bot.
            </p>
          </div>
          <div className="mx-auto grid max-w-3xl gap-6 sm:grid-cols-2">
            {/* Free ID card */}
            <div className="flex flex-col rounded-lg border border-border bg-background p-6">
              <div className="flex items-center justify-between">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Student ID · Free
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border font-display text-xs font-bold text-muted-foreground">
                  F
                </span>
              </div>
              <p className="mt-6 font-display text-3xl font-extrabold">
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
              <div className="perforation my-6" />
              <Button asChild variant="secondary">
                <Link href={ctaHref}>{ctaLabel}</Link>
              </Button>
            </div>

            {/* Pro ID card */}
            <div className="relative flex flex-col rounded-lg border-2 border-primary bg-background p-6 shadow-lg">
              <span className="absolute -top-3 left-6 rounded-sm bg-primary px-3 py-0.5 font-display text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
                Valid — most popular
              </span>
              <div className="flex items-center justify-between">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Student ID · Pro
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary font-display text-xs font-bold text-primary-foreground">
                  P
                </span>
              </div>
              <p className="mt-6 font-display text-3xl font-extrabold">
                ₹99
                <span className="text-base font-medium text-muted-foreground">
                  {" "}
                  / month
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                or ₹799/year — save 33%
              </p>
              <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
                {proPerks.map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-primary" /> {p}
                  </li>
                ))}
              </ul>
              <div className="perforation my-6" />
              <Button asChild>
                <Link href={ctaHref}>
                  {waitlistMode
                    ? "Join the waitlist"
                    : "Start free, upgrade later"}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Notes from students — margin annotations */}
      <section className="border-t border-border bg-surface">
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="margin-rule hidden sm:block" />
          <div className="sm:pl-16">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Notes from students who tried it.
            </h2>
            <div className="mt-10 grid gap-8 sm:grid-cols-3">
              {notes.map((t, i) => (
                <figure
                  key={t.name}
                  className="flex flex-col gap-3"
                  style={{
                    transform: `rotate(${i === 1 ? 0 : i === 0 ? -0.8 : 0.8}deg)`,
                  }}
                >
                  <span
                    aria-hidden
                    className="h-3 w-8 self-start rounded-[2px] bg-secondary/70"
                  />
                  <blockquote className="font-serif-accent text-xl italic leading-snug text-foreground">
                    “{t.quote}”
                  </blockquote>
                  <figcaption className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {t.name}
                    </span>{" "}
                    · {t.meta}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Countdown — departure board to launch day */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-secondary">
            Doors open
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Launching <span className="text-primary">August 1, 2026</span>
          </h2>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">
            Join the waitlist now and you&rsquo;re first through the gate — free
            Student Pro during the beta.
          </p>
          <LaunchCountdown className="mt-10" />
        </div>
      </section>

      {/* Final CTA — indigo bookend */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="torn-edge-surface -translate-y-full" aria-hidden />
        <div className="mx-auto max-w-4xl px-4 pb-20 pt-4 text-center sm:px-6">
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Your academic life, minus the chaos.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-primary-foreground/75">
            Join students getting organized, attending smarter, and studying
            with AI.
          </p>
          <Button
            asChild
            size="lg"
            variant="secondary"
            className="mt-8 font-semibold"
          >
            <Link href={ctaHref}>
              {waitlistMode ? "Join the waitlist" : "Get started free"}{" "}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Logo size={28} textClassName="font-bold" />
          </div>
          <p>
            © {new Date().getFullYear()} Vespor. Your academic second brain.
          </p>
          <div className="flex gap-4">
            <Link href="/sign-in" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href={ctaHref} className="hover:text-foreground">
              {ctaLabel}
            </Link>
          </div>
        </div>
      </footer>
    </main>
  )
}
