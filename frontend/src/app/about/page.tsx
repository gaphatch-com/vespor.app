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
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/features/marketing/components/reveal"

import { getPrimaryCta } from "@/features/marketing/marketing"

export const metadata: Metadata = {
  title: "About · Vespor",
  description:
    "Vespor is the academic second brain for college students — organization, attendance intelligence, AI study tools, a college community, and Telegram + WhatsApp bots, in one place.",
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
    title: "Bunk calculator",
    body: "A real-time “how many classes can I safely skip?” counter that answers a question every student asks weekly — and drives word-of-mouth.",
  },
  {
    icon: Sparkles,
    title: "AI over your own material",
    body: "Flashcard decks and quizzes generated from your actual coursework in seconds, not a blank prompt box. The value compounds the more you use it.",
  },
  {
    icon: Send,
    title: "Chat-native bots",
    // Both bots are built and guarded; neither answers until its platform
    // approval lands (BotFather token / Meta Business review). Named together
    // and described as coming, rather than promising either one today.
    body: "Save a note, ask the AI, or check a bunk count from Telegram or WhatsApp — nothing to install. Both are built and open once platform approval lands. A genuine distribution edge in India.",
  },
  {
    icon: Users,
    title: "College-specific community",
    body: "A shared, verified library of notes and PYQs filtered to your university and branch. Every upload makes it more valuable for the next student.",
  },
]

export default function AboutPage() {
  const cta = getPrimaryCta()
  return (
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
      <SiteHeader />

      {/* Hero */}
      <section>
        <div className="safe-top mx-auto w-full max-w-3xl px-4 pb-8 pt-16 sm:px-6">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
            About Vespor
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            The academic second brain for college students.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted-foreground">
            One place where a student&rsquo;s entire academic life lives — every
            subject, note, file, deadline, and attendance record — organized,
            searchable, and made useful by AI. Built India-first, priced for
            students at ₹99/month.
          </p>
        </div>
      </section>

      {/* What Vespor is */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="max-w-2xl text-muted-foreground">
              Students don&rsquo;t lack tools — they drown in them. Notes live
              in one app, files in another, deadlines in a third, study aids in
              a fourth, and most of a student&rsquo;s real academic life happens
              in chaotic, scrolling-away WhatsApp groups. Vespor collapses that
              sprawl into a single, organized, intelligent home — then adds
              three things no single competitor bundles together: a{" "}
              <strong className="text-foreground">bunk calculator</strong>,{" "}
              <strong className="text-foreground">
                AI study tools trained on your own material
              </strong>
              , and a{" "}
              <strong className="text-foreground">
                chat-native interface on Telegram and WhatsApp
              </strong>
              .
            </p>
          </Reveal>
        </div>
      </section>

      {/* The problem */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <Reveal>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              The problem
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              A typical student juggles 5–8 disconnected apps.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {problems.map((p, i) => (
              <Reveal key={p.title} delay={0.04 * (i % 3)}>
                <div className="panel h-full rounded-xl p-6">
                  <h3 className="font-medium text-foreground">{p.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{p.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Differentiators */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <Reveal>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              What sets it apart
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              No competitor has built all four.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {differentiators.map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} delay={0.05 * i}>
                <div className="panel flex h-full flex-col gap-3 rounded-xl p-6">
                  <Icon className="h-5 w-5 text-primary" aria-hidden />
                  <h3 className="font-display text-lg font-semibold tracking-tight text-foreground">
                    {title}
                  </h3>
                  <p className="text-sm text-muted-foreground">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Who it's for */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              Who it&rsquo;s for
            </p>
            <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Students first — then the ecosystem around them.
            </h2>
            <p className="mt-4 text-muted-foreground">
              The daily user is a college student (17–25, all streams). The
              strategy is bottom-up: win students first, then expand into the
              teachers and institutions around them — toward a single academic
              ecosystem connecting all three. We&rsquo;re launching in India,
              where the pain is sharpest: attendance rules, PYQ culture, price
              sensitivity, and chat-app ubiquity.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Company */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              Company
            </p>
            <p className="mt-3 text-muted-foreground">
              Vespor is built by{" "}
              <strong className="text-foreground">Gaphatch</strong>, the digital
              venture studio of{" "}
              <strong className="text-foreground">
                Tuenx Technologies Pvt. Ltd.
              </strong>
            </p>
            <div className="panel mt-6 flex items-start gap-3 rounded-xl p-6">
              <Quote
                className="mt-1 h-5 w-5 shrink-0 text-primary/70"
                aria-hidden
              />
              <p className="font-display text-lg font-semibold leading-snug tracking-tight text-foreground">
                Vespor is the single, organized, intelligent home for a
                student&rsquo;s entire academic life — built to remove academic
                chaos, not add another app to it.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="safe-bottom border-t border-border">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <Reveal>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Start free — upgrade when you want unlimited AI.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              Free forever, no credit card. Student Pro at ₹99/month.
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
