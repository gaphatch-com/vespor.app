import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  LockKeyhole,
} from "lucide-react"
import { Mascot } from "@/components/brand/mascot"
import { Container } from "@/features/marketing/components/ui"
import { Reveal, Float } from "@/features/marketing/components/motion"
import { WidgetImage } from "@/features/marketing/components/widget-image"
import { WaitlistForm } from "@/features/marketing/components/waitlist-form"
import { SITE_MODE } from "@/features/marketing/marketing"

export const metadata: Metadata = {
  title: "Join the waitlist",
  description:
    "A little less semester chaos. Join the Vespor waitlist for your invite to the iPhone and Android app.",
  alternates: { canonical: "/waitlist" },
}

export default function WaitlistPage({
  searchParams,
}: {
  searchParams: { joined?: string }
}) {
  const joined = Boolean(searchParams.joined)
  return (
    <section className="waitlist-page py-8 sm:py-14">
      <Container>
        <Link
          href="/"
          className="mb-7 inline-flex items-center gap-2 text-xs font-medium text-m-ink-muted transition-colors hover:text-m-mint-deep"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back to Vespor
        </Link>
        <div className="waitlist-spread grid overflow-hidden border border-m-line lg:grid-cols-[1fr_0.95fr]">
          <div className="waitlist-editorial relative order-2 flex lg:order-1 flex-col justify-between overflow-hidden p-7 sm:p-12">
            <div className="relative z-10">
              <div className="flex items-center justify-between border-b border-m-line pb-6">
                <Mascot size={34} />
                <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
                  Vespor / Early access
                </span>
              </div>
              <h2 className="mt-10 text-5xl leading-[1.02] sm:mt-12 sm:text-6xl">
                Your semester.
                <br />
                <span className="waitlist-serif">
                  In one
                  <br />
                  place.
                </span>
              </h2>
              <p className="mt-6 max-w-xs text-sm leading-relaxed text-m-ink-muted">
                Attendance, classes, tasks and study material in one place.
                Built for college students.
              </p>
            </div>
            {SITE_MODE === "full" ? (
              <div className="relative z-10 mt-10 grid grid-cols-[1fr_auto] items-end gap-5">
                <div className="border-l border-m-line pl-4">
                  <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-m-ink-muted">
                    Your day, at a glance
                  </p>
                  <p className="mt-2 max-w-36 text-sm leading-relaxed">
                    Classes. Deadlines.
                    <br />
                    Attendance.
                  </p>
                </div>
                <Float distance={4} duration={8}>
                  <WidgetImage name="next-small" className="w-36 sm:w-40" />
                </Float>
              </div>
            ) : (
              <p className="relative z-10 mt-12 border-l border-m-line pl-4 font-mono text-xs uppercase tracking-wider">
                Made for college life.
              </p>
            )}
            <div className="waitlist-orbit" aria-hidden />
          </div>
          <Reveal className="waitlist-signup order-1 flex flex-col lg:order-2 justify-center bg-m-surface p-7 sm:p-12">
            {joined ? (
              <>
                <CheckCircle2
                  className="mb-7 h-10 w-10 text-m-mint-deep"
                  aria-hidden
                />
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-m-mint-deep">
                  You&rsquo;re on the list
                </p>
                <h1 className="mt-4 text-4xl leading-tight sm:text-5xl">
                  We&rsquo;ll be
                  <br />
                  in touch.
                </h1>
                <p className="mt-5 max-w-sm text-sm leading-relaxed text-m-ink-muted">
                  We&rsquo;ll email you when Vespor opens for you. Keep an eye
                  on your inbox for your invitation.
                </p>
                <Link
                  href="/"
                  className="mt-8 inline-flex items-center gap-2 self-start border-b border-m-mint pb-1 text-sm font-semibold text-m-mint-deep"
                >
                  Back to Vespor{" "}
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </Link>
              </>
            ) : (
              <>
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-m-mint-deep">
                  <span className="h-1.5 w-1.5 rounded-full bg-m-mint" /> Early
                  access
                </p>
                <h1 className="mt-4 text-4xl leading-tight sm:text-5xl">
                  Your invitation
                  <br />
                  to Vespor.
                </h1>
                <p className="mt-5 max-w-sm text-sm leading-relaxed text-m-ink-muted">
                  Vespor is invite-only while we test it with students. Leave
                  your email and we&rsquo;ll let you know when your invite is
                  ready.
                </p>
                <div className="my-8">
                  <WaitlistForm location="waitlist" />
                </div>
                <p className="flex items-start gap-2 text-xs leading-relaxed text-m-ink-muted">
                  <LockKeyhole
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden
                  />
                  <span>
                    For your invite and launch news.
                    <br />
                    <Link
                      href="/privacy"
                      className="underline underline-offset-4 hover:text-m-ink"
                    >
                      Read our privacy policy
                    </Link>
                  </span>
                </p>
                <div className="mt-9 border-t border-m-line pt-6">
                  <ul className="space-y-3 text-xs text-m-ink-muted">
                    {[
                      "An invite when Vespor opens for you",
                      "Launch news for iPhone and Android",
                      "Free to start when you join",
                    ].map((perk) => (
                      <li key={perk} className="flex items-center gap-2">
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-m-mint-deep"
                          aria-hidden
                        />
                        {perk}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </Reveal>
        </div>
        <p className="mt-6 text-center font-mono text-[9px] uppercase tracking-[0.17em] text-m-ink-muted">
          Vespor for iPhone and Android.
        </p>
      </Container>
    </section>
  )
}
