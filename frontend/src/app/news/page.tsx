import Link from "next/link"
import type { Metadata } from "next"
import { ArrowRight, CalendarDays } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/features/marketing/components/reveal"

import {
  getPrimaryCta,
  LAUNCH_LABEL,
  LAUNCH_LABEL_SHORT,
} from "@/features/marketing/marketing"

export const metadata: Metadata = {
  title: "News & Events · Vespor",
  description:
    "Product announcements, updates, and upcoming events from Vespor — your academic second brain.",
}

type Tag =
  "Announcement" | "Update" | "Community" | "Launch" | "Webinar" | "Campus"

const tagColor: Record<Tag, string> = {
  Announcement: "text-primary bg-primary/10",
  Update: "text-muted-foreground bg-muted",
  Community: "text-tertiary bg-tertiary/10",
  Launch: "text-primary bg-primary/10",
  Webinar: "text-muted-foreground bg-muted",
  Campus: "text-tertiary bg-tertiary/10",
}

interface Notice {
  date: string
  tag: Tag
  title: string
  body: string
}

const news: Notice[] = [
  {
    date: "Jul 2026",
    tag: "Announcement",
    title: `Vespor Beta V1 opens ${LAUNCH_LABEL_SHORT}`,
    body: "Early access rolls out to waitlist members first — join the list and you're first through the door, with free Student Pro during the beta.",
  },
  {
    date: "Jul 2026",
    tag: "Update",
    title: "The bunk calculator, now subject-wise",
    body: "Track attendance per subject and see exactly how many classes you can skip in each one while staying above 75%.",
  },
  {
    date: "Jun 2026",
    tag: "Community",
    title: "Community libraries organize around your college",
    body: "Type your college's name when you join and its library is created on the spot — past-year papers and senior notes organized around it from day one.",
  },
  {
    date: "Jun 2026",
    tag: "Update",
    title: "AI study tools generate from your own notes",
    body: "Flashcards, quizzes, and explainers now build straight from what you've saved — not a blank prompt box.",
  },
]

const events: Notice[] = [
  {
    date: `${LAUNCH_LABEL_SHORT}, 2026`,
    tag: "Launch",
    title: "Beta V1 goes live",
    body: "The doors open at 00:00 IST. Waitlist members get their invites first.",
  },
  {
    date: "Aug 2026",
    tag: "Webinar",
    title: "Acing exams with your second brain",
    body: "A live walkthrough of turning a term of notes into flashcards and a revision plan in minutes.",
  },
  {
    date: "Sep 2026",
    tag: "Campus",
    title: "Campus ambassador program kickoff",
    body: "Represent Vespor at your college, seed your library, and unlock perks. Applications open after launch.",
  },
]

function NoticeCard({ date, tag, title, body }: Notice) {
  return (
    <div className="panel rounded-xl p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-muted-foreground">
          {date}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tagColor[tag]}`}
        >
          {tag}
        </span>
      </div>
      <h3 className="mt-2 font-display text-lg font-semibold tracking-tight text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
    </div>
  )
}

export default function NewsPage() {
  const cta = getPrimaryCta()
  return (
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
      <SiteHeader />

      {/* Hero */}
      <section>
        <div className="safe-top mx-auto max-w-3xl px-4 pb-8 pt-16 text-center sm:px-6">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
            News &amp; events
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            News &amp; events
          </h1>
          <p className="mt-3 text-muted-foreground">
            What&rsquo;s new on Vespor, and what&rsquo;s coming up on the
            calendar.
          </p>
        </div>
      </section>

      {/* Latest news */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              Latest news
            </p>
          </Reveal>
          <div className="mt-6 flex flex-col gap-4">
            {news.map((n, i) => (
              <Reveal key={n.title} delay={0.05 * i}>
                <NoticeCard {...n} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Upcoming events */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              <CalendarDays className="h-3.5 w-3.5" /> Upcoming events
            </p>
          </Reveal>
          <div className="mt-6 flex flex-col gap-4">
            {events.map((e, i) => (
              <Reveal key={e.title} delay={0.05 * i}>
                <NoticeCard {...e} />
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.15}>
            <div className="panel mt-12 rounded-xl p-6 text-center">
              <p className="text-xs font-medium text-muted-foreground">
                Opens {LAUNCH_LABEL}
              </p>
              <p className="mt-3 font-display text-lg font-semibold text-foreground">
                Don&rsquo;t miss launch day.
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Join the waitlist and we&rsquo;ll email you the moment doors
                open.
              </p>
              <Button asChild className="mt-5">
                <Link href={cta.href}>
                  {cta.label} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
