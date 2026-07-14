import Link from "next/link"
import type { Metadata } from "next"
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/brand/logo"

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
    <article className="relative flex flex-col gap-3 overflow-hidden rounded-xl border border-border bg-background p-6 sm:flex-row sm:gap-6">
      {/* Coral counterfoil edge */}
      <div
        aria-hidden
        className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-primary via-secondary to-primary"
      />
      <div className="shrink-0 sm:w-28">
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
          {date}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <span
          className={`inline-flex w-fit items-center rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] ${tagColor[tag]}`}
        >
          {tag}
        </span>
        <h3 className="font-display text-lg font-bold tracking-tight">{title}</h3>
        <p className="text-sm text-muted-foreground">{body}</p>
      </div>
    </article>
  )
}

export default function NewsPage() {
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
      <section className="mx-auto max-w-3xl px-4 pb-6 pt-16 text-center sm:px-6">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-secondary">
          Notice board
        </span>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          News &amp; events
        </h1>
        <p className="mt-3 text-muted-foreground">
          What&rsquo;s new on Vespor, and what&rsquo;s coming up on the calendar.
        </p>
      </section>

      {/* Latest news */}
      <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h2 className="mb-6 font-display text-sm font-bold uppercase tracking-[0.18em] text-muted-foreground">
          Latest news
        </h2>
        <div className="flex flex-col gap-4">
          {news.map((n) => (
            <NoticeCard key={n.title} {...n} />
          ))}
        </div>
      </section>

      {/* Upcoming events */}
      <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h2 className="mb-6 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.18em] text-muted-foreground">
          <CalendarDays className="h-4 w-4" /> Upcoming events
        </h2>
        <div className="flex flex-col gap-4">
          {events.map((e) => (
            <NoticeCard key={e.title} {...e} />
          ))}
        </div>

        <div className="mt-12 rounded-xl border border-border bg-background p-6 text-center">
          <p className="font-display text-lg font-bold">
            Don&rsquo;t miss launch day.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Join the waitlist and we&rsquo;ll email you the moment doors open.
          </p>
          <Button asChild className="mt-5">
            <Link href="/waitlist">
              Join the waitlist <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <span>© {new Date().getFullYear()} Vespor</span>
          <div className="flex gap-4">
            <Link href="/features" className="hover:text-foreground">
              Features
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
