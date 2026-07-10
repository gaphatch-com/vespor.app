# Bug Log

Every bug that shows up goes here. When it's fixed, flip the status and add the fix date + PR.

**Status:** 🆕 Open · 🔧 In progress · ✅ Fixed · ↩️ Reopened
**Severity:** 🔴 Blocker · 🟠 Major · 🟡 Minor
_Last updated: 2026-07-10._

> **How to add one:** next `BUG-###` ID, today's date, what happened, where, severity, status `🆕 Open`. On fix: status `✅ Fixed` + fix date + PR.

---

## 🆕 Open

| ID | Sev | Found | Bug | Where | Notes / workaround |
|---|---|---|---|---|---|
| BUG-007 | 🟡 | 2026-07-04 | `npm run build` corrupts a running dev server's `.next` (unstyled pages, "Cannot find module './NNN.js'") | local dev | Not a product bug — tooling. Workaround: kill dev, `rm -rf frontend/.next`, restart. See master-overview §12. |
| BUG-009 | 🟡 | 2026-07-04 | AI (Groq free tier) may be slow/queued under load | prod `/ai` | Guarded by 45s timeout + graceful 502 (#42). Monitor; swap tier/provider if it recurs. |
| BUG-017 | 🟡 | 2026-07-10 | CodeQL "Analyze" check fails red on every PR/push — "Code scanning is not enabled for this repository" | CI (`.github/workflows/codeql.yml`) | Not a code bug — private repos need paid **GitHub Advanced Security** for code scanning; confirmed 403 on `code-scanning/default-setup`, not available on the current plan. `main` also has no branch protection (same plan tier), so red checks don't block merges. Won't-fix without upgrading the plan or making the repo public. |
| BUG-018 | 🟠 | 2026-07-10 | Razorpay webhook has no replay protection — signatures carry no timestamp and the handler doesn't dedup on `x-razorpay-event-id`. A captured valid "subscription active" payload+signature can be replayed later (e.g. after a cancel) to flip `plan` back to `PRO` via the `user.update` (~L137). Unbounded in time — no timestamp check. | `frontend/src/app/api/webhooks/razorpay/route.ts` (verification itself is sound — HMAC-SHA256 over raw body, `timingSafeEqual` with a length guard, ~L65-77) | Latent — Razorpay not connected yet. Fix in the same PR that wires Razorpay's keys: dedup on `x-razorpay-event-id`, or reject events whose subscription period-end predates the stored `currentPeriodEnd`. Found by a `principal-security-engineer` soundness review. |
| BUG-019 | 🟡 | 2026-07-10 | WhatsApp webhook has no replay protection and its side effects aren't idempotent — no dedup on `messages[].id`, so a replayed valid payload re-inserts `botMessage` rows and re-fires `sendWhatsAppMessage`/`handleIncoming`, double-applying whatever command the message triggered. | `frontend/src/app/api/webhooks/whatsapp/route.ts` (~L85-104); signature verify in `frontend/src/lib/whatsapp.ts` (~L49-61) is sound (constant-time compare, fails closed if `WHATSAPP_APP_SECRET` unset) | Latent — WhatsApp not connected yet. Fix in the same PR that wires WhatsApp's keys: dedup on `messages[].id` before processing. Minor aside: the GET verify handshake (route.ts:28) compares the verify token with a naive `===`, not constant-time — acceptable (one-time setup token, not a per-request signature). |

## ✅ Fixed

| ID | Sev | Found | Fixed | Bug | Fix |
|---|---|---|---|---|---|
| BUG-016 | 🟡 | 2026-07-10 | 2026-07-10 | The new batch `GET /api/attendance/summary` (added in `6d8ef9a`) ran a dead query inside a `Promise.all` it called "3 parallel queries" — `attendanceSetting.findMany({ subjectId: { in: [] } })` always returns nothing — then re-ran the real settings query sequentially right after, defeating the parallelism and tripping `no-unused-vars` in lint. | Reworked to fetch subjects first, then records + the real settings query together in parallel. Commit `785359e`. |
| BUG-015 | 🔴 | 2026-07-10 | 2026-07-10 | **Production build broken for 2+ days, unnoticed.** The Jul 9 perf commit (`6d8ef9a`) typed the new auth cache as `{ id: string; plan: string }`; every caller expects the strict `Plan` enum (and one, Stripe checkout, also needs `email`/`name`). Every Vercel deploy since `6d8ef9a` failed (`state: ERROR`, confirmed via the Vercel API) — `scholr-in.vercel.app` silently kept serving the Jul 8 build (`12c10a4`). Also a latent runtime bug: on a cache hit, Stripe checkout would have created a customer with no email. | Widened the cache to `{ id, plan: Plan, email, name }`. `tsc --noEmit`/lint/build all verified clean. Commit `0e06aea`, pushed — new deploy should go green. |
| BUG-014 | 🟠 | 2026-07-06 | 2026-07-06 | iOS app rendered **blank** — Capacitor WebView cancelled the Clerk dev-browser handshake redirect (cross-domain → `*.clerk.accounts.dev`) and kicked it to Safari (`WKNavigation policyAction=2`, WebKit err 102) | Added `server.allowNavigation` for Clerk/Turnstile/OAuth domains so the handshake + auth stay in-app. Commit `1b2c5d8`. Re-verified 2026-07-08 (fresh `cap sync` + Simulator rebuild, still renders in-app). |
| BUG-001 | 🟡 | 2026-07-03 | 2026-07-03 | Phantom TS "cannot find module" errors on `@/lib/prisma`, `@/lib/admin-auth`, `@/components/ui/button` | Not a code bug — stale VS Code tab on the deleted `admin/page.tsx` (restructured into `admin/(panel)/`). Closed the tab; `tsc` was already clean. |
| BUG-002 | 🟡 | 2026-07-04 | 2026-07-04 | Community stream `<select>` renders blank + silently filters to COMMERCE for a COMMERCE profile (controlled input, no matching option) | Default now only picks a *selectable* (enabled) stream; else "All". PR **#40** |
| BUG-003 | 🟠 | 2026-07-04 | 2026-07-04 | Admin dashboard weak auth — short shared password, no lockout/rate limit (flagged by security review) | Swapped to Clerk email allowlist (`ADMIN_EMAILS`); deleted password routes. PR **#39** |
| BUG-004 | 🔴 | 2026-07-04 | 2026-07-04 | **AI down in production** — `/api/ai/*` returned 502; upstream NVIDIA `401 Unauthorized` (invalid key) | Refreshed key (fixed 401) → NVIDIA then *hung* on completions → **swapped provider to Groq**. PR **#43** (found via prod E2E pass) |
| BUG-005 | 🟠 | 2026-07-04 | 2026-07-04 | AI routes hung to Vercel's ~300s function limit (5-min spinner → 504) — no upstream timeout | Added `AbortSignal.timeout(45s)` to both AI fetch paths → fast graceful 502. PR **#42** |
| BUG-006 | 🟠 | 2026-07-04 | 2026-07-04 | Mobile Capacitor `server.url` pointed at the deprecated dead deployment (`frontend-ashen-nu-40`) — native shells would load a stale build | Repointed to `scholr-phi-opal` in source + generated native configs. Commit `aede80e` |
| BUG-008 | 🟡 | 2026-07-04 | 2026-07-04 | Docs cited stale Beta date (Aug 3) + deprecated Vercel URL across 32 files | Swept Aug 3 → Aug 1 and old URL → canonical. Commits `f2678e1`, `aede80e` |
| BUG-010 | 🟠 | 2026-06-30 | 2026-07-02 | File could be attached to a subject the uploader didn't own (IDOR) | Ownership check on file upload. PR **#25** |
| BUG-011 | 🟡 | 2026-07-02 | 2026-07-02 | gitleaks "scan for committed secrets" check failed with 403 (missing token permission) | Granted `pull-requests: read`. PR **#26** |
| BUG-012 | 🟡 | 2026-07-02 | 2026-07-02 | `SignOutButton` on `/settings` crashed prerender before Clerk keys existed | Guarded on `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`. PR **#29** |
| BUG-013 | 🟠 | 2026-07-02 | 2026-07-02 | WhatsApp OTP used a weak (non-CSPRNG) random code | Switched to CSPRNG. PR **#24** |
