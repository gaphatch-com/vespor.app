import type { Metadata } from "next"
import Link from "next/link"
import { Backdrop, Container, Section, SectionHeading } from "@/features/marketing/components/ui"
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
    <Section className="relative isolate overflow-hidden pt-12 sm:pt-16">
      <Backdrop className="opacity-70" fade />
      {/* Static, first-party content only: safe to inline as JSON-LD. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Container className="max-w-3xl">
        <SectionHeading eyebrow="FAQ" title="Questions, answered" />
        <nav aria-label="Topics" className="mt-8 flex flex-wrap justify-center gap-2">
          {FAQ.map((g) => (
            <a
              key={g.id}
              href={`#${g.id}`}
              className="rounded-full border border-m-line bg-m-surface px-4 py-2 text-sm font-bold text-m-ink hover:border-m-mint"
            >
              {g.title}
            </a>
          ))}
        </nav>
        <div className="mt-12 space-y-12">
          {FAQ.map((g) => (
            <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className="scroll-mt-20">
              <h2 id={`${g.id}-title`} className="mb-4 text-2xl font-black text-m-ink">
                {g.title}
              </h2>
              <FaqList items={g.items} />
            </section>
          ))}
        </div>
        <p className="mt-12 text-center text-m-ink-muted">
          Still stuck?{" "}
          <Link href="/support" className="font-bold text-m-mint-deep underline underline-offset-4">
            Get help
          </Link>
          .
        </p>
      </Container>
    </Section>
  )
}
