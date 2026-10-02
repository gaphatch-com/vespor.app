import type { Metadata } from "next"
import Link from "next/link"
import { Check, Minus } from "lucide-react"
import { Backdrop, Card, Chip, Container, PrimaryCta, Section, SectionHeading } from "@/features/marketing/components/ui"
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
  { label: "AI flashcards, quizzes and explanations", free: "3 a day", pro: "Unlimited" },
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
    <>
      <Section className="relative isolate overflow-hidden pt-12 sm:pt-16">
      <Backdrop className="opacity-70" fade />
        <Container>
          <SectionHeading
            eyebrow="Pricing"
            title="Free for the everyday. Pro for exam season."
            lead="Everything you need to run your semester is free. Pro adds the extras that help most when exams get close."
          />

          <div className="mx-auto mt-12 grid max-w-4xl gap-4 md:grid-cols-2">
            <Card className="p-8">
              <h2 className="text-2xl font-black text-m-ink">Free</h2>
              <p className="mt-2 text-4xl font-black text-m-ink">₹0</p>
              <p className="mt-1 text-m-ink-muted">Forever, for every student.</p>
              <div className="mt-6">
                <PrimaryCta className="w-full" />
              </div>
            </Card>
            <Card className="border-2 border-m-mint p-8">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-2xl font-black text-m-ink">Student Pro</h2>
                <Chip>Opens after launch</Chip>
              </div>
              <p className="mt-2 text-4xl font-black text-m-ink">
                {PRO_PRICE}
                <span className="text-lg font-bold text-m-ink-muted"> / month</span>
              </p>
              <p className="mt-1 text-m-ink-muted">You can&rsquo;t buy Pro yet. Waitlist members hear first.</p>
              <div className="mt-6">
                <PrimaryCta className="w-full" />
              </div>
            </Card>
          </div>

          <div className="mx-auto mt-12 max-w-4xl overflow-x-auto rounded-3xl border border-m-line bg-m-surface">
            <table className="w-full table-fixed text-left">
              <caption className="sr-only">What Free and Student Pro include</caption>
              <thead>
                <tr className="border-b border-m-line text-sm">
                  <th scope="col" className="px-4 py-4 font-extrabold text-m-ink-muted sm:px-6">
                    Feature
                  </th>
                  <th scope="col" className="w-20 px-3 py-4 font-extrabold text-m-ink sm:w-36 sm:px-6">
                    Free
                  </th>
                  <th scope="col" className="w-20 px-3 py-4 font-extrabold text-m-ink sm:w-36 sm:px-6">
                    Pro
                  </th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.label} className="border-b border-m-line last:border-0">
                    <th scope="row" className="px-4 py-4 font-semibold text-m-ink sm:px-6">
                      {r.label}
                    </th>
                    <td className="px-3 py-4 sm:px-6">
                      <Cell value={r.free} plan="Free" />
                    </td>
                    <td className="px-3 py-4 sm:px-6">
                      <Cell value={r.pro} plan="Pro" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      </Section>

      <Section className="bg-m-surface/60">
        <Container className="max-w-3xl">
          <SectionHeading eyebrow="Billing" title="Questions about plans" />
          <div className="mt-8">
            <FaqList items={FAQ.find((g) => g.id === "plans")?.items ?? []} />
          </div>
          <p className="mt-6 text-center text-m-ink-muted">
            Refunds are covered in our{" "}
            <Link href="/refund" className="font-bold text-m-mint-deep underline underline-offset-4">
              refund policy
            </Link>
            .
          </p>
        </Container>
      </Section>
    </>
  )
}
