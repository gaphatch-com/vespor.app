import type { Metadata } from "next"
import Link from "next/link"
import { Mascot } from "@/components/brand/mascot"
import { AccountStatus } from "@/features/marketing/components/account-status"
import { Backdrop, Container, Section } from "@/features/marketing/components/ui"
import { WaitlistForm } from "@/features/marketing/components/waitlist-form"

export const metadata: Metadata = {
  title: "Invite-only for now",
  description: "Vespor is invite-only while we test it with students. Join the waitlist for your invite.",
  robots: { index: false },
}

/** Where new accounts land (the launch gate keeps them here until they're
 *  let in), and where old links into the retired web app now point. */
export default function LaunchingSoonPage({ searchParams }: { searchParams: { joined?: string } }) {
  if (searchParams.joined) {
    return (
      <Section className="relative isolate overflow-hidden pt-12 sm:pt-20">
        <Backdrop className="opacity-70" fade />
        <Container className="max-w-xl text-center">
          <Mascot pose="celebrating" size={120} className="mx-auto" />
          <h1 className="mt-4 text-4xl font-black tracking-tight text-m-ink text-balance sm:text-5xl">
            You&rsquo;re on the list.
          </h1>
          <p className="mt-4 text-lg text-m-ink-muted">
            Your spot is saved. We&rsquo;ll email you the moment Vespor opens, and you&rsquo;ll sign in to the app
            with this same account.
          </p>
          <AccountStatus />
        </Container>
      </Section>
    )
  }

  return (
    <Section className="relative isolate overflow-hidden pt-12 sm:pt-20">
      <Backdrop className="opacity-70" fade />
      <Container className="max-w-xl text-center">
        <Mascot pose="thinking" size={110} className="mx-auto" />
        <h1 className="mt-4 text-4xl font-black tracking-tight text-m-ink text-balance">
          Vespor is invite-only right now.
        </h1>
        <p className="mt-4 text-lg text-m-ink-muted">
          Vespor now lives on iPhone and Android. We&rsquo;re letting students in a few at a time. Join the waitlist
          and we&rsquo;ll email your invite.
        </p>
        <div className="mx-auto mt-8 max-w-md text-left">
          <WaitlistForm location="launching-soon" />
        </div>
        <AccountStatus />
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
