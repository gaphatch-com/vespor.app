import Link from "next/link"
import type { Metadata } from "next"
import {
  ArrowRight,
  CalendarCheck,
  Quote,
  Send,
  Sparkles,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/components/landing/reveal"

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
    icon: CalendarCheck,
    title: "Bunk Calculator",
    body: "A real-time “how many classes can I safely skip?” counter that answers a question every student asks weekly — and drives word-of-mouth.",
  },
  {
    icon: Sparkles,
    title: "AI over your own material",
    body: "Flashcard decks and quizzes generated from your actual coursework in seconds, not a blank prompt box. The value compounds the more you use it.",
  },
  {
    icon: Send,
    title: "Telegram Bot",
    body: "Save a note, ask the AI, or check a bunk count entirely from Telegram — nothing to install. A genuine distribution edge in India.",
  },
  {
    icon: Users,
    title: "College-specific community",
    body: "A shared, verified library of notes and PYQs filtered to your university and branch. Every upload makes it more valuable for the next student.",
  },
]

export default function AboutPage() {
  return (
    <main className="relative flex min-h-screen flex-col text-foreground">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="grid-field scanlines pointer-events-none absolute inset-0 opacity-70"
        />
        <div className="safe-top relative mx-auto w-full max-w-3xl px-4 pb-8 pt-16 sm:px-6">
          <p className="label-mono text-secondary">SYSTEM LOG // ABOUT VESPOR</p>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            The academic{" "}
            <span className="text-glow text-primary">second brain</span> for
            college students.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted-foreground">
            One place where a student&rsquo;s entire academic life lives —
            every subject, note, file, deadline, and attendance record —
            organized, searchable, and made useful by AI. Built India-first,
            priced for students at ₹99/month.
          </p>
        </div>
      </section>

      {/* What Vespor is */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="max-w-2xl text-muted-foreground">
              Students don&rsquo;t lack tools — they drown in them. Notes live
              in one app, files in another, deadlines in a third, study aids
              in a fourth, and most of a student&rsquo;s real academic life
              happens in chaotic, scrolling-away WhatsApp groups. Vespor
              collapses that sprawl into a single, organized, intelligent home
              — then adds three things no single competitor bundles together:
              a <strong className="text-foreground">bunk calculator</strong>,{" "}
              <strong className="text-foreground">
                AI study tools trained on your own material
              </strong>
              , and a{" "}
              <strong className="text-foreground">
                Telegram-native interface
              </strong>
              .
            </p>
          </Reveal>
        </div>
      </section>

      {/* System check — the problem */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <Reveal>
            <p className="label-mono text-secondary">
              SYSTEM CHECK // ACADEMIC CHAOS
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              A typical student juggles 5–8 disconnected apps.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {problems.map((p, i) => (
              <Reveal key={p.title} delay={0.04 * (i % 3)}>
                <Panel className="h-full" bodyClassName="flex h-full flex-col gap-1.5">
                  <StatusLamp
                    tone="danger"
                    label={p.title.toUpperCase()}
                    pulse={false}
                  />
                  <p className="mt-2 text-sm text-muted-foreground">
                    {p.body}
                  </p>
                </Panel>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Differentiators */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <Reveal>
            <p className="label-mono text-secondary">
              THE MOAT // FOUR THINGS, TOGETHER
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              No competitor has built all four.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {differentiators.map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} delay={0.05 * i}>
                <Panel scan className="h-full" bodyClassName="flex h-full flex-col gap-3">
                  <Icon className="h-5 w-5 text-primary" aria-hidden />
                  <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
                    {title}
                  </h3>
                  <p className="text-sm text-muted-foreground">{body}</p>
                </Panel>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Who it's for */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="label-mono text-secondary">WHO IT&rsquo;S FOR</p>
            <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Students first — then the ecosystem around them.
            </h2>
            <p className="mt-4 text-muted-foreground">
              The daily user is a college student (17–25, all streams). The
              strategy is bottom-up: win students first, then expand into the
              teachers and institutions around them — toward a single
              academic ecosystem connecting all three. We&rsquo;re launching
              in India, where the pain is sharpest: attendance rules, PYQ
              culture, price sensitivity, and chat-app ubiquity.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Company */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="label-mono text-secondary">COMPANY</p>
            <p className="mt-3 text-muted-foreground">
              Vespor is built by <strong className="text-foreground">Gaphatch</strong>, the
              digital venture studio of{" "}
              <strong className="text-foreground">Tuenx Technologies Pvt. Ltd.</strong>
            </p>
            <Panel scan className="mt-6" bodyClassName="flex items-start gap-3">
              <Quote className="mt-1 h-5 w-5 shrink-0 text-primary/70" aria-hidden />
              <p className="font-display text-lg font-bold leading-snug tracking-tight text-foreground">
                Vespor is the single, organized, intelligent home for a
                student&rsquo;s entire academic life — built to remove
                academic chaos, not add another app to it.
              </p>
            </Panel>
          </Reveal>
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
              Start free — upgrade when you want unlimited AI.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              Free forever, no credit card. Student Pro at ₹99/month.
            </p>
            <Button asChild size="lg" className="pressable mt-8 font-semibold">
              <Link href="/sign-up">
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
