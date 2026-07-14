import type { Metadata } from "next"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"

export const metadata: Metadata = {
  title: "Privacy Policy · Vespor",
  description:
    "How Vespor collects, uses, and protects your data — plainly explained.",
}

const LAST_UPDATED = "July 14, 2026"

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "1. Who we are",
    body: [
      "Vespor (“Vespor”, “we”, “us”) is an academic productivity app for college students. This policy explains what we collect, why, and the choices you have. It applies to vespor.app and the Vespor mobile apps.",
    ],
  },
  {
    heading: "2. Information we collect",
    body: [
      "Account information: your name, email address, and (if you sign in with Google) your Google profile basics. Authentication is handled by our provider, Clerk.",
      "Content you create: subjects, notes, files you upload, tasks, attendance records, and anything you save to your library. This is yours — we store it so the app works.",
      "Usage and device data: pages viewed, features used, approximate region, browser and device type, and diagnostic logs. We use this to keep the product reliable and to improve it.",
      "Payment information: if you subscribe to Student Pro, payments are processed by our payment partners (Stripe and Razorpay). We do not store your full card details.",
    ],
  },
  {
    heading: "3. How we use your information",
    body: [
      "To provide and operate the app — your notes, attendance, AI tools, and community library.",
      "To generate AI study tools (flashcards, quizzes, explainers) from content you choose to send to our AI provider.",
      "To process subscriptions, prevent abuse, and provide support.",
      "To understand how the product is used and make it better. We do not sell your personal data.",
    ],
  },
  {
    heading: "4. Third-party services we rely on",
    body: [
      "We use a small set of trusted processors to run Vespor: Clerk (authentication), Supabase (database and file storage), Groq (AI generation), Stripe and Razorpay (payments), Resend (email), and PostHog and Sentry (product analytics and error monitoring). Each processes data only to provide their service to us.",
      "When you use an AI feature, the specific content you generate from is sent to our AI provider to produce the result. We don’t use your private content to train third-party models.",
    ],
  },
  {
    heading: "5. Data storage and security",
    body: [
      "Your data is stored on managed cloud infrastructure with encryption in transit (HTTPS) and access controls that scope every request to your own account. We take reasonable technical and organizational measures to protect it, though no system can be perfectly secure.",
    ],
  },
  {
    heading: "6. Your rights and choices",
    body: [
      "You can access and edit most of your information directly in the app. You can request a copy of your data or ask us to delete your account and associated content by emailing hello@vespor.app.",
      "Depending on where you live (including under India’s Digital Personal Data Protection Act), you may have additional rights over your personal data. We honour valid requests.",
    ],
  },
  {
    heading: "7. Data retention",
    body: [
      "We keep your data for as long as your account is active. When you delete your account, we remove your personal content within a reasonable period, except where we must retain limited records for legal, security, or billing reasons.",
    ],
  },
  {
    heading: "8. Students and age",
    body: [
      "Vespor is built for college students. If you are below the age of digital consent in your country, please use Vespor only with the involvement of a parent or guardian. If you believe a minor has provided us personal data without appropriate consent, contact us and we will address it.",
    ],
  },
  {
    heading: "9. Changes to this policy",
    body: [
      "We may update this policy as the product evolves. We’ll change the “last updated” date above and, for material changes, notify you in the app or by email.",
    ],
  },
  {
    heading: "10. Contact",
    body: [
      "Questions about privacy? Email us at hello@vespor.app and we’ll help.",
    ],
  },
]

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-secondary">
          Legal
        </span>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          Privacy policy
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
