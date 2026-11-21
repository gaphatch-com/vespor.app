import { Reveal } from "@/features/marketing/components/motion"
import type { Metadata } from "next"
import Link from "next/link"
import { Container, Section } from "@/features/marketing/components/ui"
import { PublicPageHeading } from "@/features/marketing/components/public-page-heading"
import { ArrowUpRight } from "lucide-react"
import { FAQ, FaqList } from "@/features/marketing/faq"

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "How Vespor counts attendance, what the bunk margin means, your data and privacy, Free vs Pro, grading scales and when the apps launch.",
  alternates: { canonical: "/faq" },
}

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.flatMap((g) =>
    g.items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    }))
  ),
}

export default function FaqPage() {
  return (
    <Section className="public-detail-page pt-12 sm:pt-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Container>
        <PublicPageHeading
          label="FAQ"
          title={
            <>
              Questions
              <br />
              and answers.
            </>
          }
          description="How attendance works, what each plan includes, and what happens to your data."
        />
        <div className="mt-4 grid gap-10 lg:grid-cols-[0.6fr_1.4fr] lg:gap-20">
          <aside>
            <nav aria-label="FAQ topics" className="lg:sticky lg:top-24">
              <p className="mb-4 text-xs uppercase tracking-wider text-m-ink-muted">
                Browse topics
              </p>
              <div className="flex flex-wrap gap-2 lg:flex-col lg:gap-0">
                {FAQ.map((group) => (
                  <a
                    key={group.id}
                    href={`#${group.id}`}
                    className="border-b border-m-line px-1 py-3 text-sm text-m-ink-muted transition-colors hover:text-m-mint-deep"
                  >
                    {group.title}
                  </a>
                ))}
              </div>
              <div className="mt-8 hidden border-t border-m-line pt-6 lg:block">
                <p className="text-sm text-m-ink-muted">Need a hand?</p>
                <Link
                  href="/support"
                  className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-m-mint-deep"
                >
                  Contact support{" "}
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </nav>
          </aside>
          <div className="space-y-12">
            {FAQ.map((group) => (
              <Reveal key={group.id} y={22}>
                <section
                  id={group.id}
                  aria-labelledby={`${group.id}-title`}
                  className="scroll-mt-24"
                >
                  <h2 id={`${group.id}-title`} className="mb-5 text-2xl">
                    {group.title}
                  </h2>
                  <div className="public-faq">
                    <FaqList items={group.items} />
                  </div>
                </section>
              </Reveal>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-5 border-t border-m-line pt-8">
          <p className="text-sm text-m-ink-muted">
            Can&rsquo;t find your answer?
          </p>
          <Link
            href="/support"
            className="inline-flex items-center gap-2 font-medium text-m-mint-deep"
          >
            Get in touch <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </Container>
    </Section>
  )
}
