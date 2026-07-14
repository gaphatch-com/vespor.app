import Link from "next/link"
import type { Metadata } from "next"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/brand/logo"

export const metadata: Metadata = {
  title: "About · Vespor",
  description:
    "Vespor is the academic second brain for college students — organization, attendance intelligence, AI study tools, a college community, and a Telegram bot, in one place.",
}

const problems = [
  {
    title: "Scattered materials",
    body: "Notes in Notion, PDFs in Drive, slides in the phone gallery, files lost in WhatsApp graveyards that scroll away forever.",
  },
  {
    title: "Attendance anxiety",
    body: "Colleges enforce a minimum (commonly 75%). Students count classes on paper to figure out “can I skip tomorrow?”",
  },
  {
    title: "No exam-prep intelligence",
    body: "Past-year papers are the best predictor of exams, yet students analyze them by hand, if at all.",
  },
  {
    title: "App overload",
    body: "A different subscription for notes, storage, flashcards, and quizzes — none aware of each other.",
  },
  {
    title: "Manual, repetitive study",
    body: "Making flashcards and quizzes from notes is slow busywork that eats the time meant for actual studying.",
  },
  {
    title: "Community isolation",
    body: "The notes and papers you need already exist with a senior or classmate — but there’s no organized place to find them.",
  },
]

const differentiators = [
  {
    icon: "🟣",
    title: "Bunk Calculator",
    body: "A real-time “how many classes can I safely skip?” counter that answers a question every student asks weekly — and drives word-of-mouth.",
  },
  {
    icon: "🤖",
    title: "AI over your own material",
    body: "Flashcard decks and quizzes generated from your actual coursework in seconds, not a blank prompt box. The value compounds the more you use it.",
  },
  {
    icon: "💬",
    title: "Telegram Bot",
    body: "Save a note, ask the AI, or check a bunk count entirely from Telegram — nothing to install. A genuine distribution edge in India.",
  },
  {
    icon: "🌐",
    title: "College-specific community",
    body: "A shared, verified library of notes and PYQs filtered to your university and branch. Every upload makes it more valuable for the next student.",
  },
]

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-secondary">
      {children}
    </span>
  )
}

export default function AboutPage() {
  return (
    <main className="flex min-h-screen flex-col bg-surface text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={36} />
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <ArrowLeft className="h-4 w-4" /> Home
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/sign-up">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto w-full max-w-3xl px-4 pb-8 pt-16 sm:px-6">
        <Kicker>About Vespor</Kicker>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          The academic second brain for college students.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          One place where a student&rsquo;s entire academic life lives — every
          subject, note, file, deadline, and attendance record — organized,
          searchable, and made useful by AI. Built India-first, priced for
          students at ₹99/month.
        </p>
        <div className="perforation mt-8" />
      </section>

      {/* What Vespor is */}
      <section className="mx-auto w-full max-w-3xl px-4 pb-14 sm:px-6">
        <p className="text-muted-foreground">
          Students don&rsquo;t lack tools — they drown in them. Notes live in one
          app, files in another, deadlines in a third, study aids in a fourth,
          and most of a student&rsquo;s real academic life happens in chaotic,
          scrolling-away WhatsApp groups. Vespor collapses that sprawl into a
          single, organized, intelligent home — then adds three things no single
          competitor bundles together: a <strong>bunk calculator</strong>,{" "}
          <strong>AI study tools trained on your own material</strong>, and a{" "}
          <strong>Telegram-native interface</strong>.
        </p>
      </section>

      {/* The problem */}
      <section className="mx-auto w-full max-w-5xl px-4 pb-14 sm:px-6">
        <Kicker>The problem · academic chaos</Kicker>
        <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          A typical student juggles 5–8 disconnected apps.
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {problems.map((p) => (
            <div
              key={p.title}
              className="relative overflow-hidden rounded-xl border border-border bg-background p-5"
            >
              <div
                aria-hidden
                className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-primary/70 to-secondary/70"
              />
              <p className="pl-2 font-medium text-foreground">{p.title}</p>
              <p className="mt-1.5 pl-2 text-sm text-muted-foreground">
                {p.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Differentiators */}
      <section className="mx-auto w-full max-w-5xl px-4 pb-14 sm:px-6">
        <Kicker>The moat · four things, together</Kicker>
        <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          No competitor has built all four.
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {differentiators.map((d) => (
            <div
              key={d.title}
              className="rounded-2xl border border-border bg-background p-6"
            >
              <span className="text-2xl">{d.icon}</span>
              <p className="mt-3 font-display text-lg font-bold tracking-tight">
                {d.title}
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">{d.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Who it's for */}
      <section className="mx-auto w-full max-w-3xl px-4 pb-14 sm:px-6">
        <Kicker>Who it&rsquo;s for</Kicker>
        <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          Students first — then the ecosystem around them.
        </h2>
        <p className="mt-4 text-muted-foreground">
          The daily user is a college student (17–25, all streams). The strategy
          is bottom-up: win students first, then expand into the teachers and
          institutions around them — toward a single academic ecosystem
          connecting all three. We&rsquo;re launching in India, where the pain is
          sharpest: attendance rules, PYQ culture, price sensitivity, and
          chat-app ubiquity.
        </p>
      </section>

      {/* Company */}
      <section className="mx-auto w-full max-w-3xl px-4 pb-14 sm:px-6">
        <div className="perforation mb-8" />
        <Kicker>Company</Kicker>
        <p className="mt-3 text-muted-foreground">
          Vespor is built by <strong>Gaphatch</strong>, the digital venture
          studio of <strong>Tuenx Technologies Pvt. Ltd.</strong>
        </p>
        <blockquote className="mt-6 border-l-2 border-primary pl-4 font-display text-lg font-semibold tracking-tight text-foreground">
          Vespor is the single, organized, intelligent home for a
          student&rsquo;s entire academic life — built to remove academic chaos,
          not add another app to it.
        </blockquote>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-3xl px-4 pb-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-primary/40 bg-background p-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-lg font-bold tracking-tight">
              Start free — upgrade when you want unlimited AI.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Free forever, no credit card. Student Pro at ₹99/month.
            </p>
          </div>
          <Button asChild className="shrink-0">
            <Link href="/sign-up">
              Get started <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {new Date().getFullYear()} Tuenx Technologies Pvt. Ltd.</span>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <Link href="/pricing" className="hover:text-foreground">
              Pricing
            </Link>
            <Link href="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-foreground">
              Terms
            </Link>
            <Link href="/refund" className="hover:text-foreground">
              Refunds
            </Link>
            <Link href="/contact" className="hover:text-foreground">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </main>
  )
}
