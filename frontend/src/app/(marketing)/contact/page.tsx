import { Reveal } from "@/features/marketing/components/motion"
import type { Metadata } from "next"
import Link from "next/link"
import { Mail } from "lucide-react"
import { Card, Container, Section } from "@/features/marketing/components/ui"
import { PublicPageHeading } from "@/features/marketing/components/public-page-heading"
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
    <Section className="public-detail-page pt-12 sm:pt-16">
      <Container className="max-w-5xl">
        <PublicPageHeading
          label="Contact"
          title="Say hello."
          description="Questions, feedback, a feature you wish Vespor had, or a bug you found. We read everything."
        />
        <Reveal y={24} className="mt-2 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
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
          <Card className="p-5 sm:p-8">
            <ContactForm />
          </Card>
        </Reveal>
      </Container>
    </Section>
  )
}
