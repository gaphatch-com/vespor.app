import type { Metadata } from "next"
import {
  LegalLayout,
  LegalSection,
  SUPPORT_EMAIL,
} from "@/components/legal/legal-layout"

export const metadata: Metadata = {
  alternates: { canonical: "/refund" },
  title: "Cancellation & Refund Policy",
  description:
    "How Student Pro cancellations, billing periods, and refunds work at Vespor.",
}

export default function RefundPage() {
  return (
    <LegalLayout
      kicker="Legal"
      title="Cancellation & Refund Policy"
      intro="How cancellations, billing periods, and refunds work for Student Pro."
    >
      <LegalSection n={1} title="Subscriptions">
        <p>
          Vespor Student Pro is a recurring subscription billed monthly or
          annually. Your price and billing interval are shown before you
          subscribe. It renews automatically at the start of each billing
          period until you cancel. Payments are processed by Razorpay and Stripe.
        </p>
      </LegalSection>

      <LegalSection n={2} title="Cancelling">
        <p>
          You can cancel Student Pro at any time from your account settings.
          Cancellation stops the next renewal — you keep Pro access until the end
          of the billing period you&rsquo;ve already paid for, and you are not
          charged again after that.
        </p>
      </LegalSection>

      <LegalSection n={3} title="Refunds">
        <ul>
          <li>
            Because you keep full access for the period you&rsquo;ve paid for,
            subscription fees are generally <strong>non-refundable</strong>, and
            we don&rsquo;t provide partial or pro-rated refunds for the unused
            part of a billing period.
          </li>
          <li>
            If you were charged by mistake — for example a duplicate charge, or a
            renewal you tried to cancel but a technical issue prevented — contact
            us within <strong>7 days</strong> of the charge and we&rsquo;ll
            review and refund a genuine error.
          </li>
          <li>
            Nothing in this policy limits any rights you have under applicable
            consumer-protection law.
          </li>
        </ul>
      </LegalSection>

      <LegalSection n={4} title="How refunds are issued">
        <p>
          Approved refunds are issued to your original payment method through our
          payment processor. It typically takes 5–10 business days for the amount
          to appear, depending on your bank or card issuer.
        </p>
      </LegalSection>

      <LegalSection n={5} title="Free plan">
        <p>
          The Free plan is free forever and involves no payment, so nothing needs
          to be cancelled or refunded. You can stop using Vespor or delete your
          account at any time.
        </p>
      </LegalSection>

      <LegalSection n={6} title="Contact">
        <p>
          Questions about a charge or a cancellation? Email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> and we&rsquo;ll
          help.
        </p>
      </LegalSection>
    </LegalLayout>
  )
}
