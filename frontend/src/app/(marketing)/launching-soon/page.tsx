import type { Metadata } from "next"
import Link from "next/link"
import { Mascot } from "@/components/brand/mascot"
import { Backdrop, Container, Section } from "@/features/marketing/components/ui"
import { WaitlistForm } from "@/features/marketing/components/waitlist-form"

export const metadata: Metadata = {
  title: "Invite-only for now",
  description: "Vespor is invite-only while we test it with students. Join the waitlist for your invite.",
  robots: { index: false },
}

/** Where signed-in accounts without an invite land (the launch gate), and
 *  where old links into the retired web app now point. */
export default function LaunchingSoonPage() {
  return (
    <Section className="relative isolate overflow-hidden pt-12 sm:pt-20">
      <Backdrop className="opacity-70" />
      <Container className="max-w-xl text-center">
        <Mascot pose="thinking" size={110} className="mx-auto" />
        <h1 className="mt-4 text-4xl font-black tracking-tight text-m-ink text-balance">
          Vespor is invite-only right now.
        </h1>
        <p className="mt-4 text-lg text-m-ink-muted">
          Vespor now lives on iPhone and Android. We&rsquo;re letting students in a college at a time. Join the
          waitlist and we&rsquo;ll email your invite.
        </p>
        <div className="mt-8 rounded-3xl border border-m-line bg-m-surface p-6 text-left">
          <WaitlistForm compact location="launching-soon" />
        </div>
        <p className="mt-6 text-m-ink-muted">
          Already invited? Open the Vespor app on your phone and sign in there.{" "}
          <Link href="/support" className="font-bold text-m-mint-deep underline underline-offset-4">
            Need help?
          </Link>
        </p>
      </Container>
    </Section>
  )
}
