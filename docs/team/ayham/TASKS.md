# Ayham — My Tasks

**My personal task list** (backend & database). Full context: [`README.md`](./README.md). Live board: [`../../project-space/`](../../project-space/README.md) · your areas: [`areas/backend.md`](../../project-space/areas/backend.md) · [`areas/database.md`](../../project-space/areas/database.md).

**Status:** ⬜ To do · 🔄 Doing · 👀 In review · ✅ Done · ⛔ Blocked
**Rule:** every query scoped to the current user — never leak another user's data.
_Updated: 2026-07-04 · MVP 2026-07-06 · Beta 2026-08-01._

---

## ✅ Done (shipped)
- [x] Schema reviewed; 44 tables live + RLS on all + pgvector
- [x] Onboarding + universities APIs (`/api/onboarding/complete`, `/api/universities`)
- [x] Subjects API (CRUD, user-scoped) + dashboard data endpoints
- [x] Notes / Tasks / Files APIs
- [x] ⭐ Attendance API + `src/lib/bunk-calculator.ts` (canBunk / mustAttend / projected %) + summary + settings
- [x] Demo seed data (`db:seed:demo`, with Sumayya)
- [x] **Streams schema** — `StudentStream` enum + `StudentProfile.stream` + `CommunityFile.stream` + index (#34), pushed
- [x] `PATCH /api/user/me` (stream backfill) · `getCurrentStream` · community stream stamping (#36)
- [x] Community-library APIs

## 🔴 Now — before MVP (Jul 6)
- [ ] Backend is feature-complete — **support the E2E pass**; fix any data bug that surfaces
- [ ] Sanity-check all routes still scope to `userId` (no IDOR) after recent changes

## 🔵 Before Beta (Aug 1)
- [ ] **Subscriptions webhook wiring** — update `subscriptions` from Stripe/Razorpay webhooks (with Nisham) when keys arrive
- [ ] Confirm WhatsApp `WhatsappAccount.verifyCode` / `codeExpiresAt` fields exist at connect time (should be in the Jul 3 push)
- [ ] Community verify UI/flow (mark files verified)

---

> Every route: Clerk `auth()` → validate input → Prisma query **filtered by userId** → JSON. `db:push` only on schema change, then `npm run sync:schema`. Log DB bugs in [`../../project-space/BUGS.md`](../../project-space/BUGS.md).
