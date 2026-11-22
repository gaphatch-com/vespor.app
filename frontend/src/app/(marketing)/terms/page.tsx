import type { Metadata } from "next"
import {
  LegalLayout,
  LegalSection,
  SUPPORT_EMAIL,
} from "@/components/legal/legal-layout"

export const metadata: Metadata = {
  alternates: { canonical: "/terms" },
  title: "Terms of Service",
  description: "The terms that govern your use of Vespor.",
}

export default function TermsPage() {
  return (
    <LegalLayout kicker="Legal" title="Terms of service">
      <LegalSection n={1} title="Agreement to terms">
        <p>
          By creating a Vespor account or using the app, you agree to these
          Terms of Service. If you don’t agree, please don’t use Vespor.
        </p>
      </LegalSection>

      <LegalSection n={2} title="Who can use Vespor">
        <p>
          Vespor is intended for students. You must be able to form a binding
          contract in your country, or have a parent or guardian’s consent,
          to use it. You’re responsible for keeping your account credentials
          secure.
        </p>
      </LegalSection>

      <LegalSection n={3} title="Your account">
        <p>
          You’re responsible for the activity on your account and for the
          accuracy of the information you provide. Tell us promptly at{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> if you
          suspect unauthorized access.
        </p>
      </LegalSection>

      <LegalSection n={4} title="Acceptable use">
        <p>
          Don’t use Vespor to break the law, infringe others’ rights, upload
          malware, scrape or overload the service, or share content you
          don’t have the right to share. Don’t use it to cheat where your
          institution prohibits it — Vespor is a study aid, not a substitute
          for your own academic integrity.
        </p>
      </LegalSection>

      <LegalSection n={5} title="Your content">
        <p>
          You own the notes, files, and other content you create. You grant
          us a limited licence to store, process, and display that content
          solely to operate the app for you (for example, to run search,
          generate AI study tools, or sync across your devices).
        </p>
        <p>
          If you upload to the community library, or post publicly — a
          question, a reply, or an entry on the campus board — you grant
          other Vespor users a licence to view and study from that content,
          and you confirm you have the right to share it.
        </p>
        <p>
          Public posts show your name to other students at your college.
          Anything you post publicly is visible to them, so don’t include
          personal details you wouldn’t want classmates to see. You can
          delete your own posts at any time.
        </p>
      </LegalSection>

      <LegalSection n={6} title="AI features">
        <p>
          Vespor’s AI tools generate flashcards, quizzes, and explanations
          from your content. AI can be wrong or incomplete — always verify
          important information against your course material. AI output is
          provided “as is” and is not a substitute for your own study or
          professional advice.
        </p>
      </LegalSection>

      <LegalSection n={7} title="Subscriptions and billing">
        <p>
          Vespor offers a free plan and a paid Student Pro plan. Your price and
          billing interval are shown before you subscribe. Paid plans renew
          automatically until cancelled. You can
          cancel anytime and keep Pro until the end of the current period.
          Fees are non-refundable except where required by law. Prices may
          change with notice.
        </p>
      </LegalSection>

      <LegalSection n={8} title="Community guidelines">
        <p>
          Content you share publicly — in the community library, the forum,
          or the campus board — must be accurate, respectful, and lawful,
          and must not violate your institution’s rules or anyone’s
          intellectual property. We may remove content or restrict accounts
          that breach these guidelines.
        </p>
        <p>
          Every public post, reply, and shared file carries a report control.
          Reporting is available on every plan. Reports go to a moderation
          queue we review, and content we remove stops appearing for everyone.
          If you believe something infringes your copyright, report it and
          include the detail — or write to{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </LegalSection>

      <LegalSection n={9} title="Termination">
        <p>
          You can stop using Vespor and delete your account at any time. We
          may suspend or terminate access if you breach these terms or use
          the service in a way that harms Vespor or its users.
        </p>
      </LegalSection>

      <LegalSection n={10} title="Disclaimers and liability">
        <p>
          Vespor is provided “as is” without warranties of any kind. To the
          maximum extent permitted by law, we are not liable for indirect or
          consequential losses, or for lost data, arising from your use of
          the service. Nothing in these terms limits liability that cannot
          be limited by law.
        </p>
      </LegalSection>

      <LegalSection n={11} title="Governing law">
        <p>
          These terms are governed by the laws of India, and disputes are
          subject to the courts with jurisdiction there, unless local law
          requires otherwise.
        </p>
      </LegalSection>

      <LegalSection n={12} title="Changes">
        <p>
          We may update these terms as Vespor evolves. We’ll update the date
          above and, for material changes, give you notice. Continuing to
          use Vespor after changes means you accept them.
        </p>
      </LegalSection>

      <LegalSection n={13} title="Contact">
        <p>
          Questions about these terms? Email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </LegalSection>
    </LegalLayout>
  )
}
