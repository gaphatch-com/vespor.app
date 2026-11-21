import type { Metadata } from "next"
import Link from "next/link"
import { Reveal } from "@/features/marketing/components/motion"
import { Container } from "@/features/marketing/components/ui"
import { WaitlistDetails } from "@/features/marketing/components/waitlist-details"
import { WaitlistForm } from "@/features/marketing/components/waitlist-form"

export const metadata: Metadata = {
  title: "Join the waitlist",
  description: "Join the waitlist for Vespor on iPhone and Android.",
  alternates: { canonical: "/waitlist" },
}

export default function WaitlistPage({
  searchParams,
}: {
  searchParams: { joined?: string }
}) {
  const joined = Boolean(searchParams.joined)

  return (
    <section className="waitlist-stage relative isolate grid min-h-[calc(100svh-4rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] place-items-center overflow-hidden py-10 sm:py-16">
      <Container className="relative max-w-lg text-center">
        <Reveal
          y={24}
          className="rounded-[26px] border border-white/80 bg-white/75 p-6 shadow-[0_24px_70px_-30px_rgba(41,61,91,0.48)] backdrop-blur-xl sm:p-10"
        >
          <h1 className="text-balance text-4xl text-m-ink sm:text-5xl">
            {joined ? "You’re on the list." : "Join the waitlist"}
          </h1>
          <p className="mt-4 text-m-ink-muted">
            {joined ? (
              "We’ll email you when your Vespor invite is ready."
            ) : (
              <>
                Get early access to Vespor.app
                <br />
                The platform built for students
              </>
            )}
          </p>
          {joined ? (
            <Link
              href="/"
              className="mt-6 inline-block text-sm underline underline-offset-4"
            >
              Back to Vespor
            </Link>
          ) : (
            <>
              <div className="mt-8 text-left">
                <WaitlistForm location="waitlist" />
              </div>
              <WaitlistDetails />
            </>
          )}
        </Reveal>
      </Container>
    </section>
  )
}
