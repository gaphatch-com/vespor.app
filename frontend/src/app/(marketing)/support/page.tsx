import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, Mail, ShieldCheck, HelpCircle } from "lucide-react"
import { Container, Section } from "@/features/marketing/components/ui"
import { PublicPageHeading } from "@/features/marketing/components/public-page-heading"
import { Reveal } from "@/features/marketing/components/motion"
import { SUPPORT_EMAIL } from "@/features/marketing/marketing"

export const metadata: Metadata = {
  title: "Support",
  description:
    "Get help with Vespor: email support, answers to common questions, and your privacy and data choices.",
  alternates: { canonical: "/support" },
}

export default function SupportPage() {
  return (
    <Section className="public-detail-page pt-12 sm:pt-16">
      <Container>
        <PublicPageHeading
          label="Support"
          title={
            <>
              Talk to
              <br />
              the people building it.
            </>
          }
          description="Questions about your account, attendance or data? Send us a message and we'll help."
        />
        <div className="mt-10 grid gap-7 lg:grid-cols-[1.2fr_0.8fr]">
          <Reveal className="public-ink-panel flex flex-col justify-between rounded-xl border border-m-line p-7 sm:p-10">
            <div>
              <Mail className="mb-9 h-6 w-6 text-m-mint-deep" aria-hidden />
              <h2 className="text-3xl sm:text-4xl">Email us directly.</h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-m-ink-muted">
                A real person reads every message. We&rsquo;ll reply as soon as
                we can.
              </p>
            </div>
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=Vespor%20support`}
              className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-m-line pt-6 text-xl sm:text-2xl"
            >
              {SUPPORT_EMAIL}
              <ArrowUpRight className="h-6 w-6" aria-hidden />
            </a>
          </Reveal>
          <Reveal
            delay={0.06}
            className="rounded-xl border border-m-line bg-m-surface p-7 sm:p-9"
          >
            <h2 className="text-2xl">
              Help us understand
              <br />
              what happened.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-m-ink-muted">
              If you&rsquo;re reporting a problem, include:
            </p>
            <ol className="mt-6 divide-y divide-m-line">
              {[
                "The email address on your Vespor account",
                "Your phone model and whether you use iPhone or Android",
                "What you expected, and what happened instead",
              ].map((item, index) => (
                <li
                  key={item}
                  className="flex gap-4 py-4 text-sm leading-relaxed"
                >
                  <span className="font-mono text-xs text-m-ink-muted">
                    0{index + 1}
                  </span>
                  {item}
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
        <div className="mt-7 grid gap-7 md:grid-cols-2">
          {[
            {
              href: "/faq",
              icon: HelpCircle,
              title: "Common questions",
              body: "Attendance calculations, grading scales, plans and launch details.",
              label: "Read the FAQ",
            },
            {
              href: "/privacy",
              icon: ShieldCheck,
              title: "Your privacy and data",
              body: "For a copy of your data or account deletion, email us. Read how we handle your information.",
              label: "Privacy policy",
            },
          ].map((item) => (
            <Reveal key={item.href}>
              <Link
                href={item.href}
                className="group flex h-full flex-col border-y border-m-line p-6 sm:p-8"
              >
                <item.icon
                  className="mb-5 h-5 w-5 text-m-mint-deep"
                  aria-hidden
                />
                <h2 className="text-2xl">{item.title}</h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-m-ink-muted">
                  {item.body}
                </p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-m-mint-deep">
                  {item.label}
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  )
}
