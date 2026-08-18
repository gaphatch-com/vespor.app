import Link from "next/link"
import type { Metadata } from "next"
import {
  ArrowRight,
  BookOpen,
  FileText,
  MessageCircle,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/features/marketing/components/reveal"
import { HeroBunkWidget } from "@/features/marketing/components/hero-bunk-widget"
import { FlashcardDemo } from "@/features/marketing/components/flashcard-demo"

import { getPrimaryCta } from "@/features/marketing/marketing"

export const metadata: Metadata = {
  title: "Features · Vespor",
  description:
    "Attendance + bunk calculator, AI study tools, notes, files, marks and CGPA, and a community library — with live demos.",
}

const more = [
  {
    icon: BookOpen,
    title: "Subject library",
    body: "Every course is its own hub — notes, files, and links organized by subject instead of scattered across six apps.",
  },
  {
    icon: FileText,
    title: "Rich notes",
    body: "A clean, auto-saving editor with tags and search, kept right next to the files for that subject.",
  },
  {
    icon: MessageCircle,
    title: "Telegram & WhatsApp bots",
    body: "Save a note, ask the AI, or check a bunk count from the chat app you already live in — no context switch.",
    // Both are built and guarded, and both wait on platform approval (a
    // BotFather token / Meta Business review) before they can answer anyone.
    // Shown as upcoming rather than removed: it is a real part of where Vespor
    // is going, and quietly promising it today is worse than saying when it
    // lands.
    soon: true,
  },
  {
    icon: Users,
    title: "College community",
    body: "Verified notes and past-year papers from seniors and classmates at your own college.",
  },
]

export default function FeaturesPage() {
  const cta = getPrimaryCta()
  return (
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
      <SiteHeader />

      {/* Hero */}
      <section>
        <div className="safe-top mx-auto max-w-3xl px-4 pb-10 pt-16 text-center sm:px-6">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
            Live demos
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Two of the tools, try them right now.
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            The two features students open Vespor for most — drag and tap the
            demos below, no sign-up needed.
          </p>
        </div>
      </section>

      {/* Demo 1 — attendance + bunk calculator (live) */}
      <section className="border-t border-border">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <Reveal>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              Attendance
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-foreground">
              Attendance &amp; bunk calculator
            </h2>
            <p className="mt-3 text-muted-foreground">
              Mark attendance per subject and see instantly how many classes you
              can safely skip while staying above 75%. No more counting on your
              fingers the morning of.
            </p>
            <p className="mt-4 text-xs font-medium text-primary">
              Drag the sliders
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <Panel title="Bunk calculator">
              <HeroBunkWidget />
            </Panel>
          </Reveal>
        </div>
      </section>

      {/* Demo 2 — AI flashcards (live) */}
      <section className="border-t border-border">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <Reveal className="lg:order-2">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              AI study tools
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-foreground">
              AI study tools
            </h2>
            <p className="mt-3 text-muted-foreground">
              Flashcards, quizzes, and explainers generated from your own notes
              in seconds — not a blank prompt box. Turn a term of scribbles into
              a revision deck before the exam.
            </p>
            <p className="mt-4 text-xs font-medium text-primary">
              Tap the card to flip
            </p>
          </Reveal>
          <Reveal delay={0.08} className="lg:order-1">
            <Panel title="AI flashcards">
              <FlashcardDemo />
            </Panel>
          </Reveal>
        </div>
      </section>

      {/* The rest */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <Reveal>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              And the rest
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              The rest of your timetable, covered too.
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {more.map(({ icon: Icon, title, body, soon }, i) => (
              <Reveal key={title} delay={0.05 * i}>
                <div className="panel flex h-full flex-col gap-3 rounded-xl p-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/8 text-primary">
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <h3 className="flex flex-wrap items-center gap-2 font-display text-lg font-semibold text-foreground">
                    {title}
                    {soon ? (
                      <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        Coming next
                      </span>
                    ) : null}
                  </h3>
                  <p className="text-sm text-muted-foreground">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="safe-bottom border-t border-border">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <Reveal>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Ready when you are.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              Join the waitlist for early access — free Student Pro during the
              beta.
            </p>
            <Button asChild size="lg" className="mt-8">
              <Link href={cta.href}>
                {cta.label} <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
