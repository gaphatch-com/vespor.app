import type { Metadata } from "next"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"

export const metadata: Metadata = {
  title: "Terms of Service · Vespor",
  description: "The terms that govern your use of Vespor.",
}

const LAST_UPDATED = "July 14, 2026"

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "1. Agreement to terms",
    body: [
      "By creating a Vespor account or using the app, you agree to these Terms of Service. If you don’t agree, please don’t use Vespor.",
    ],
  },
  {
    heading: "2. Who can use Vespor",
    body: [
      "Vespor is intended for students. You must be able to form a binding contract in your country, or have a parent or guardian’s consent, to use it. You’re responsible for keeping your account credentials secure.",
    ],
  },
  {
    heading: "3. Your account",
    body: [
      "You’re responsible for the activity on your account and for the accuracy of the information you provide. Tell us promptly at hello@vespor.app if you suspect unauthorized access.",
    ],
  },
  {
    heading: "4. Acceptable use",
    body: [
      "Don’t use Vespor to break the law, infringe others’ rights, upload malware, scrape or overload the service, or share content you don’t have the right to share. Don’t use it to cheat where your institution prohibits it — Vespor is a study aid, not a substitute for your own academic integrity.",
    ],
  },
  {
    heading: "5. Your content",
    body: [
      "You own the notes, files, and other content you create. You grant us a limited licence to store, process, and display that content solely to operate the app for you (for example, to run search, generate AI study tools, or sync across your devices).",
      "If you upload to the community library, you grant other Vespor users a licence to view and study from that content, and you confirm you have the right to share it.",
    ],
  },
  {
    heading: "6. AI features",
    body: [
      "Vespor’s AI tools generate flashcards, quizzes, and explanations from your content. AI can be wrong or incomplete — always verify important information against your course material. AI output is provided “as is” and is not a substitute for your own study or professional advice.",
    ],
  },
  {
    heading: "7. Subscriptions and billing",
    body: [
      "Vespor offers a free plan and a paid Student Pro plan (₹99/month or ₹799/year). Paid plans renew automatically until cancelled. You can cancel anytime and keep Pro until the end of the current period. Fees are non-refundable except where required by law. Prices may change with notice.",
    ],
  },
  {
    heading: "8. Community guidelines",
    body: [
      "Content shared in the community library must be accurate, respectful, and lawful, and must not violate your institution’s rules or anyone’s intellectual property. We may remove content or restrict accounts that breach these guidelines.",
    ],
  },
  {
    heading: "9. Termination",
    body: [
      "You can stop using Vespor and delete your account at any time. We may suspend or terminate access if you breach these terms or use the service in a way that harms Vespor or its users.",
    ],
  },
  {
    heading: "10. Disclaimers and liability",
    body: [
      "Vespor is provided “as is” without warranties of any kind. To the maximum extent permitted by law, we are not liable for indirect or consequential losses, or for lost data, arising from your use of the service. Nothing in these terms limits liability that cannot be limited by law.",
    ],
  },
  {
    heading: "11. Governing law",
    body: [
      "These terms are governed by the laws of India, and disputes are subject to the courts with jurisdiction there, unless local law requires otherwise.",
    ],
  },
  {
    heading: "12. Changes",
    body: [
      "We may update these terms as Vespor evolves. We’ll update the date above and, for material changes, give you notice. Continuing to use Vespor after changes means you accept them.",
    ],
  },
  {
    heading: "13. Contact",
    body: ["Questions about these terms? Email hello@vespor.app."],
  },
]

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-secondary">
          Legal
        </span>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          Terms of service
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Last updated {LAST_UPDATED}
        </p>

        <div className="mt-10 flex flex-col gap-8">
          {sections.map((s) => (
            <section key={s.heading}>
              <h2 className="font-display text-lg font-bold tracking-tight">
                {s.heading}
              </h2>
              <div className="mt-2 flex flex-col gap-2.5">
                {s.body.map((p, i) => (
                  <p key={i} className="text-sm leading-relaxed text-muted-foreground">
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
