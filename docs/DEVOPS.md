# Scholr — DevOps, CI/CD & Security

**The pipeline, deployment, and security posture.** Owner: Nisham (with Sarosh on cloud/deploy).

---

## 1. CI — what runs on every push & PR

Defined in [`.github/workflows/`](../.github/workflows/). On every push/PR to `main`:

| Workflow | Checks |
|---|---|
| **`ci.yml`** | Install all workspaces → **lint** (frontend) → **type-check** (frontend + backend) → **validate Prisma schema** → **build** (frontend) → **`npm audit` (high+)** |
| **`codeql.yml`** | GitHub **CodeQL** security analysis (JS/TS, `security-extended` queries) + weekly scan |
| **`secret-scan.yml`** | **gitleaks** — fails the build if a secret is committed |

A PR can't merge unless CI is green (enforce via branch protection — §5).

## 2. CD — deployment

**Frontend (Next.js) → Vercel.** Recommended: connect the repo in the **Vercel dashboard** (Git integration) and set the **Root Directory to `frontend`**. Vercel then auto-deploys:
- **Production** on push to `main`
- **Preview** on every PR (a unique URL to test before merge)

Set all env vars in **Vercel → Project → Settings → Environment Variables** (never commit them). After the first deploy, add `CLERK_WEBHOOK_SECRET` and the Stripe/Razorpay/WhatsApp webhook secrets so webhooks fire.

> **Backend (Express) deployment** comes later (Railway / Render / Fly.io) once routes migrate there. For the MVP the API routes run inside the Next.js app on Vercel, so there's only one deploy to manage now.

## 3. Secrets management
- **Local:** `frontend/.env.local` + `database/.env.local` (gitignored — never committed).
- **Production:** Vercel env vars (+ GitHub Actions secrets if a deploy workflow needs them).
- **Never** put secrets in code or in `NEXT_PUBLIC_*` vars (those ship to the browser).
- gitleaks + CodeQL + secret scanning catch accidental leaks.

## 4. Application security (build it in)
| Area | What we do |
|---|---|
| **Auth** | Clerk; protected routes via middleware |
| **Data access (RLS/IDOR)** | Row-Level Security on every table; every query scoped to the current user — one student can never read another's data |
| **Webhooks** | Verify signatures (Clerk/Stripe/Razorpay/WhatsApp) before processing |
| **Secrets** | Env only; nothing sensitive in `NEXT_PUBLIC_`. Audited 2026-07-10 — no hardcoded secrets found anywhere in the repo (native `pk_test_*` Clerk publishable keys are safe-by-design to embed) |
| **Rate limiting** | **All 39 API routes** (2026-07-10) — `frontend/src/lib/rate-limit.ts`, in-memory fixed-window, IP-keyed for public/unauthenticated routes (waitlist, universities, webhooks, cron), user-id-keyed for authenticated ones. AI routes keep a separate daily plan cap (free = 3/day) plus a per-minute burst guard on top |
| **Input validation** | **All 39 API routes** (2026-07-10) — every JSON-body route validated through a `zod` `.strict()` schema (rejects unknown fields, explicit length/range limits); upload routes (FormData) get manual field-length caps + a hard per-upload byte ceiling |
| **HTTP headers** | Baseline security headers set in `frontend/next.config.mjs` (HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy) |

**Adversarial review** at the end of every sprint and before any prod deploy: `/code-review high` + `/security-review` (focus areas above).

## 5. Repository security — turn these ON in GitHub settings
These can't be set from a file — enable them in **Settings**:
- [ ] **Branch protection on `main`:** require PR + passing CI + 1 review; no direct pushes; no force-push.
- [ ] **Secret scanning** + **push protection** (Settings → Code security).
- [ ] **Dependabot alerts + security updates** (config already in [`.github/dependabot.yml`](../.github/dependabot.yml)).
- [ ] **CodeQL / code scanning** (workflow already added).
- [ ] **Private vulnerability reporting** (already referenced in [`../SECURITY.md`](../SECURITY.md)).
- [ ] Restrict who can change **Actions secrets** and merge to `main`.

## 6. Still to do (hardening pass, before public launch)
- **Content-Security-Policy** — add a tuned CSP (with Clerk/Supabase/Stripe/Fonts allow-lists).
- **Rate limiting** at the edge (e.g. Vercel/Upstash) for auth + AI endpoints.
- **Error monitoring** — Sentry; **analytics** — PostHog (Beta).
- **DPDP/GDPR** data handling — see [`legal/`](./legal/) (lawyer review).
- **Backups** — Supabase automated backups + a restore test.
- **Load/perf** — Lighthouse ≥ 85; image optimization.

> **Known dependency advisory:** `npm audit` currently reports highs that are **transitive inside Next 14's bundled tooling** (e.g. postcss); the only "fix" is upgrading to **Next 16** (a major/breaking change, not for the MVP — we're pinned to Next 14). The CI audit job is **report-only** so it doesn't block PRs. Re-evaluate when we plan the Next 15/16 upgrade.

---

*Scholr · DevOps, CI/CD & Security · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
