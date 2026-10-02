import type { Metadata } from "next"
import Link from "next/link"
import { HelpCircle, Mail, ShieldCheck } from "lucide-react"
import { Mascot } from "@/components/brand/mascot"
import { Backdrop, Card, Container, Section, SectionHeading } from "@/features/marketing/components/ui"
import { SUPPORT_EMAIL } from "@/features/marketing/marketing"

export const metadata: Metadata = {
  title: "Support",
  description: "Get help with Vespor: email support, answers to common questions, and your privacy and data choices.",
  alternates: { canonical: "/support" },
}

export default function SupportPage() {
  return (
    <Section className="relative isolate overflow-hidden pt-12 sm:pt-16">
      <Backdrop className="opacity-70" fade />
      <Container className="max-w-4xl">
        <div className="flex flex-col items-center">
          <Mascot pose="thinking" size={96} />
          <div className="mt-4">
            <SectionHeading
              eyebrow="Support"
              title="We're here to help."
              lead="Write to us about anything: a bug, a question about your attendance numbers, your account or your data."
            />
          </div>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          <Card>
            <Mail className="h-7 w-7 text-m-mint-deep" aria-hidden />
            <h2 className="mt-3 text-lg font-black text-m-ink">Email us</h2>
            <p className="mt-1 text-m-ink-muted">A real person reads every message and replies as soon as we can.</p>
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=Vespor%20support`}
              className="mt-3 inline-block font-extrabold text-m-mint-deep underline underline-offset-4"
            >
              {SUPPORT_EMAIL}
            </a>
          </Card>
          <Card>
            <HelpCircle className="h-7 w-7 text-m-mint-deep" aria-hidden />
            <h2 className="mt-3 text-lg font-black text-m-ink">Common questions</h2>
            <p className="mt-1 text-m-ink-muted">How attendance is counted, Free vs Pro, grading scales and more.</p>
            <Link href="/faq" className="mt-3 inline-block font-extrabold text-m-mint-deep underline underline-offset-4">
              Read the FAQ
            </Link>
          </Card>
          <Card>
            <ShieldCheck className="h-7 w-7 text-m-mint-deep" aria-hidden />
            <h2 className="mt-3 text-lg font-black text-m-ink">Privacy and your data</h2>
            <p className="mt-1 text-m-ink-muted">
              Ask for a copy of your data or for your account to be deleted, by email.
            </p>
            <Link
              href="/privacy"
              className="mt-3 inline-block font-extrabold text-m-mint-deep underline underline-offset-4"
            >
              Privacy policy
            </Link>
          </Card>
        </div>

        <Card className="mt-6">
          <h2 className="text-lg font-black text-m-ink">When you write, it helps to include</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-m-ink-muted">
            <li>The email address on your Vespor account</li>
            <li>Your phone model and whether you use iPhone or Android</li>
            <li>What you expected to happen, and what happened instead</li>
          </ul>
        </Card>
      </Container>
    </Section>
  )
}
