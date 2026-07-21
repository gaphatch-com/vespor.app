# Risk Register

What could hurt the launch, how likely, how bad, and what we're doing about it. Review before each milestone.

**Likelihood / Impact:** 🟢 Low · 🟡 Med · 🔴 High
**Status:** 🔵 Watching · 🟠 Mitigating · ✅ Closed
_Last updated: 2026-07-21._

---

| ID | Risk | Like. | Impact | Mitigation | Owner | Status |
| RISK-14 | **Clerk production cutover is gated on founder-only credentials and has two silent-failure modes.** Prod still runs the DEV instance (`pk_test`, handshake via `clerk.accounts.dev`). The cutover needs Clerk Dashboard + DNS access no agent has, so it cannot be delegated. Two ways it fails quietly: (a) **`CLERK_WEBHOOK_SECRET` not rotated** — the production instance issues a new signing secret, and a stale one means the Clerk webhook stops firing, so every new sign-up silently gets no `User` row; (b) **separate user pools** — all existing accounts must re-register and `User.clerkId` rows won't match. | 🔴 | 🔴 | Runbook rewritten and verified against live prod: `docs/CLERK_PRODUCTION_SETUP.md` (DNS records, key-swap commands, webhook rotation called out, verification curls, rollback to the dev keys). Founder must do §3.1–3.2; everything after is scripted. Decision still open: whether production enforces MFA (dev does). | Nisham | 🟠 Mitigating |
| RISK-12 | **Scope creep — iOS-parity feature integration + redesign is BEYOND the Beta V1 PRD** — founder-directed workstream running in parallel with launch prep (prod Clerk, payments, legal). Could distract from Aug 1 launch blockers if not clearly partitioned | 🟡 | 🔴 | **Partition explicitly**: track iOS-parity in `docs/IOS_PARITY_REDESIGN_PLAN.md` §4 phases; land behind current allowlist (only 2 admins), iterate freely; Aug 1 launch blockers (prod Clerk P1, payments P2, legal P5) are independent + unaffected. This workstream does NOT redefine "Beta V1 done." Resume testing/hardening/launch sequence without waiting for Phase 3+ (mastery scoring, whiteboard, etc.). | Founder | 🟠 Mitigating |
|---|---|---|---|---|---|---|
| RISK-01 | **Slow approvals block Beta** — Razorpay KYC + WhatsApp (Meta) verification take weeks; Beta depends on both | 🔴 | 🔴 | **Start applications now** (Jul); code already built + guarded so it's just keys on arrival | Founder | 🟠 Mitigating |
| RISK-02 | **AI provider reliability + key** — on **DeepSeek** now (was Groq/NVIDIA); AI is guarded/down until `DEEPSEEK_API_KEY` is set in Vercel, and latency/quota needs watching under real load | 🟡 | 🔴 | 45s timeout + graceful 502 + logging (DEC-009); provider-swappable client (DEC-016); set the key + monitor, swap if it degrades | Founder | 🔵 Watching |
| RISK-03 | **Clerk prod migration** — MVP ships on dev `pk_test` (≈100-user cap, "development" mode); prod instance needs custom-domain DNS | 🟡 | 🟡 | **Deferred to Beta** (DEC-011) — dev instance verified working (10/10 E2E); prod Clerk + `vespor.ed.co` before scaling. Downgraded: no longer MVP-blocking | Founder | 🔵 Watching |
| RISK-04 | **Timeline compression** — MVP Jul 6 is ~2 days out; launch-prep tasks remain | 🟡 | 🟡 | Protect scope (PRD is truth); cut polish before features; `LAUNCH_CHECKLIST.md` gates | Founder | 🔵 Watching |
| RISK-05 | **Bus factor** — founder is also lead dev; small team | 🟡 | 🟡 | In-repo `project-space/` tracking so state isn't in one head; clear per-area owners (`../TEAM.md`) | Founder | 🔵 Watching |
| RISK-06 | **Free-tier limits/costs at scale** — "unlimited AI" at ₹99 is the margin risk (`../FINANCIALS.md`) | 🟡 | 🟡 | Per-tier rate limits (3/day free); watch AI cost/user; revisit provider/tier post-Beta | Founder | 🔵 Watching |
| RISK-07 | **Data safety / RLS** — one user reading another's data (IDOR) | 🟢 | 🔴 | RLS on all 44 tables; every route scopes to `user.id`; security + code reviews clean (Jul 4) | Founder | ✅ Closed (re-check per feature) |
| RISK-08 | **Legal not final** — Privacy Policy + ToS are drafts (DPDP Act 2023) | 🟡 | 🟡 | Lawyer review before public launch; drafts in `../legal/` | Founder | 🔵 Watching |
| RISK-09 | **Two live deployments confusion** — resolved | 🟢 | 🟢 | Deprecated `frontend` Vercel project deleted (Jul 4); one canonical URL | Founder | ✅ Closed |
| RISK-10 | **No CodeQL scanning / no branch protection** — private repo plan doesn't include GitHub Advanced Security (code scanning) or branch protection rules; confirmed via API (403 on both) | 🟡 | 🟡 | gitleaks (secret scan) + `npm audit` (dependency scan) still run on every PR; CodeQL needs a paid plan upgrade or a public repo — revisit if/when budget allows | Founder | 🔵 Watching |
| RISK-11 | **In-memory cache staleness across Vercel instances** — `lib/api-auth.ts` (auth cache `{id,email,name,plan}`) and `lib/rate-limit.ts` (burst limiter) both use a per-serverless-instance `Map`+TTL, not distributed. After a plan-change webhook, a *different* warm instance can serve a stale `plan` for up to the 5-min TTL (a just-upgraded Free→Pro user briefly hits Pro gates as Free); the burst limiter loosens to ~N× the limit under N instances. Self-only, time-bounded, self-healing — **not** IDOR (the other 3 cached fields are immutable), and the DB-backed AI daily cap (`lib/ai-rate-limit.ts`) + plan-gate entitlement caps (`lib/plan-gate.ts`) are **not** bypassed | 🟢 | 🟡 | **Latent** — Stripe/Razorpay webhooks not wired yet, so no live trigger. Concrete trigger to act = billing goes live: add auth-cache eviction/refresh on the plan-change webhook path, landed in the same PR that wires payments. Full distributed cache (Redis/Upstash — `checkRateLimit`'s signature already allows swapping it in) deferred until real multi-instance concurrency under load is observed. Surfaced by a `principal-engineer` investigation (2026-07-10) | Founder | 🔵 Watching |

---

## How to add
Next `RISK-##`, the risk, likelihood + impact, the mitigation, an owner, and a status. Downgrade/close as mitigations land.
