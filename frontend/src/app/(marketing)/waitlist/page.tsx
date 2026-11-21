import type { Metadata } from "next"
import Link from "next/link"
import { Reveal } from "@/features/marketing/components/motion"
import { Container } from "@/features/marketing/components/ui"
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
    <section className="grid min-h-[calc(100svh-4rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] place-items-center py-8 sm:block sm:min-h-0 sm:py-24">
      <Container className="max-w-lg text-center">
        <Reveal
          y={24}
          className="rounded-[20px] border border-m-line bg-m-surface p-6 sm:p-10"
        >
          <h1 className="text-balance text-4xl text-m-ink sm:text-5xl">
            {joined ? "You’re on the list." : "Join the waitlist"}
          </h1>
          <p className="mt-4 text-m-ink-muted">
            We’ll email you when your Vespor invite is ready.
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
              <Link
                href="/privacy"
                className="mt-5 inline-block text-xs text-m-ink-muted underline underline-offset-4"
              >
                Privacy policy
              </Link>
            </>
          )}
        </Reveal>
      </Container>
    </section>
  )
}
