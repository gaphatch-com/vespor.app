import Link from "next/link"
import type { Metadata } from "next"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/features/marketing/components/reveal"

import { getPrimaryCta } from "@/features/marketing/marketing"
import { paymentsConfigured } from "@/lib/payments/availability"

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
  "Marks, grades & CGPA",
  "Browse the community library",
  "1 GB storage",
]

const proPerks = [
  "Unlimited subjects",
  "Unlimited AI flashcards, quizzes & explainers",
  "Unlimited marks, grades & CGPA history",
  "Upload to the community",
  "Priority support",
  "10 GB storage",
  // Listed separately below as upcoming, not as a perk you get today: both
  // bots are built but need Meta / BotFather approval before they answer.
  "Telegram + WhatsApp bot — coming next",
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
  const cta = getPrimaryCta()
  // Free-only launch (DEC-054): Pro is described but not sold until a checkout
  // gateway has keys. Evaluated at build — setting keys means a redeploy anyway.
  const proAvailable = paymentsConfigured()
  return (
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
      <SiteHeader />

      {/* Hero */}
      <section>
        <div className="safe-top mx-auto max-w-2xl px-4 pb-8 pt-16 text-center sm:px-6">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
            Pricing
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Simple, student-priced.
          </h1>
          <p className="mt-3 text-muted-foreground">
            Start free. Upgrade when you want unlimited AI and your full marks
            history.
          </p>
        </div>
      </section>

      {/* Tiers */}
      <section className="border-t border-border">
        <div className="mx-auto grid w-full max-w-3xl gap-5 px-4 py-14 sm:grid-cols-2 sm:px-6">
          <Reveal>
            <div className="panel flex h-full flex-col rounded-xl p-6">
              <p className="font-display text-2xl font-semibold text-foreground">
                Free
              </p>
              <p className="readout mt-1 font-display text-4xl font-semibold text-foreground">
                ₹0
                <span className="text-base font-medium text-muted-foreground">
                  {" "}
                  / forever
                </span>
              </p>
              <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
                {freePerks.map((p) => (
                  <li key={p} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-tertiary" />{" "}
                    {p}
                  </li>
                ))}
              </ul>
              <Button asChild variant="secondary" className="mt-6">
                <Link href={cta.href}>{cta.label}</Link>
              </Button>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="h-full rounded-xl ring-1 ring-primary/30">
              <div className="panel flex h-full flex-col rounded-xl p-6">
                <div className="flex items-center justify-between">
                  <p className="font-display text-2xl font-semibold text-foreground">
                    Student Pro
                  </p>
                  <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                    {proAvailable ? "Popular" : "Coming soon"}
                  </span>
                </div>
                <p className="readout mt-1 font-display text-4xl font-semibold text-foreground">
                  ₹99
                  <span className="text-base font-medium text-muted-foreground">
                    {" "}
                    / month
                  </span>
                </p>
                <p className="mt-1 text-xs font-medium text-muted-foreground">
                  or ₹799 / year — save 33%
                </p>
                <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
                  {proPerks.map((p) => (
                    <li key={p} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{" "}
                      {p}
                    </li>
                  ))}
                </ul>
                {proAvailable ? (
                  <Button asChild className="mt-6">
                    <Link href={cta.href}>{cta.label}</Link>
                  </Button>
                ) : (
                  <p className="mt-6 text-center text-sm text-muted-foreground">
                    Launching after Beta V1 — start free today and upgrade from
                    Settings when it opens.
                  </p>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="text-center font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              Frequently asked
            </p>
          </Reveal>
          <div className="mt-8 flex flex-col gap-3">
            {faqs.map((f, i) => (
              <Reveal key={f.q} delay={0.04 * i}>
                <div className="panel rounded-xl p-5">
                  <p className="font-medium text-foreground">{f.q}</p>
                  <p className="mt-1.5 text-sm text-muted-foreground">{f.a}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
