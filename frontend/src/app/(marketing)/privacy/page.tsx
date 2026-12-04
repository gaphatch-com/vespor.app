import type { Metadata } from "next"
import {
  LegalLayout,
  LegalSection,
  SUPPORT_EMAIL,
} from "@/components/legal/legal-layout"

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy Policy",
  description:
    "How Vespor collects, uses, and protects your data — plainly explained.",
}

export default function PrivacyPage() {
  return (
    <LegalLayout kicker="Legal" title="Privacy policy">
      <LegalSection n={1} title="Who we are">
        <p>
          Vespor (“Vespor”, “we”, “us”) is an academic productivity app for
          college students. This policy explains what we collect, why, and the
          choices you have. It applies to vespor.app and the Vespor mobile apps.
        </p>
      </LegalSection>

      <LegalSection n={2} title="Information we collect">
        <ul>
          <li>
            Account information: your name, email address, and (if you sign in
            with Google) your Google profile basics. Authentication is handled
            by our provider, Clerk.
          </li>
          <li>
            Content you create: subjects, notes, files you upload, tasks,
            attendance records, and anything you save to your library. This is
            yours — we store it so the app works.
          </li>
          <li>
            Usage and device data: pages viewed, features used, approximate
            region, browser and device type, and diagnostic logs. We use this to
            keep the product reliable and to improve it.
          </li>
          <li>
            Payment information: if you subscribe to Student Pro, payments are
            processed by our payment partners (Stripe and Razorpay). We do not
            store your full card details.
          </li>
        </ul>
      </LegalSection>

      <LegalSection n={3} title="How we use your information">
        <ul>
          <li>
            To provide and operate the app — your notes, attendance, AI tools,
            and community library.
          </li>
          <li>
            To generate AI study tools (flashcards, quizzes, explainers) from
            content you choose to send to our AI provider.
          </li>
          <li>To process subscriptions, prevent abuse, and provide support.</li>
          <li>
            To understand how the product is used and make it better. We do not
            sell your personal data.
          </li>
        </ul>
      </LegalSection>

      <LegalSection n={4} title="Third-party services we rely on">
        <p>
          We use a small set of trusted processors to run Vespor: Clerk
          (authentication), Supabase (database and file storage), DeepSeek (AI
          generation), Stripe and Razorpay (payments), Resend (email), and
          Google Analytics, PostHog, and Sentry (website analytics, product
          analytics, and error monitoring). Each processes data only to provide
          their service to us. Google Analytics measures visits to public
          Vespor pages.
        </p>
        <p>
          When you use an AI feature, the specific content you generate from is
          sent to our AI provider to produce the result. We don’t use your
          private content to train third-party models.
        </p>
      </LegalSection>

      <LegalSection n={5} title="Data storage and security">
        <p>
          Your data is stored on managed cloud infrastructure with encryption in
          transit (HTTPS) and access controls that scope every request to your
          own account. We take reasonable technical and organizational measures
          to protect it, though no system can be perfectly secure.
        </p>
      </LegalSection>

      <LegalSection n={6} title="Your rights and choices">
        <p>
          You can access and edit most of your information directly in the app.
          You can request a copy of your data or ask us to delete your account
          and associated content by emailing{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
        <p>
          Depending on where you live (including under India’s Digital Personal
          Data Protection Act), you may have additional rights over your
          personal data. We honour valid requests.
        </p>
      </LegalSection>

      <LegalSection n={7} title="Data retention">
        <p>
          We keep your data for as long as your account is active. When you
          delete your account, we remove your personal content within a
          reasonable period, except where we must retain limited records for
          legal, security, or billing reasons.
        </p>
      </LegalSection>

      <LegalSection n={8} title="Students and age">
        <p>
          Vespor is built for college students. If you are below the age of
          digital consent in your country, please use Vespor only with the
          involvement of a parent or guardian. If you believe a minor has
          provided us personal data without appropriate consent, contact us and
          we will address it.
        </p>
      </LegalSection>

      <LegalSection n={9} title="Changes to this policy">
        <p>
          We may update this policy as the product evolves. We’ll change the
          “last updated” date above and, for material changes, notify you in the
          app or by email.
        </p>
      </LegalSection>

      <LegalSection n={10} title="Contact">
        <p>
          Questions about privacy? Email us at{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> and
          we&rsquo;ll help.
        </p>
      </LegalSection>
    </LegalLayout>
  )
}
