import Link from "next/link"
import type { Metadata } from "next"
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FileText,
  MessageCircle,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/brand/logo"
import { HeroBunkWidget } from "@/components/landing/hero-bunk-widget"
import { FlashcardDemo } from "@/components/landing/flashcard-demo"

export const metadata: Metadata = {
  title: "Features · Vespor",
  description:
    "Attendance + bunk calculator, AI study tools, notes, files, a community library, and a WhatsApp bot — with live demos.",
}

const more = [
  {
    code: "SUB 101",
    icon: BookOpen,
    title: "Subject library",
    body: "Every course is its own hub — notes, files, and links organized by subject instead of scattered across six apps.",
  },
  {
    code: "NOT 150",
    icon: FileText,
    title: "Rich notes",
    body: "A clean, auto-saving editor with tags and search, kept right next to the files for that subject.",
  },
  {
    code: "WA 204",
    icon: MessageCircle,
    title: "WhatsApp bot",
    body: "Save a note, ask the AI, or check a bunk count from the app you already live in — no context switch.",
  },
  {
    code: "COM 220",
    icon: Users,
    title: "College community",
    body: "Verified notes and past-year papers from seniors and classmates at your own college.",
  },
]

export default function FeaturesPage() {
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
              <Link href="/waitlist">Join the waitlist</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-3xl px-4 pb-4 pt-16 text-center sm:px-6">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-secondary">
          The syllabus
        </span>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          Everything for the term,{" "}
          <span className="font-serif-accent italic">try it live.</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          The two things students open Vespor for most — drag and tap the demos
          below, no sign-up needed.
        </p>
      </section>

      {/* Feature 1 — attendance + bunk (live) */}
      <section className="border-t border-border">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div>
            <span className="font-mono text-xs font-bold tracking-wider text-secondary">
              ATN 204 · Live demo
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight">
              Attendance &amp; bunk calculator
            </h2>
            <p className="mt-3 text-muted-foreground">
              Mark attendance per subject and see instantly how many classes you
              can safely skip while staying above 75%. No more counting on your
              fingers the morning of.
            </p>
            <p className="mt-4 text-sm font-medium text-primary">
              Drag the sliders →
            </p>
          </div>
          <HeroBunkWidget />
        </div>
      </section>

      {/* Feature 2 — AI flashcards (live) */}
      <section className="border-t border-border bg-background">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div className="lg:order-2">
            <span className="font-mono text-xs font-bold tracking-wider text-secondary">
              AI 310 · Live demo
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight">
              AI study tools
            </h2>
            <p className="mt-3 text-muted-foreground">
              Flashcards, quizzes, and explainers generated from your own notes
              in seconds — not a blank prompt box. Turn a term of scribbles into
              a revision deck before the exam.
            </p>
            <p className="mt-4 text-sm font-medium text-primary">
              Tap the card to flip →
            </p>
          </div>
          <div className="lg:order-1">
            <FlashcardDemo />
          </div>
        </div>
      </section>

      {/* The rest — timetable grid */}
      <section className="ruled-lines border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="mb-10 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            And the rest of your timetable.
          </h2>
          <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
            {more.map(({ icon: Icon, code, title, body }) => (
              <div key={title} className="flex flex-col gap-3 bg-surface p-6">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold tracking-wider text-secondary">
                    {code}
                  </span>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <h3 className="font-display text-lg font-bold">{title}</h3>
                <p className="text-sm text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden border-t border-border bg-primary text-primary-foreground">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Ready when you are.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-primary-foreground/80">
            Join the waitlist for early access — free Student Pro during the beta.
          </p>
          <Button asChild size="lg" variant="secondary" className="mt-8 font-semibold">
            <Link href="/waitlist">
              Join the waitlist <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <span>© {new Date().getFullYear()} Vespor</span>
          <div className="flex gap-4">
            <Link href="/news" className="hover:text-foreground">
              News
            </Link>
            <Link href="/pricing" className="hover:text-foreground">
              Pricing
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
