import Link from "next/link"
import type { Metadata } from "next"
import { ArrowLeft, Check, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Logo, LogoMark } from "@/components/brand/logo"

export const metadata: Metadata = {
  title: "Pricing · Vespor",
  description:
    "Simple, student-friendly pricing. Start free, upgrade to Student Pro for ₹99/month.",
}

const freePerks = [
  "Up to 5 subjects",
  "Notes, files & tasks",
  "Attendance + bunk calculator",
  "3 AI generations / day",
  "Browse the community library",
  "1 GB storage",
]

const proPerks = [
  "Unlimited subjects",
  "Unlimited AI flashcards, quizzes & explainers",
  "WhatsApp bot",
  "Upload to the community",
  "Priority support",
  "10 GB storage",
]

const faqs = [
  {
    q: "Is there really a free plan?",
    a: "Yes — the free plan is free forever, no credit card needed. You can track subjects, notes, files, tasks, and attendance, and use AI a few times a day.",
  },
  {
    q: "Can I cancel anytime?",
    a: "Absolutely. Student Pro is month-to-month — cancel whenever you like and you keep Pro until the period ends.",
  },
  {
    q: "Do you offer a student discount?",
    a: "Vespor is already priced for students at ₹99/month. The yearly plan saves you a further 33%.",
  },
  {
    q: "What payment methods do you accept?",
    a: "UPI, cards, and net-banking via our Indian payment partners. (Billing goes live soon.)",
  },
]

interface TierProps {
  tier: "Free" | "Pro"
  serial: string
  price: string
  unit: string
  note?: string
  perks: string[]
  cta: string
  popular?: boolean
}

/** A pricing tier styled as a student ID card — same document family as the
 *  admit-card auth surface: coral counterfoil edge, mono serial, ID chip. */
function TierCard({ tier, serial, price, unit, note, perks, cta, popular }: TierProps) {
  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-2xl bg-background ${
        popular
          ? "border-2 border-primary shadow-[0_18px_60px_-32px_rgba(0,0,0,0.5)]"
          : "border border-border"
      }`}
    >
      {/* Coral counterfoil edge */}
      <div
        aria-hidden
        className="absolute inset-y-0 left-0 z-[1] w-1.5 bg-gradient-to-b from-primary via-secondary to-primary"
      />
      {popular && (
        <span className="vespor-stamp-in absolute right-5 top-5 z-[1] -rotate-3 rounded-[4px] border border-primary/50 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
          Most popular
        </span>
      )}

      <div className="relative z-[1] flex flex-1 flex-col pl-7 pr-6 py-7 sm:pl-8">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          Student ID · {tier}
        </span>
        <span className="mt-2 font-mono text-[11px] tracking-[0.16em] text-muted-foreground">
          {serial}
        </span>

        <div className="mt-5 flex items-end justify-between gap-4">
          <p className="font-display text-4xl font-extrabold tracking-tight">
            {price}
            <span className="align-baseline text-base font-medium text-muted-foreground">
              {" "}
              /{unit}
            </span>
          </p>
          {/* ID "photo" chip */}
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${
              popular ? "bg-primary/10" : "bg-muted"
            }`}
          >
            <LogoMark size={26} aria-hidden />
          </span>
        </div>
        {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}

        <div className="perforation my-6" />

        <ul className="flex flex-1 flex-col gap-3 text-sm">
          {perks.map((p) => (
            <li key={p} className="flex items-start gap-2.5">
              <Check
                className={`mt-0.5 h-4 w-4 shrink-0 ${popular ? "text-primary" : "text-tertiary"}`}
              />
              <span>{p}</span>
            </li>
          ))}
        </ul>

        <Button asChild variant={popular ? "default" : "secondary"} className="mt-7">
          <Link href="/sign-up">
            {popular && <Sparkles className="h-4 w-4" />} {cta}
          </Link>
        </Button>
      </div>
    </div>
  )
}

export default function PricingPage() {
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
      <section className="mx-auto max-w-2xl px-4 pb-6 pt-16 text-center sm:px-6">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-secondary">
          Fee structure · 2026
        </span>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          Simple, student-priced.
        </h1>
        <p className="mt-3 text-muted-foreground">
          Start free. Upgrade when you want unlimited AI and the WhatsApp bot.
        </p>
      </section>

      {/* Tiers */}
      <section className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-10 sm:grid-cols-2 sm:px-6">
        <TierCard
          tier="Free"
          serial="VSP·26·FREE"
          price="₹0"
          unit="forever"
          perks={freePerks}
          cta="Get started"
        />
        <TierCard
          tier="Pro"
          serial="VSP·26·PRO"
          price="₹99"
          unit="month"
          note="or ₹799/year — save 33%"
          perks={proPerks}
          cta="Start free, upgrade later"
          popular
        />
      </section>

      {/* FAQ */}
      <section className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
        <h2 className="mb-6 text-center font-display text-2xl font-extrabold tracking-tight">
          Frequently asked
        </h2>
        <div className="flex flex-col gap-3">
          {faqs.map((f, i) => (
            <div
              key={f.q}
              className="rounded-xl border border-border bg-background p-5"
            >
              <p className="flex gap-2.5 font-medium text-foreground">
                <span className="font-mono text-sm text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {f.q}
              </p>
              <p className="mt-1.5 pl-[2.1rem] text-sm text-muted-foreground">
                {f.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <span>© {new Date().getFullYear()} Vespor</span>
          <div className="flex gap-4">
            <Link href="/contact" className="hover:text-foreground">
              Contact
            </Link>
            <Link href="/sign-up" className="hover:text-foreground">
              Get started
            </Link>
          </div>
        </div>
      </footer>
    </main>
  )
}
