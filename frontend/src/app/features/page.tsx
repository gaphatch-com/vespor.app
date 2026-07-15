import Link from "next/link"
import type { Metadata } from "next"
import { ArrowRight, BookOpen, FileText, MessageCircle, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { TiltCard } from "@/components/control/tilt-card"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/components/landing/reveal"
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
    <main className="relative flex min-h-screen flex-col text-foreground">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="grid-field scanlines pointer-events-none absolute inset-0 opacity-70"
        />
        <div className="safe-top relative mx-auto max-w-3xl px-4 pb-10 pt-16 text-center sm:px-6">
          <p className="label-mono text-secondary">
            INSTRUMENT BAY // LIVE DEMOS
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Two instruments,{" "}
            <span className="text-glow text-primary">try them live.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            The two panels students open Vespor for most — drag and tap the
            demos below, no sign-up needed.
          </p>
        </div>
      </section>

      {/* Instrument 1 — attendance + bunk (live) */}
      <section className="border-t border-border">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <Reveal>
            <p className="label-mono text-secondary">ATN 204 // LIVE READOUT</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground">
              Attendance &amp; bunk calculator
            </h2>
            <p className="mt-3 text-muted-foreground">
              Mark attendance per subject and see instantly how many classes
              you can safely skip while staying above 75%. No more counting on
              your fingers the morning of.
            </p>
            <p className="label-mono mt-4 text-primary">DRAG THE SLIDERS →</p>
          </Reveal>
          <Reveal delay={0.08}>
            <TiltCard max={3}>
              <Panel
                title="ATN 204"
                scan
                headerRight={<StatusLamp tone="live" label="LIVE" />}
              >
                <HeroBunkWidget />
              </Panel>
            </TiltCard>
          </Reveal>
        </div>
      </section>

      {/* Instrument 2 — AI flashcards (live) */}
      <section className="border-t border-border">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <Reveal className="lg:order-2">
            <p className="label-mono text-secondary">AI 310 // LIVE READOUT</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground">
              AI study tools
            </h2>
            <p className="mt-3 text-muted-foreground">
              Flashcards, quizzes, and explainers generated from your own
              notes in seconds — not a blank prompt box. Turn a term of
              scribbles into a revision deck before the exam.
            </p>
            <p className="label-mono mt-4 text-primary">
              TAP THE CARD TO FLIP →
            </p>
          </Reveal>
          <Reveal delay={0.08} className="lg:order-1">
            <TiltCard max={3}>
              <Panel
                title="AI 310"
                scan
                headerRight={<StatusLamp tone="live" label="LIVE" />}
              >
                <FlashcardDemo />
              </Panel>
            </TiltCard>
          </Reveal>
        </div>
      </section>

      {/* The rest — instrument cluster */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <Reveal>
            <p className="label-mono text-secondary">
              INSTRUMENT CLUSTER // THE REST OF THE PANEL
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              And the rest of your timetable.
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {more.map(({ icon: Icon, code, title, body }, i) => (
              <Reveal key={title} delay={0.05 * i}>
                <TiltCard max={4}>
                  <Panel
                    title={code}
                    headerRight={<Icon className="h-4 w-4 text-primary" />}
                  >
                    <h3 className="font-display text-lg font-bold text-foreground">
                      {title}
                    </h3>
                    <p className="mt-2 text-sm text-muted-foreground">{body}</p>
                  </Panel>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="safe-bottom relative overflow-hidden border-t border-border">
        <div
          aria-hidden
          className="grid-field scanlines pointer-events-none absolute inset-0 opacity-70"
        />
        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <Reveal>
            <StatusLamp tone="live" label="SYSTEMS READY" />
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Ready when you are.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              Join the waitlist for early access — free Student Pro during the
              beta.
            </p>
            <Button asChild size="lg" className="pressable mt-8 font-semibold">
              <Link href="/waitlist">
                Join the waitlist <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
