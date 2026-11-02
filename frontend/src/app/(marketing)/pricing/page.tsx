import type { Metadata } from "next"
import Link from "next/link"
import { Check, Minus } from "lucide-react"
import { ArrowRight } from "lucide-react"
import {
  Container,
  PrimaryCta,
  Section,
} from "@/features/marketing/components/ui"
import { PublicPageHeading } from "@/features/marketing/components/public-page-heading"
import {
  Reveal,
  Stagger,
  StaggerItem,
} from "@/features/marketing/components/motion"
import { FAQ, FaqList } from "@/features/marketing/faq"
import { PRO_PRICE } from "@/features/marketing/marketing"

export const metadata: Metadata = {
  title: "Pricing",
  description: `Vespor is free for attendance, timetable, marks and reminders. Student Pro is ${PRO_PRICE} a month for the AI exam plan, unlimited subjects and more storage.`,
  alternates: { canonical: "/pricing" },
}

type Row = { label: string; free: string | boolean; pro: string | boolean }

const ROWS: Row[] = [
  { label: "Attendance and bunk margins", free: true, pro: true },
  { label: "Timetable, planner and focus timer", free: true, pro: true },
  { label: "Tasks, marks and CGPA", free: true, pro: true },
  { label: "Reminders, widgets and offline use", free: true, pro: true },
  { label: "Subjects", free: "Up to 5", pro: "Unlimited" },
  { label: "Storage for files", free: "1 GB", pro: "10 GB" },
  {
    label: "AI flashcards, quizzes and explanations",
    free: "3 a day",
    pro: "Unlimited",
  },
  { label: "AI exam study plan", free: false, pro: true },
  { label: "Browse the community library", free: true, pro: true },
  { label: "Upload to the community library", free: false, pro: true },
]

function Cell({ value, plan }: { value: string | boolean; plan: string }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center gap-1.5 font-bold text-m-mint-deep">
        <Check className="h-5 w-5" aria-hidden />
        <span className="sr-only">Included in {plan}</span>
      </span>
    )
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center text-m-ink-muted">
        <Minus className="h-5 w-5" aria-hidden />
        <span className="sr-only">Not in {plan}</span>
      </span>
    )
  }
  return <span className="font-bold text-m-ink">{value}</span>
}

export default function PricingPage() {
  return (
    <div className="public-detail-page">
      <Section className="pb-12 pt-12 sm:pt-16">
        <Container>
          <PublicPageHeading
            label="Pricing"
            title={
              <>
                Start with Free.
                <br />
                Add Pro when you need it.
              </>
            }
            description="Attendance, planning and marks are included. Pro adds more subjects, storage and AI study tools."
          />
          <Stagger className="mt-10 grid gap-6 md:grid-cols-2">
            {[
              {
                name: "Free",
                price: "\u20b90",
                note: "For your everyday college work.",
                items: [
                  "Attendance, timetable, tasks and CGPA",
                  "Up to 5 subjects and 1 GB storage",
                  "3 AI generations each day",
                ],
                pro: false,
              },
              {
                name: "Student Pro",
                price: PRO_PRICE,
                note: "More room for your subjects and study material.",
                items: [
                  "Everything in Free",
                  "Unlimited subjects and AI generations",
                  "10 GB storage and an exam study plan",
                ],
                pro: true,
              },
            ].map((plan) => (
              <StaggerItem key={plan.name}>
                <article
                  className={
                    plan.pro
                      ? "public-ink-panel h-full rounded-xl border border-m-line p-7 sm:p-10"
                      : "h-full rounded-xl border border-m-line bg-m-surface p-7 sm:p-10"
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-2xl">{plan.name}</h2>
                    {plan.pro && (
                      <span className="text-xs text-m-ink-muted">
                        Available after launch
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm text-m-ink-muted">{plan.note}</p>
                  <p className="my-8 text-6xl font-medium tracking-tight">
                    {plan.price}
                    <span className="ml-2 text-sm font-normal tracking-normal text-m-ink-muted">
                      {plan.pro ? "/ month" : " / free"}
                    </span>
                  </p>
                  <ul className="mb-8 space-y-4 border-t border-m-line pt-6">
                    {plan.items.map((item) => (
                      <li key={item} className="flex gap-3 text-sm">
                        <Check
                          className="h-4 w-4 shrink-0 text-m-mint-deep"
                          aria-hidden
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <PrimaryCta className="w-full" />
                </article>
              </StaggerItem>
            ))}
          </Stagger>
          <p className="mt-5 text-sm text-m-ink-muted">
            Pro isn&rsquo;t available to buy yet. Join the waitlist for launch
            updates.
          </p>
        </Container>
      </Section>
      <Section className="pt-4">
        <Container>
          <Reveal>
            <h2 className="mb-7 text-3xl">Compare plans</h2>
            <div className="overflow-x-auto rounded-xl border border-m-line bg-m-surface">
              <table className="w-full table-fixed text-left text-sm">
                <caption className="sr-only">
                  What Free and Student Pro include
                </caption>
                <thead>
                  <tr className="border-b border-m-line bg-m-bg">
                    <th scope="col" className="px-4 py-5 font-medium sm:px-7">
                      Included
                    </th>
                    <th
                      scope="col"
                      className="w-24 px-3 py-5 font-medium sm:w-40 sm:px-7"
                    >
                      Free
                    </th>
                    <th
                      scope="col"
                      className="w-24 px-3 py-5 font-medium sm:w-40 sm:px-7"
                    >
                      Student Pro
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((row) => (
                    <tr
                      key={row.label}
                      className="border-b border-m-line last:border-0"
                    >
                      <th scope="row" className="px-4 py-5 font-normal sm:px-7">
                        {row.label}
                      </th>
                      <td className="px-3 py-5 sm:px-7">
                        <Cell value={row.free} plan="Free" />
                      </td>
                      <td className="bg-m-mint/[0.025] px-3 py-5 sm:px-7">
                        <Cell value={row.pro} plan="Pro" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
          <div className="mt-16 grid gap-8 lg:grid-cols-[0.6fr_1.4fr]">
            <div>
              <h2 className="text-3xl">About the plans</h2>
              <Link
                href="/refund"
                className="mt-5 inline-flex items-center gap-2 text-sm text-m-mint-deep"
              >
                Refund policy <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <div className="public-faq">
              <FaqList
                items={FAQ.find((group) => group.id === "plans")?.items ?? []}
              />
            </div>
          </div>
        </Container>
      </Section>
    </div>
  )
}
