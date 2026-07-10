# Scholr — Handoff

**Last updated: 2026-07-10 (~12:35 IST).** Practical "pick it up from here"
note for the next engineer/session.

---

## GOAL

**Project.** Scholr — an "academic second brain" web + native mobile app for
Indian college students (subjects/notes/files/tasks, attendance + bunk
calculator, AI study tools, community library, WhatsApp bot). MVP shipped
Jul 6, 2026. Beta V1 targets Aug 1, 2026 — every feature is built; what's left
is connecting paid/approval-gated services (Stripe, Razorpay, WhatsApp, Resend,
Sentry/PostHog) and production Clerk + custom domain.

**This session.** A heavy docs/ops/config/security session — no product feature
work: built `workupdate.md` and `todayworkupdate.md` as the permanent work
ledger; created 20 Claude Code subagents mapped to Scholr's surface areas (with
differentiated models); removed two team members and redistributed their
ownership; ran adversarial security reviews via the new `principal-*` escalation
agents (found RISK-11, BUG-018, BUG-019); fixed BUG-018 (Razorpay) and BUG-019
(WhatsApp) with replay-protection guards; rewrote `CLAUDE.md` and `HANDOFF.md`;
added `/landing`; merged 4 Dependabot PRs; and hardened all 39 API routes with
rate limiting + Zod validation.

---

## CURRENT STATE

- **Mostly clean.** `git status` shows 1 unstaged file —
  `frontend/src/app/api/webhooks/razorpay/route.ts` — a **fail-closed hardening**
  of the BUG-018 fix: the `x-razorpay-event-id` header check now rejects
  (400) if the header is missing, rather than falling open. Motivation: the
  HMAC signature covers the body only, so an attacker replaying a captured
  body+signature can strip the header without invalidating the signature.
  Commit this before starting the next session. Everything else is committed
  and pushed to `main`.
- **Latest commit:** `0880937` — docs(trackers): self-log entry 121. The
  latest prod deploy is `READY` with zero build or runtime errors.
- **Live:** https://scholr-in.vercel.app (`scholr.ed.co` + `scholr-phi-opal.vercel.app`
  serve the same build). Auth is the dev Clerk instance; AI runs on Groq.
- **CI:** all 4 `github_actions` Dependabot PRs merged — `main`'s workflows are
  on `actions/checkout@v7`, `actions/setup-node@v6`, `codeql-action@v4`,
  `gitleaks-action@v3`. CodeQL itself can't actually run on this repo (private
  repo, no GitHub Advanced Security on this plan — logged as BUG-017/RISK-10,
  not a merge blocker since there's also no branch protection on `main`).
- **Resume commands:**
  ```bash
  # build/run ONLY from the local SSD — never the /Volumes SMB copy
  cd /Users/nishhaamm/projects/scholr      # (this checkout: ~/Desktop/projects/scholr)
  npm run dev            # web app → localhost:3000
  npm run build           # prod build + typecheck (kills a running dev server)
  ```
  Secrets: `frontend/.env.local` (gitignored); template `frontend/.env.example`.

---

## FILES

**Active edits right now (uncommitted):**
- `frontend/src/app/api/webhooks/razorpay/route.ts` — fail-closed hardening: reject (400) if `x-razorpay-event-id` header is missing, rather than falling open (attacker can strip the header since HMAC only covers the body).

**Touched this session:**
- `frontend/src/app/api/webhooks/razorpay/route.ts` — BUG-018 fix, upgraded twice (period-end guard → transaction-based dedup using `ProcessedWebhookEvent` → fail-closed on missing event-id header).
- `frontend/src/app/api/webhooks/whatsapp/route.ts` — BUG-019 fix: `isDuplicateMessage()` dedup before side effects.
- `frontend/src/lib/whatsapp.ts` — new `isDuplicateMessage()` in-memory Map+TTL dedup cache.
- `database/prisma/schema.prisma` — new `ProcessedWebhookEvent` model (persistent billing webhook dedup).
- `database/prisma/rls.sql` — added `processed_webhook_events` to RLS table array.
- `frontend/prisma/schema.prisma` — synced copy.
- `frontend/src/app/landing/page.tsx` — new, a copy of the homepage, live at `/landing`.
- `.github/workflows/ci.yml`, `codeql.yml`, `secret-scan.yml` — Dependabot action-version bumps.
- `.github/workflows/reset-today-workupdate.yml` — new, resets `todayworkupdate.md` daily at 00:00 IST.
- `.claude/agents/` — 20 subagent definition files.
- `CLAUDE.md` — rewritten: fixed stale pre-monorepo structure, added Architecture section.
- `workupdate.md` (repo root) — 121-entry work ledger.
- `todayworkupdate.md` (repo root) — daily-scoped work log, reset at midnight IST.
- `docs/project-space/TASKS.md`, `BUGS.md`, `RISKS.md`, `CHANGELOG.md`, `WORKLOG.md`, `master-overview.md` — kept current.
- `docs/team/` — deleted `sarosh/` and `ayham/` folders; Nisham now owns all areas.
- `HANDOFF.md` (this file) — updated multiple times this session.

---

## CHANGED

### Docs & ops infrastructure
- Built `workupdate.md` into a complete, date-ordered work ledger (121 entries, commit-by-commit
  appendix) — the single source for Sumayya's Google Sheet data entry.
- Added `todayworkupdate.md` — daily-scoped work log, auto-reset at 00:00 IST via a new
  `.github/workflows/reset-today-workupdate.yml` cron workflow. Updated independently from
  `workupdate.md`; the two are kept in sync manually.
- Rewrote `CLAUDE.md` — the old version still described a pre-monorepo flat structure. Added a
  detailed Architecture section covering: the API route recipe, authorization model (route-handler
  enforced, not DB-level), Clerk auth cache, service guards, AI client, dual limiting systems,
  student streams, admin auth, waitlist gating, and App Router route groups.
- Added a standalone `/landing` route (`frontend/src/app/landing/page.tsx`).

### Subagents (20 Claude Code agents)
- Created 20 subagent definitions in `.claude/agents/`, each scoped to a specific surface area
  with its own model assignment, tool set, and primary folder. Models are differentiated by the
  agent's actual work: `docs-tracker` → haiku (cheap), `billing-engineer` → opus (money path),
  `principal-engineer` + `principal-security-engineer` → opus (hard problems), rest → sonnet.
- `git-controller` enforces a mandatory review gate (code-reviewer + security-reviewer) before
  merging any PR that touches application code.
- `principal-engineer` and `principal-security-engineer` are escalation-only — not for routine
  work. Both were test-driven this session and found real issues (RISK-11, BUG-018, BUG-019).

### Team restructure
- Removed Sarosh and Ayham from the team — deleted their per-person doc folders, reassigned their
  ownership (AI, cloud/infra, backend, database) to Nisham across ~55 files.
- Added `fullstack-developer` subagent for cross-layer feature slices (mirrors how Nisham actually
  works). Added a "Primary folder" line to every existing subagent.

### Security
- Rate limiting + Zod `.strict()` validation added to all 39 API routes (commit `26645b0`).
- `principal-security-engineer` deep-reviewed all 4 webhook verifiers — found two latent
  replay-protection gaps: **BUG-018** (Razorpay, 🟠 Major) and **BUG-019** (WhatsApp, 🟡 Minor).
  Both were fixed this session:
  - **BUG-018** — Razorpay webhook now uses the `ProcessedWebhookEvent` model for persistent
    cross-instance dedup via a Prisma `$transaction` (marker insert → subscription upsert → user
    update, all atomic; replay hits P2002 unique constraint, aborts before granting Pro). Also
    reads `x-razorpay-event-id` header and rejects (400) if missing (fail-closed — the HMAC
    signature covers the body only, so an attacker replaying a captured body+signature can strip
    headers without invalidating the signature). Currently 1 unstaged change remains: the
    fail-closed header guard upgrade. `ProcessedWebhookEvent` also added to `rls.sql`'s table array.
  - **BUG-019** — WhatsApp webhook now calls `isDuplicateMessage()` (in-memory Map+TTL, 10-min
    window, covers Meta's retry interval) before any side effects in the handler.
- `principal-engineer` reviewed the in-memory `Map`+TTL caches — found **RISK-11**: plan staleness
  across warm Vercel instances after a billing webhook. Self-healing, time-bounded, not IDOR.
  Verdict: ship as-is; trigger to act is billing going live.

### CI
- Merged all 4 open `github_actions`-label Dependabot PRs (`actions/checkout` 4→7,
  `actions/setup-node` 4→6, `codeql-action` 3→4, `gitleaks-action` 2→3). PR #4 had a real merge
  conflict — resolved locally by merging `main` into the PR branch.

### Verification
- Vercel deploy health and live-site correctness checked repeatedly; every deploy `READY`.
- `/run` drove the app through homepage, `/landing`, public API, authed 401, and Clerk's
  protected-route handshake — all correct.
- `/security-review` + `/code-review high` both correctly reported zero diff to review (all work
  was docs/config by that point).
- iOS native app: `xcodegen generate` + `xcodebuild` → `BUILD SUCCEEDED`, zero warnings.
- Android native app: fixed a Kotlin compiler warning at `core/ApiClient.kt:86`.

### Full history
`workupdate.md` (121 entries), `todayworkupdate.md`, `docs/project-space/CHANGELOG.md`,
`docs/project-space/WORKLOG.md` — not repeated here since it would drift out of sync.

---

## FAILED ATTEMPTS

1. Called the Vercel `get_deployment` tool with a **project ID** instead of a
   deployment ID/hostname → 404 "Deployment not found". Fixed by switching to
   `list_deployments` (takes `projectId` + `teamId` directly).
2. Asked to visually check the live site "looks right" — **no screenshot/browser
   tool is available in this environment** (confirmed via a `ToolSearch` for
   browser/playwright/preview tools; nothing matched). Substituted a content
   fetch (`WebFetch`) + Vercel's runtime-error API — a correctness check, not a
   pixel-level one. Flagged that limitation explicitly rather than overclaiming.
3. Tried `gh pr merge` on all 4 `github_actions` Dependabot PRs in one loop —
   **PR #4 (`actions/checkout` bump) failed with a real merge conflict** in
   `ci.yml` once #1–#3 had already landed (all four bump PRs touch the same
   `actions/checkout`/`actions/setup-node` lines across `ci.yml`/`codeql.yml`/
   `secret-scan.yml`). Resolved by checking out the PR branch locally, merging
   `main` in, keeping `checkout@v7` + the already-merged `setup-node@v6`, and
   pushing the resolution straight to the PR branch.
4. **CodeQL never went green on any of the 4 PRs — this is unresolved and
   unresolvable in code.** Investigated the actual failure (`gh run view
   --log-failed`): `Code scanning is not enabled for this repository`. Confirmed
   via `gh api repos/.../code-scanning/default-setup` → 403, and
   `gh api repos/.../branches/main/protection` → 403 ("Upgrade to GitHub Pro or
   make this repository public"). Root cause: private repos need paid **GitHub
   Advanced Security** for CodeQL, and branch protection is gated the same way —
   neither is on the current GitHub plan. Logged as **BUG-017** / **RISK-10**
   rather than left as a mystery red X.

---

## NEXT STEP

1. **Commit the unstaged fail-closed hardening** — the `x-razorpay-event-id`
   header check in the Razorpay handler currently has a bypass (attacker can
   strip the header since HMAC only covers the body). The working-tree change
   makes it reject (400) if the header is missing. One file, ready to commit.

2. **Start the Razorpay KYC application and the WhatsApp Cloud API Meta Business
   verification.** Both are slow, external, approval-gated processes and both
   block Beta (Aug 1) — everything else on the Beta checklist is either
   code-complete-and-guarded or fast to do once keys land. These two are the
   long poles; starting them now is the single highest-leverage next action
   after the unstaged change lands.

*(Everything else — `DataStore.swift` wiring, production Clerk + custom domain,
Resend/Sentry/PostHog keys — is tracked in `docs/project-space/TASKS.md` and
`master-overview.md` §9; nothing there is blocking or broken.)*
