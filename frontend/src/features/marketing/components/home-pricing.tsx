import { Reveal } from "@/features/marketing/components/motion"
import { Check } from "lucide-react"
import {
  Container,
  PrimaryCta,
  Section,
} from "@/features/marketing/components/ui"
import { PublicPageHeading } from "@/features/marketing/components/public-page-heading"
import { PRO_PRICE } from "@/features/marketing/marketing"

export function HomePricing() {
  return (
    <section id="pricing" className="scroll-mt-24">
      <Section className="pb-12 pt-12 sm:pt-16">
        <Container>
          <PublicPageHeading as="h2" title="Pricing" />
          <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
            {[
              {
                name: "Free",
                price: "\u20b90",
                items: [
                  "Attendance, timetable, tasks and CGPA",
                  "Up to 5 subjects and 1 GB storage",
                  "3 AI generations each day",
                ],
                pro: false,
              },
              {
                name: "Student Pro",
                price: PRO_PRICE,
                items: [
                  "Everything in Free",
                  "Unlimited subjects and AI generations",
                  "10 GB storage and an exam study plan",
                ],
                pro: true,
              },
            ].map((plan) => (
              <Reveal key={plan.name} y={28} delay={plan.pro ? 0.08 : 0}>
                <article
                  className={
                    plan.pro
                      ? "public-ink-panel h-full rounded-xl border border-m-line p-7 sm:p-10"
                      : "h-full rounded-xl border border-m-line bg-m-surface p-7 sm:p-10"
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-2xl">{plan.name}</h3>
                    {plan.pro && (
                      <span className="text-xs text-m-ink-muted">
                        Available after launch
                      </span>
                    )}
                  </div>
                  <p className="my-6 text-5xl sm:text-6xl font-medium tracking-tight">
                    {plan.price}
                    {plan.pro && (
                      <span className="ml-2 text-sm font-normal tracking-normal text-m-ink-muted">
                        / month
                      </span>
                    )}
                  </p>
                  <ul className="space-y-3 border-t border-m-line pt-6">
                    {plan.items.map((item) => (
                      <li key={item} className="flex gap-3 text-sm">
                        <Check
                          className="h-4 w-4 shrink-0 text-m-mint-deep"
                          aria-hidden
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            ))}
          </div>
          <div className="mt-8 text-center">
            <PrimaryCta />
          </div>
        </Container>
      </Section>
    </section>
  )
}
