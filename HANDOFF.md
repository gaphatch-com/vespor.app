# Vespor — Handoff

**Last updated: 2026-07-10 (end of session).** Practical "pick it up from here"
note for the next engineer/session.

---

## GOAL

**Project.** Vespor — an "academic second brain" web + native mobile app for
Indian college students (subjects/notes/files/tasks, attendance + bunk
calculator, AI study tools, community library, WhatsApp bot). MVP shipped
Jul 6, 2026. Beta V1 targets Aug 1, 2026 — every feature is built; what's left
is connecting paid/approval-gated services (Stripe, Razorpay, WhatsApp, Resend,
Sentry/PostHog) and production Clerk + custom domain.

**This session.** A heavy docs/ops/config/security session — no product feature
work: built `workupdate.md` and `todayworkupdate.md` as the permanent work
ledger; created 19 Claude Code subagents mapped to Vespor's surface areas (with
differentiated models); removed two team members and redistributed their
ownership; ran adversarial security reviews via the new `principal-*` escalation
agents (found RISK-11, BUG-018, BUG-019); fixed BUG-018 (Razorpay) and BUG-019
(WhatsApp) with replay-protection guards, BUG-018 taking three attempts before
review actually confirmed it closed; rewrote `CLAUDE.md` and `HANDOFF.md`;
added `/landing`; merged 4 Dependabot PRs; and hardened all 39 API routes with
rate limiting + Zod validation.

**⚠️ Two Claude Code sessions ran against this exact repo directory at once for
part of this session** — this one, and a second independent terminal (PID
73913, `ttys010`, started 4:10 PM, same working directory) running its own
auto-update-docs loop. It's what committed the first (broken) BUG-018 fix and
marked it "✅ Fixed" while this session's review was still in progress on the
same uncommitted diff, and it's what drove tracker/HANDOFF entries 122→129 into
a self-referential loop (each "log commit N" commit needing its own "log commit
N+1" commit, forever). Confirmed via `ps`/`lsof` (distinct `ppid`, distinct
`tty`, same `cwd`) — not a git hook, GitHub Action, or cron job. **If you're
picking this up and see another `claude` process still attached to this
directory, that's the same one — check `ttys010` before starting new work,** and
don't let a docs-logging commit spawn a commit that logs itself; catching the
ledger up to `HEAD` is sufficient.

---

## CURRENT STATE

- **Clean.** `git status` is empty. Everything is committed and pushed to
  `main`. The latest prod deploy is `READY` with zero build or runtime errors.
- **Latest commits:** `a9b9593` — BUG-018 fixed (final, 3rd attempt) with
  fail-closed event-id idempotency; `0006fa0` — last of the self-log-loop
  commits (entry 129) before this refresh broke the loop; Appendix now at
  131 entries in `workupdate.md`.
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

**Active edits right now:** none — tree is clean.

**Touched this session:**
- `frontend/src/app/api/webhooks/razorpay/route.ts` — BUG-018 fix, 3 attempts: period-end guard (`1c2035e`) → transaction-based dedup but fail-open (`4f907d7`) → fail-closed event-id idempotency (`a9b9593`, final).
- `frontend/src/app/api/webhooks/whatsapp/route.ts` — BUG-019 fix: `isDuplicateMessage()` dedup before side effects.
- `frontend/src/lib/whatsapp.ts` — new `isDuplicateMessage()` in-memory Map+TTL dedup cache.
- `database/prisma/schema.prisma` — new `ProcessedWebhookEvent` model (persistent billing webhook dedup).
- `database/prisma/rls.sql` — added `processed_webhook_events` to RLS table array.
- `frontend/prisma/schema.prisma` — synced copy.
- `frontend/src/app/landing/page.tsx` — new, a copy of the homepage, live at `/landing`.
- `.github/workflows/ci.yml`, `codeql.yml`, `secret-scan.yml` — Dependabot action-version bumps.
- `.github/workflows/reset-today-workupdate.yml` — new, resets `todayworkupdate.md` daily at 00:00 IST.
- `.claude/agents/` — 19 subagent definition files.
- `CLAUDE.md` — rewritten: fixed stale pre-monorepo structure, added Architecture section.
- `workupdate.md` (repo root) — 131-entry work ledger.
- `todayworkupdate.md` (repo root) — daily-scoped work log, reset at midnight IST.
- `docs/project-space/TASKS.md`, `BUGS.md`, `RISKS.md`, `CHANGELOG.md`, `WORKLOG.md`, `master-overview.md` — kept current.
- `docs/team/` — deleted `sarosh/` and `ayham/` folders; Nisham now owns all areas.
- `HANDOFF.md` (this file) — updated multiple times this session.

---

## CHANGED

### Docs & ops infrastructure
- Built `workupdate.md` into a complete, date-ordered work ledger (131 entries, commit-by-commit
  appendix) — the single source for Sumayya's Google Sheet data entry.
- Added `todayworkupdate.md` — daily-scoped work log, auto-reset at 00:00 IST via a new
  `.github/workflows/reset-today-workupdate.yml` cron workflow. Updated independently from
  `workupdate.md`; the two are kept in sync manually.
- Rewrote `CLAUDE.md` — the old version still described a pre-monorepo flat structure. Added a
  detailed Architecture section covering: the API route recipe, authorization model (route-handler
  enforced, not DB-level), Clerk auth cache, service guards, AI client, dual limiting systems,
  student streams, admin auth, waitlist gating, and App Router route groups.
- Added a standalone `/landing` route (`frontend/src/app/landing/page.tsx`).

### Subagents (19 Claude Code agents)
- Created 19 subagent definitions in `.claude/agents/`, each scoped to a specific surface area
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
  Both fixed this session:
  - **BUG-018** — took 3 attempts. The working fix (`a9b9593`): read `x-razorpay-event-id`,
    fail closed (400) if missing, then insert a `ProcessedWebhookEvent` marker as the first
    statement of a Prisma `$transaction` (marker → subscription upsert → user update). A replay
    hits the `(provider, event_id)` unique constraint (P2002), aborts before any mutation, and
    returns `{ received: true }` as a no-op; a genuine downgrade has a distinct event id and is
    never blocked. Cross-instance safe (persisted, not in-memory). The two earlier attempts
    (`1c2035e` period-end guard, `4f907d7` transaction dedup but fail-open) are kept in history
    rather than amended — the paper trail is honest.
  - **BUG-019** — WhatsApp webhook now calls `isDuplicateMessage()` (in-memory Map+TTL, 10-min
    window, covers Meta's retry interval) before any side effects in the handler. Commit `1c2035e`.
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
`workupdate.md` (131 entries), `todayworkupdate.md`, `docs/project-space/CHANGELOG.md`,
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
4. **BUG-018 fix took 3 attempts** — the first two didn't close the exploit:
   - Attempt 1 (`1c2035e`, period-end guard): a legitimate cancel/downgrade
     carries the same-or-earlier `current_end` as the captured `active` payload
     it was meant to block, so the guard either let the replay through or could
     drop a real downgrade. Found by `code-reviewer` + `security-reviewer`.
   - Attempt 2 (`4f907d7`, transaction dedup but fail-open): the marker insert
     was gated on `if (eventId)`, so an attacker replaying a captured
     body+signature could strip the `x-razorpay-event-id` header without
     invalidating the HMAC (which only covers the body). Found by
     `security-reviewer`.
   - Attempt 3 (`a9b9593`, fail-closed): `eventId` absent → 400; present →
     insert marker as first tx statement → P2002 on replay → no-op. This one
     actually works. The two broken commits stay in history (no amend, no
     force-push); the paper trail is honest.
5. **CodeQL never went green on any of the 4 PRs — this is unresolved and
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

**Start the Razorpay KYC application and the WhatsApp Cloud API Meta Business
verification.** Both are slow, external, approval-gated processes and both
block Beta (Aug 1) — everything else on the Beta checklist is either
code-complete-and-guarded or fast to do once keys land. These two are the
long poles; starting them now is the single highest-leverage next action.

*(Everything else — `DataStore.swift` wiring, production Clerk + custom domain,
Resend/Sentry/PostHog keys — is tracked in `docs/project-space/TASKS.md` and
`master-overview.md` §9; nothing there is blocking or broken.)*
