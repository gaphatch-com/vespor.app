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

// Auth-aware landing page. Signed-in users go to the dashboard; everyone else
// sees the marketing page. auth() only runs once Clerk keys are configured.
export default async function Home() {
  if (process.env.CLERK_SECRET_KEY) {
    const { userId } = await auth()
    if (userId) redirect("/dashboard")
  }

  // Pre-launch: primary CTAs point to the waitlist until sign-up goes live.
  // Flip NEXT_PUBLIC_WAITLIST_MODE=false at launch to restore sign-up CTAs.
  const waitlistMode = process.env.NEXT_PUBLIC_WAITLIST_MODE !== "false"
  const ctaHref = waitlistMode ? "/waitlist" : "/sign-up"
  const ctaLabel = waitlistMode ? "Join the waitlist" : "Get started"

  const features = [
    {
      icon: BookOpen,
      title: "Everything in one place",
      body: "Subjects, notes, files, and deadlines — organized by subject instead of scattered across ten apps.",
    },
    {
      icon: CalendarCheck,
      title: "Bunk calculator",
      body: "Mark attendance and instantly know: “how many classes can I skip and stay above 75%?”",
    },
    {
      icon: Sparkles,
      title: "AI study tools",
      body: "Turn your own notes into flashcards and quizzes in seconds. Study smarter, not longer.",
    },
    {
      icon: MessageCircle,
      title: "WhatsApp bot",
      body: "Save notes, ask the AI, and check attendance — right from the app you already live in.",
    },
    {
      icon: Users,
      title: "College community",
      body: "Verified notes and past papers from seniors and classmates at your own college.",
    },
    {
      icon: FileText,
      title: "Rich notes",
      body: "Clean, auto-saving notes with tags and search — right next to the files for each subject.",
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

  const testimonials = [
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
      <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-lg font-extrabold text-primary-foreground">
              V
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight">
              Vespor
            </span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground sm:flex">
            <Link href="/#features" className="hover:text-foreground">
              Features
            </Link>
            <Link href="/pricing" className="hover:text-foreground">
              Pricing
            </Link>
            <Link href="/contact" className="hover:text-foreground">
              Contact
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href={ctaHref}>{ctaLabel}</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-4 py-20 text-center sm:px-6 sm:py-28">
          <span className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground">
            📚 Your academic second brain · India-first
          </span>
          <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            Save everything.
            <br />
            Attend smarter.{" "}
            <span className="font-serif-accent italic text-gradient">
              Study with AI.
            </span>
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Vespor brings your notes, files, deadlines, and attendance into one
            place — then adds a bunk calculator, AI study tools, and a WhatsApp
            bot. Built for college students.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href={ctaHref}>
                {waitlistMode ? "Join the waitlist" : "Get started free"}{" "}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/sign-in">I already have an account</Link>
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {waitlistMode
              ? "Launching soon · Early access for waitlist members"
              : "Free forever plan · No credit card needed"}
          </p>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="border-t border-border bg-background/40"
      >
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              One app for your whole academic life
            </h2>
            <p className="mt-3 text-muted-foreground">
              Stop stitching together six apps and a dozen WhatsApp groups.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="rounded-2xl border border-border bg-surface p-6"
              >
                <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-display text-lg font-bold">{title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Simple, student-friendly pricing
            </h2>
            <p className="mt-3 text-muted-foreground">
              Start free. Upgrade when you want the AI and the bot.
            </p>
          </div>
          <div className="mx-auto grid max-w-3xl gap-6 sm:grid-cols-2">
            {/* Free */}
            <div className="flex flex-col rounded-2xl border border-border bg-surface p-6">
              <h3 className="font-display text-lg font-bold">Free</h3>
              <p className="mt-1 text-3xl font-extrabold">
                ₹0
                <span className="text-base font-medium text-muted-foreground">
                  {" "}
                  / forever
                </span>
              </p>
              <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
                {freePerks.map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-tertiary" /> {p}
                  </li>
                ))}
              </ul>
              <Button asChild variant="secondary" className="mt-6">
                <Link href={ctaHref}>{ctaLabel}</Link>
              </Button>
            </div>
            {/* Pro */}
            <div className="relative flex flex-col rounded-2xl border-2 border-primary bg-surface p-6 shadow-lg">
              <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                Most popular
              </span>
              <h3 className="font-display text-lg font-bold">Student Pro</h3>
              <p className="mt-1 text-3xl font-extrabold">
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
                    <Check className="h-4 w-4 text-primary" /> {p}
                  </li>
                ))}
              </ul>
              <Button asChild className="mt-6">
                <Link href={ctaHref}>
                  {waitlistMode ? "Join the waitlist" : "Start free, upgrade later"}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-border bg-background/40">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="mb-12 text-center font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Students love Vespor
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {testimonials.map((t) => (
              <figure
                key={t.name}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6"
              >
                <blockquote className="text-sm text-foreground">
                  “{t.quote}”
                </blockquote>
                <figcaption className="text-sm">
                  <span className="font-semibold">{t.name}</span>
                  <span className="text-muted-foreground"> · {t.meta}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Your entire academic life, organized.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
            Join students getting organized, attending smarter, and studying
            with AI.
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link href={ctaHref}>
              {waitlistMode ? "Join the waitlist" : "Get started free"}{" "}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-sm font-extrabold text-primary-foreground">
              V
            </span>
            <span className="font-display font-bold text-foreground">
              Vespor
            </span>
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
