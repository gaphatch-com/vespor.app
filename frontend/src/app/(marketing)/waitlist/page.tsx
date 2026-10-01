import type { Metadata } from "next"
import { Check } from "lucide-react"
import { Mascot } from "@/components/brand/mascot"
import { Backdrop, Card, Container, Section } from "@/features/marketing/components/ui"
import { WaitlistForm } from "@/features/marketing/components/waitlist-form"

export const metadata: Metadata = {
  title: "Join the waitlist",
  description:
    "Vespor is invite-only while we test it with students. Join the waitlist and we'll email you when it opens for your college.",
  alternates: { canonical: "/waitlist" },
}

const PERKS = [
  "An invite as soon as Vespor opens for your college",
  "News about launch on iPhone and Android",
  "No spam. One email when it matters.",
]

export default function WaitlistPage() {
  return (
    <Section className="relative isolate overflow-hidden pt-12 sm:pt-16">
      <Backdrop className="opacity-70" />
      <Container className="max-w-2xl text-center">
        <Mascot pose="waving" size={110} className="mx-auto" />
        <h1 className="mt-4 text-4xl font-black tracking-tight text-m-ink text-balance sm:text-5xl">
          Get your invite.
        </h1>
        <p className="mt-4 text-lg text-m-ink-muted">
          Vespor is invite-only while we test it with students. Leave your email and we&rsquo;ll let you in as soon
          as it opens for your college.
        </p>
        <ul className="mx-auto mt-6 inline-flex flex-col gap-2 text-left">
          {PERKS.map((p) => (
            <li key={p} className="flex items-center gap-2 font-semibold text-m-ink">
              <Check className="h-5 w-5 shrink-0 text-m-mint-deep" aria-hidden /> {p}
            </li>
          ))}
        </ul>
        <Card className="mt-10 p-6 text-left sm:p-8">
          <WaitlistForm location="waitlist" />
        </Card>
        <p className="mt-4 text-sm text-m-ink-muted">
          We only use your email to send your invite and launch news. See the privacy policy.
        </p>
      </Container>
    </Section>
  )
}
