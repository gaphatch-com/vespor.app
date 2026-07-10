# Scholr — Handoff

**Last updated: 2026-07-10 (end of session).** Practical "pick it up from here"
note for the next engineer/session.

---

## GOAL

**Project.** Scholr — an "academic second brain" web + native mobile app for
Indian college students (subjects/notes/files/tasks, attendance + bunk
calculator, AI study tools, community library, WhatsApp bot). MVP shipped
Jul 6, 2026. Beta V1 targets Aug 1, 2026 — every feature is built; what's left
is connecting paid/approval-gated services (Stripe, Razorpay, WhatsApp, Resend,
Sentry/PostHog) and production Clerk + custom domain.

**This session.** No single feature — a docs/ops housekeeping pass: keep
`workupdate.md` (the ledger built for Sumayya's Google Sheet data entry)
current against every commit, verify prod deploy health repeatedly, add a
`/landing` route, and clear the backlog's open Dependabot `github_actions` PRs.

---

## CURRENT STATE

- **Clean.** `git status` is empty. Everything is committed and pushed to
  `main`; the latest prod deploy (`a953ecf`) is `READY` with zero build or
  runtime errors. No code fix in flight, nothing waiting on review.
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

**Active edits right now:** none — no open working-tree changes.

**Touched this session:**
- `frontend/src/app/landing/page.tsx` — new, a copy of the homepage, live at `/landing`.
- `.github/workflows/ci.yml`, `.github/workflows/codeql.yml`, `.github/workflows/secret-scan.yml` — Dependabot action-version bumps.
- `docs/project-space/TASKS.md`, `BUGS.md`, `RISKS.md`, `CHANGELOG.md`, `WORKLOG.md`, `master-overview.md` — logged the above.
- `workupdate.md` (repo root) — built out into a complete work ledger, kept current all session.
- `HANDOFF.md` (this file) — rewritten for end-of-session handoff.

---

## CHANGED

- Built `workupdate.md` into a complete, date-ordered work ledger for
  Sumayya's Google Sheet data entry: status snapshot, bug/feature/decision/risk
  registries, roadmap, launch checklist, QA/code-review checklists, repo
  structure tour, dated work log, Vercel deployment history, and a
  commit-by-commit appendix (99 commits). Kept it current after every commit
  made later in the session, per the standing rule.
- Added a standalone `/landing` route (`frontend/src/app/landing/page.tsx`) —
  first tried a root-level `landing/` folder, moved inside `frontend/src/app`
  on request.
- Merged all 4 open `github_actions`-label Dependabot PRs (`actions/checkout`
  4→7, `actions/setup-node` 4→6, `codeql-action` 3→4, `gitleaks-action` 2→3).
- Verified Vercel deploy health and live-site correctness repeatedly through
  the session; every deploy since the last handoff has been `READY`.
- Full history: `workupdate.md`, `docs/project-space/CHANGELOG.md`,
  `docs/project-space/WORKLOG.md` — not repeated here since it would just
  drift out of sync with those sources.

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

**Start the Razorpay KYC application and the WhatsApp Cloud API Meta Business
verification.** Both are slow, external, approval-gated processes and both
block Beta (Aug 1) — everything else on the Beta checklist is either
code-complete-and-guarded or fast to do once keys land. These two are the
long poles; starting them now is the single highest-leverage next action.

*(Everything else — `DataStore.swift` wiring, production Clerk + domain,
Resend/Sentry/PostHog keys, Dependabot #45 — is tracked in
`docs/project-space/TASKS.md` and `master-overview.md` §9; nothing there is
blocking or broken.)*
