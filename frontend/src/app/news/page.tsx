import Link from "next/link"
import type { Metadata } from "next"
import { ArrowRight, CalendarDays } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/components/landing/reveal"

export const metadata: Metadata = {
  title: "News & Events · Vespor",
  description:
    "Product announcements, updates, and upcoming events from Vespor — your academic second brain.",
}

type Tag = "Announcement" | "Update" | "Community" | "Launch" | "Webinar" | "Campus"

const tagColor: Record<Tag, string> = {
  Announcement: "text-primary border-primary/40",
  Update: "text-secondary border-secondary/40",
  Community: "text-tertiary border-tertiary/40",
  Launch: "text-primary border-primary/40",
  Webinar: "text-secondary border-secondary/40",
  Campus: "text-tertiary border-tertiary/40",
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
    title: "Vespor Beta V1 opens August 1",
    body: "Early access rolls out to waitlist members first — join the list and you're first through the gate, with free Student Pro during the beta.",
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
    title: "65 universities seeded into the community library",
    body: "Past-year papers and senior notes are being organized by college so your library feels like home from day one.",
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
    date: "Aug 1, 2026",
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
    <Panel
      title={date}
      headerRight={
        <span
          className={`label-mono rounded border px-2 py-0.5 ${tagColor[tag]}`}
        >
          {tag}
        </span>
      }
    >
      <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
    </Panel>
  )
}

export default function NewsPage() {
  return (
    <main className="relative flex min-h-screen flex-col text-foreground">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="grid-field scanlines pointer-events-none absolute inset-0 opacity-70"
        />
        <div className="safe-top relative mx-auto max-w-3xl px-4 pb-8 pt-16 text-center sm:px-6">
          <p className="label-mono text-secondary">NOTICE BOARD // LOG</p>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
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
            <p className="label-mono text-secondary">LOG // LATEST NEWS</p>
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
            <p className="label-mono flex items-center gap-2 text-secondary">
              <CalendarDays className="h-3.5 w-3.5" /> LOG // UPCOMING EVENTS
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
            <div className="panel tick-corners mt-12 rounded-md p-6 text-center">
              <StatusLamp tone="warn" label="LAUNCH WINDOW // T-MINUS" className="justify-center" />
              <p className="mt-3 font-display text-lg font-bold text-foreground">
                Don&rsquo;t miss launch day.
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Join the waitlist and we&rsquo;ll email you the moment doors
                open.
              </p>
              <Button asChild className="pressable mt-5">
                <Link href="/waitlist">
                  Join the waitlist <ArrowRight className="h-4 w-4" />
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
