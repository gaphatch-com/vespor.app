import Link from "next/link"
import type { Metadata } from "next"
import { ArrowLeft, Check, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"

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

export default function PricingPage() {
  return (
    <main className="flex min-h-screen flex-col bg-surface text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-lg font-extrabold text-primary-foreground">
              V
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight">
              Vespor
            </span>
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
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          Simple, student-friendly pricing
        </h1>
        <p className="mt-3 text-muted-foreground">
          Start free. Upgrade when you want unlimited AI and the WhatsApp bot.
        </p>
      </section>

      {/* Tiers */}
      <section className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-10 sm:grid-cols-2 sm:px-6">
        <div className="flex flex-col rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-lg font-bold">Free</h2>
          <p className="mt-1 text-3xl font-extrabold">
            ₹0
            <span className="text-base font-medium text-muted-foreground">
              {" "}
              / forever
            </span>
          </p>
          <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
            {freePerks.map((p) => (
              <li key={p} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-tertiary" /> {p}
              </li>
            ))}
          </ul>
          <Button asChild variant="secondary" className="mt-6">
            <Link href="/sign-up">Get started</Link>
          </Button>
        </div>

        <div className="relative flex flex-col rounded-2xl border-2 border-primary bg-surface p-6 shadow-lg">
          <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
            Most popular
          </span>
          <h2 className="font-display text-lg font-bold">Student Pro</h2>
          <p className="mt-1 text-3xl font-extrabold">
            ₹99
            <span className="text-base font-medium text-muted-foreground">
              {" "}
              / month
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            or ₹799/year — save 33%
          </p>
          <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
            {proPerks.map((p) => (
              <li key={p} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" /> {p}
              </li>
            ))}
          </ul>
          <Button asChild className="mt-6">
            <Link href="/sign-up">
              <Sparkles className="h-4 w-4" /> Start free, upgrade later
            </Link>
          </Button>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
        <h2 className="mb-6 text-center font-display text-2xl font-extrabold tracking-tight">
          Frequently asked
        </h2>
        <div className="flex flex-col gap-3">
          {faqs.map((f) => (
            <div
              key={f.q}
              className="rounded-xl border border-border bg-surface p-5"
            >
              <p className="font-medium text-foreground">{f.q}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.a}</p>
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
