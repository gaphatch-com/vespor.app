import type { Metadata } from "next"
import Link from "next/link"
import { Mail } from "lucide-react"
import {
  Backdrop,
  Card,
  Container,
  Section,
  SectionHeading,
} from "@/features/marketing/components/ui"
import { SUPPORT_EMAIL } from "@/features/marketing/marketing"
import { ContactForm } from "./contact-form"

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Questions, feedback or a bug to report? Write to the Vespor team.",
  alternates: { canonical: "/contact" },
}

export default function ContactPage() {
  return (
    <Section className="relative isolate overflow-hidden pt-12 sm:pt-16">
      <Backdrop className="opacity-70" fade />
      <Container className="max-w-5xl">
        <SectionHeading
          as="h1"
          eyebrow="Contact"
          title="Say hello."
          lead="Questions, feedback, a feature you wish Vespor had, or a bug you found. We read everything."
        />
        <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="space-y-4">
            <Card>
              <Mail className="h-7 w-7 text-m-mint-deep" aria-hidden />
              <h2 className="mt-3 text-lg font-black text-m-ink">Email</h2>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="mt-1 inline-block font-extrabold text-m-mint-deep underline underline-offset-4"
              >
                {SUPPORT_EMAIL}
              </a>
            </Card>
            <Card>
              <h2 className="text-lg font-black text-m-ink">
                Need help with the app?
              </h2>
              <p className="mt-1 text-m-ink-muted">
                The{" "}
                <Link
                  href="/faq"
                  className="font-bold text-m-mint-deep underline underline-offset-4"
                >
                  FAQ
                </Link>{" "}
                and{" "}
                <Link
                  href="/support"
                  className="font-bold text-m-mint-deep underline underline-offset-4"
                >
                  support page
                </Link>{" "}
                answer the common questions.
              </p>
            </Card>
          </div>
          <Card className="p-8">
            <ContactForm />
          </Card>
        </div>
      </Container>
    </Section>
  )
}
