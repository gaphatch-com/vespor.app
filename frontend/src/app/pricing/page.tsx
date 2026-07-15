import Link from "next/link"
import type { Metadata } from "next"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/components/landing/reveal"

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
  "Telegram bot",
  "Browse the community library",
  "1 GB storage",
]

const proPerks = [
  "Unlimited subjects",
  "Unlimited AI flashcards, quizzes & explainers",
  "Telegram + WhatsApp bot",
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
    <main className="relative flex min-h-screen flex-col text-foreground">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="grid-field scanlines pointer-events-none absolute inset-0 opacity-70"
        />
        <div className="safe-top relative mx-auto max-w-2xl px-4 pb-8 pt-16 text-center sm:px-6">
          <p className="label-mono text-secondary">FEE STRUCTURE // 2026</p>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Simple, student-priced.
          </h1>
          <p className="mt-3 text-muted-foreground">
            Start free. Upgrade when you want unlimited AI and the Telegram
            bot.
          </p>
        </div>
      </section>

      {/* Tiers */}
      <section className="border-t border-border">
        <div className="mx-auto grid w-full max-w-3xl gap-5 px-4 py-14 sm:grid-cols-2 sm:px-6">
          <Reveal>
            <Panel
              title="TIER // FREE"
              headerRight={
                <StatusLamp tone="idle" label="STANDBY" pulse={false} />
              }
              className="h-full"
              bodyClassName="flex h-full flex-col"
            >
              <p className="readout font-display text-4xl font-bold text-foreground">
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
              <Button asChild variant="secondary" className="pressable mt-6">
                <Link href="/sign-up">Get started</Link>
              </Button>
            </Panel>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="h-full rounded-md ring-1 ring-primary/50">
              <Panel
                title="TIER // PRO"
                scan
                headerRight={<StatusLamp tone="live" label="MOST SELECTED" />}
                className="h-full"
                bodyClassName="flex h-full flex-col"
              >
                <p className="readout font-display text-4xl font-bold text-foreground">
                  ₹99
                  <span className="text-base font-medium text-muted-foreground">
                    {" "}
                    / month
                  </span>
                </p>
                <p className="label-mono mt-1">OR ₹799 / YEAR — SAVE 33%</p>
                <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
                  {proPerks.map((p) => (
                    <li key={p} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{" "}
                      {p}
                    </li>
                  ))}
                </ul>
                <Button asChild className="pressable mt-6">
                  <Link href="/sign-up">Start free, upgrade later</Link>
                </Button>
              </Panel>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border">
        <div className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6">
          <Reveal>
            <p className="label-mono text-center text-secondary">
              READOUT // FREQUENTLY ASKED
            </p>
          </Reveal>
          <div className="mt-8 flex flex-col gap-3">
            {faqs.map((f, i) => (
              <Reveal key={f.q} delay={0.04 * i}>
                <Panel title={String(i + 1).padStart(2, "0")}>
                  <p className="font-medium text-foreground">{f.q}</p>
                  <p className="mt-1.5 text-sm text-muted-foreground">{f.a}</p>
                </Panel>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
