import { Reveal } from "@/features/marketing/components/motion"
import { Check } from "lucide-react"
import {
  Container,
  PrimaryCta,
  Section,
} from "@/features/marketing/components/ui"
import { PublicPageHeading } from "@/features/marketing/components/public-page-heading"
import { PRO_PRICE } from "@/features/marketing/marketing"
import { filesAndAiEnabled } from "@/lib/beta-scope"

export function HomePricing() {
  return (
    <section id="pricing" className="scroll-mt-24">
      <Section className="pb-12 pt-12 sm:pt-16">
        <Container>
          <PublicPageHeading as="h2" title="Pricing" />
          <div className="mx-auto max-w-4xl">
            <div className="grid gap-2 rounded-[30px] border border-m-line bg-m-surface p-2 min-[360px]:grid-cols-2 sm:p-3">
              {[
                {
                  name: "Free",
                  price: "\u20b90",
                  items: [
                    "Attendance, timetable, tasks and CGPA",
                    ...(filesAndAiEnabled()
                      ? [
                          "Up to 5 subjects and 1 GB storage",
                          "3 AI generations each day",
                        ]
                      : ["Up to 5 subjects"]),
                  ],
                  pro: false,
                },
                {
                  name: "Student Pro",
                  price: PRO_PRICE,
                  items: [
                    "Everything in Free",
                    ...(filesAndAiEnabled()
                      ? [
                          "Unlimited subjects and AI generations",
                          "10 GB storage and an exam study plan",
                        ]
                      : ["Unlimited subjects"]),
                  ],
                  pro: true,
                },
              ].map((plan) => (
                <Reveal key={plan.name} y={28} delay={plan.pro ? 0.08 : 0}>
                  <article
                    className={
                      plan.pro
                        ? "flex h-full min-w-0 flex-col rounded-[22px] bg-white p-3 shadow-sm sm:p-8"
                        : "flex h-full min-w-0 flex-col rounded-[22px] p-3 sm:p-8"
                    }
                  >
                    <span
                      aria-hidden="true"
                      className={
                        plan.pro
                          ? "mb-3 block size-8 rounded-xl bg-gradient-to-br from-[#f6dca8] via-[#e9d7f6] to-[#a5bffc] sm:mb-5"
                          : "mb-3 grid size-8 sm:mb-5 place-items-center rounded-xl bg-m-ink after:size-2 after:rounded-full after:bg-white"
                      }
                    />
                    <h3 className="text-lg sm:text-2xl">{plan.name}</h3>
                    <p className="mb-4 mt-2 flex min-h-9 flex-wrap items-baseline gap-x-1 text-3xl font-semibold leading-none tracking-tight sm:mb-6 sm:mt-4 sm:text-6xl">
                      {plan.price}
                      {plan.pro && (
                        <span className="text-xs font-normal tracking-normal text-m-ink-muted sm:ml-1 sm:text-sm">
                          / month
                        </span>
                      )}
                    </p>
                    <ul className="space-y-2.5 border-t border-m-line pt-4 sm:space-y-3 sm:pt-6">
                      {plan.items.map((item) => (
                        <li
                          key={item}
                          className="flex gap-1.5 text-xs sm:gap-3 sm:text-sm"
                        >
                          <Check
                            className="mt-0.5 h-3 w-3 shrink-0 text-m-mint-deep sm:h-4 sm:w-4"
                            aria-hidden
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                    {plan.pro && (
                      <p className="mt-auto pt-4 text-xs text-m-ink-muted">
                        Available after launch
                      </p>
                    )}
                  </article>
                </Reveal>
              ))}
            </div>
            <div className="mt-6 text-center">
              <PrimaryCta className="rounded-full" label="Get started" />
            </div>
          </div>
        </Container>
      </Section>
    </section>
  )
}
