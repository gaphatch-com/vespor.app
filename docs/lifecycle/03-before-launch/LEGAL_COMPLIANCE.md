# Legal & Compliance — Vespor

_Phase 3 · Before launching · Owner: Founder (+ counsel) · Status: living_

> Draft policies exist at `docs/legal/PRIVACY_POLICY.md` and `docs/legal/TERMS_OF_SERVICE.md`. This is the compliance readiness map. **Not legal advice — have counsel review before launch.**

## Must be live before launch (blocking)

- [x] **Privacy Policy** — built & linked in footers, live at `/privacy` (source: `docs/legal/PRIVACY_POLICY.md`). ⬜ lawyer review pending.
- [x] **Terms of Service** — built & linked, live at `/terms` (source: `docs/legal/TERMS_OF_SERVICE.md`). ⬜ accept-at-signup + lawyer review pending.
- [x] **Cancellation & Refund Policy** — built, live at `/refund` (source: `docs/legal/REFUND_POLICY.md`). ⬜ lawyer review pending.
- [x] **About** page — live at `/about`.
- [ ] **Refund/cancellation policy** — required for payments (Razorpay/Stripe).
- [ ] **Cookie / analytics disclosure** — PostHog usage disclosed.
- [ ] **Provider data-handling disclosure** — AI (Anthropic/OpenAI/NIM) and WhatsApp data flows disclosed.

## India — DPDP Act 2023 (primary jurisdiction)

- [ ] Lawful basis / consent for processing student personal data.
- [ ] Clear notice of what's collected and why.
- [ ] Rights: access, correction, erasure — supported operationally (deletion cascade already in data model).
- [ ] Minors: many students are 17–18; check age-of-consent handling and guardian consent where required.
- [ ] Data breach notification process defined (ties to incident response).
- [ ] Grievance/contact mechanism published.

## Payments compliance

- [ ] Razorpay KYC/onboarding complete (can be slow — start early).
- [ ] Stripe account verified.
- [ ] PCI handled by gateways (no raw card data touches our servers).
- [ ] Pricing, taxes (GST implications), and billing terms stated clearly.

## WhatsApp / Meta compliance

- [ ] WhatsApp Business/Cloud API approved; message templates approved.
- [ ] Opt-in captured before messaging users; opt-out honored.
- [ ] Comply with Meta's commerce/messaging policies.

## Content & community

- [ ] Acceptable-use / content policy for the community library (no piracy/copyright infringement).
- [ ] Takedown/report mechanism for shared content.
- [ ] Clarify ownership/licensing of user-uploaded and shared material in ToS.

## AI-specific

- [ ] Disclose that user material may be sent to AI providers to fulfill requests.
- [ ] State that AI output may be inaccurate (educational, not authoritative).
- [ ] Confirm provider terms permit this usage.

## Data processing agreements

- [ ] DPAs/terms reviewed for: Supabase, Vercel, Clerk, **DeepSeek** (AI), Stripe, Razorpay, Resend, **Telegram**, Meta/WhatsApp, PostHog, Sentry.

## Pre-launch sign-off

| Item | Status | Owner |
|------|--------|-------|
| Privacy Policy live | ⬜ | |
| ToS live + accepted at signup | ⬜ | |
| Refund policy live | ⬜ | |
| DPDP consent + rights | ⬜ | |
| Payments compliance | ⬜ | |
| WhatsApp opt-in | ⬜ | |
| Counsel review | ⬜ | |

---

Related: [../02-after-building/SECURITY_PRIVACY.md](../02-after-building/SECURITY_PRIVACY.md) · `docs/legal/`.
