# Testing & QA Plan — Scholr

_Phase 2 · After building · Owner: Eng/QA · Status: living_

## Objectives

Verify Beta V1 works correctly, safely, and on real student devices before launch. Nothing ships to production that hasn't passed the gates below.

## Test levels

| Level | Scope | Tooling |
|-------|-------|---------|
| **Static** | Types + lint + format | `npm run build` (type-checks), `npm run lint`, `npm run format` |
| **Unit** | Pure logic (bunk calc, projections, entitlement gating) | Vitest/Jest |
| **Integration** | Route handlers + Prisma/Supabase + RLS | Test DB / Supabase branch |
| **E2E** | Critical journeys in a real browser | Playwright |
| **Manual** | Exploratory + device testing | Real Android + iOS |

## Critical paths to cover (must pass)

1. **Auth:** sign up → onboarding → subject created; unauthenticated access blocked.
2. **RLS/IDOR:** user A cannot read/modify user B's subjects, notes, files, attendance.
3. **Subjects/notes/files CRUD:** create, edit, delete, list.
4. **Attendance + bunk calc:** projection math correct at boundaries (exactly at threshold, 0 classes left, all present).
5. **AI study tools:** flashcards/quiz/explainer/mindmap return valid output; rate limits enforced (429).
6. **PYQ:** upload → extraction → topic-frequency renders.
7. **OCR:** image → text → saved note.
8. **WhatsApp bot:** link number → save note → ask AI → reminder.
9. **Billing:** checkout → webhook (verified) → tier upgrade → entitlement unlocked; downgrade/cancel handled.
10. **Webhooks:** invalid signature rejected on Stripe/Razorpay/WhatsApp/Clerk.

## Non-functional testing

- **Performance:** core pages < 2.5s on mid-range Android/4G; API p95 < 500ms (excl. AI).
- **Load:** simulate first-cohort concurrency.
- **Accessibility:** keyboard nav + contrast in light and dark.
- **Cross-device:** small Android screens, iOS Safari, desktop.
- **Failure modes:** AI/WhatsApp provider down → graceful degradation, no crash.

## Quality gates (per `docs/BUILD_PLAN.md`)

Run at the **end of every sprint** and **before production deploy**:

- ✅ `/code-review` (high or ultra) — correctness + cleanups.
- ✅ `/security-review` — auth gaps, RLS/IDOR, webhook verification, `NEXT_PUBLIC_` secret leaks, AI rate-limit bypass.
- ✅ `npm run build` + `npm run lint` clean.
- ✅ All critical paths green.

## Bug triage

| Severity | Definition | Action |
|----------|-----------|--------|
| S1 | Data leak, auth bypass, payment error, app down | Block launch; fix now. |
| S2 | Core journey broken, no workaround | Fix before launch. |
| S3 | Feature degraded, workaround exists | Fix or defer with note. |
| S4 | Cosmetic/minor | Backlog. |

## Test data & environments

- Use a Supabase branch or seeded test project — never test destructively on production `jhzlyipurjooqclnlijk`.
- Seed fixtures: sample users, subjects, notes, attendance, a PYQ paper.

## Sign-off

QA lead confirms all gates pass → recorded in [../03-before-launch/LAUNCH_READINESS_CHECKLIST.md](../03-before-launch/LAUNCH_READINESS_CHECKLIST.md).

---

Related: [SECURITY_PRIVACY.md](SECURITY_PRIVACY.md) · `docs/BUILD_PLAN.md` (Adversarial Review).
