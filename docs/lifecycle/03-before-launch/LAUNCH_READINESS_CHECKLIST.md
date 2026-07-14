# Launch Readiness Checklist — Vespor

_Phase 3 · Before launching · Owner: Founder/Eng lead · Status: gate_

> Target: **Beta V1 — Aug 1, 2026** (MVP milestone Jul 6, 2026). Nothing marked "launch-blocking" ships red. Sign-offs at the bottom.

## 1. Product completeness
- [ ] All Beta V1 functional requirements (FR-1…FR-12) demoable.
- [ ] All four differentiators live: WhatsApp bot, PYQ Intelligence, OCR/Graveyard, Attendance+Bunk.
- [ ] Free vs Student Pro (₹99/mo) tier gating works.
- [ ] Onboarding flow complete (university + subjects).

## 2. Engineering & quality (launch-blocking)
- [ ] `npm run build` + `npm run lint` clean.
- [ ] All critical E2E paths green (see TESTING_QA_PLAN).
- [ ] `/code-review high|ultra` passed; findings resolved or triaged.
- [ ] `/security-review` passed: RLS/IDOR, webhook verification, secret leaks, AI rate limits.
- [ ] No open S1/S2 bugs.

## 3. Services connected (keys live)
- [x] Supabase (`jhzlyipurjooqclnlijk`) — 44 tables, RLS, storage, pgvector.
- [ ] Clerk API keys (sign-in + user data) — **currently the blocking M0 step**.
- [ ] DeepSeek (AI provider — `deepseek-chat`; was Groq). ⚠️ set `DEEPSEEK_API_KEY` in Vercel or AI is guarded/down.
- [ ] Stripe (global cards).
- [ ] Razorpay (India/UPI) — approval can be slow; confirm live.
- [ ] WhatsApp Cloud API — approval slow; confirm number + templates approved.
- [ ] Resend (transactional email) with verified domain.
- [ ] PostHog + Sentry receiving events.

## 4. Infrastructure & deploy (launch-blocking)
- [ ] Production env vars set in Vercel (no secrets in client bundle).
- [ ] Custom domain configured + SSL (if using one over the Vercel URL).
- [ ] Database backups confirmed on Supabase.
- [ ] Rollback plan validated (see INCIDENT_RESPONSE_ROLLBACK).
- [ ] Rate limiting live on AI + auth-sensitive routes.

## 5. Legal & compliance (launch-blocking)
- [x] Privacy Policy + Terms of Service **built & linked** — live at `/privacy`, `/terms` (footers). ⬜ still need lawyer review before public launch.
- [ ] DPDP-aligned consent + data handling (India).
- [x] Payment/refund policy **built** — live at `/refund` (Cancellation & Refund). ⬜ lawyer review pending.
- [ ] Cookie/analytics disclosure (PostHog).
- [ ] Provider data-handling disclosed (AI, WhatsApp).

## 6. Analytics & observability
- [ ] Key events instrumented in PostHog (signup, activation, core actions, upgrade).
- [ ] Funnels + North Star dashboard set up.
- [ ] Sentry alerting configured; on-call knows where alerts go.

## 7. Support & comms
- [ ] Support channel live (email / WhatsApp / in-app).
- [ ] FAQ / help content published.
- [ ] Launch comms assets ready (see LAUNCH_COMMS_PLAN).
- [ ] Feedback capture mechanism live.

## 8. Go / No-Go

| Area | Status | Owner | Notes |
|------|--------|-------|-------|
| Product | ⬜ | | |
| Quality/security | ⬜ | | |
| Services | ⬜ | | |
| Infra/deploy | ⬜ | | |
| Legal | ⬜ | | |
| Analytics | ⬜ | | |
| Support/comms | ⬜ | | |

**Decision (date): ____  ·  GO / NO-GO  ·  Approver: ____**

---

Related: [RELEASE_DEPLOYMENT_PLAN.md](RELEASE_DEPLOYMENT_PLAN.md) · [GTM_LAUNCH_PLAN.md](GTM_LAUNCH_PLAN.md) · [LEGAL_COMPLIANCE.md](LEGAL_COMPLIANCE.md) · `docs/EXECUTION_PLAN.md`.
