import type { Metadata } from "next"
import Link from "next/link"
import { Reveal } from "@/features/marketing/components/motion"
import { Container } from "@/features/marketing/components/ui"
import { WaitlistDetails } from "@/features/marketing/components/waitlist-details"
import {
  LAUNCH_STAGE,
  STORE_LINKS,
  WAITLIST_CONFIRMATION,
} from "@/features/marketing/marketing"
import { WaitlistForm } from "@/features/marketing/components/waitlist-form"

export const metadata: Metadata = {
  title: "Join the waitlist",
  description: "Join the waitlist for Vespor on iPhone and Android.",
  alternates: { canonical: "/waitlist" },
}

export default async function WaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{ joined?: string }>
}) {
  const joined = (await searchParams).joined === "1"
  const downloads = [
    { href: STORE_LINKS.ios, label: "App Store" },
    { href: STORE_LINKS.android, label: "Google Play" },
  ].filter(({ href }) => Boolean(href))
  const canDownload = LAUNCH_STAGE === "live" && downloads.length > 0

  return (
    <section className="waitlist-stage relative isolate grid min-h-[calc(100svh-4rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] place-items-center overflow-hidden py-10 sm:py-16">
      <Container className="relative max-w-lg text-center">
        <Reveal
          y={24}
          className="rounded-[26px] border border-white/80 bg-white/75 p-6 shadow-[0_24px_70px_-30px_rgba(41,61,91,0.48)] backdrop-blur-xl sm:p-10"
        >
          <h1 className="text-balance text-4xl text-m-ink sm:text-5xl">
            {canDownload
              ? "Download Vespor"
              : joined
                ? WAITLIST_CONFIRMATION.title
                : "Join the waitlist"}
          </h1>
          <p className="mt-4 text-m-ink-muted">
            {canDownload ? (
              "Choose your app store."
            ) : joined ? (
              WAITLIST_CONFIRMATION.description
            ) : (
              <>
                Get early access to Vespor.app
                <br />
                The platform built for students
              </>
            )}
          </p>
          {canDownload ? (
            <div
              id="download"
              className="mt-6 flex scroll-mt-24 flex-wrap justify-center gap-3"
            >
              {downloads.map(({ href, label }) => (
                <a
                  key={label}
                  href={href}
                  className="inline-flex min-h-12 items-center rounded-full bg-black px-5 font-semibold text-white"
                >
                  {label}
                </a>
              ))}
            </div>
          ) : joined ? (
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
