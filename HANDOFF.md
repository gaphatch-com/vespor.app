# Scholr — Handoff

**Last updated: 2026-07-10 (end of session).** Practical "pick it up from here"
note for the next engineer/session. For the full map (stack, services, roadmap,
team, doc catalog) read
[`docs/project-space/master-overview.md`](docs/project-space/master-overview.md) —
this file is the short version plus what's currently in flight.

---

## 0. This session at a glance

**Goal.** No single feature — this was a docs/ops housekeeping session: keep
`workupdate.md` (the ledger built for Sumayya's Google Sheet data entry) current
against every commit, verify prod deploy health repeatedly, add a `/landing`
route, and clear the backlog's open Dependabot `github_actions` PRs.

**Current state of the code.** Clean. `git status` is empty — everything below
is committed and pushed to `main`, and the latest prod deploy (`2147b10`) is
`READY` with zero build/runtime errors. There is no code fix in flight and
nothing waiting on review.

**Files actively being edited.** None — no open working-tree changes. The last
few commits touched: `frontend/src/app/landing/page.tsx` (new route),
`.github/workflows/{ci,codeql,secret-scan}.yml` (Dependabot version bumps),
`docs/project-space/{TASKS,BUGS,RISKS,CHANGELOG,WORKLOG,master-overview}.md`,
and `workupdate.md` itself.

**What was tried that failed (and how it was resolved):**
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
   rather than left as a mystery red X. Not a blocker: with no branch
   protection, red checks don't stop a merge.

**Next step.** Nothing broken is waiting on you. Pick up wherever the actual
product roadmap needs attention next — see §4 below (Beta blockers are
unchanged by this session: production Clerk, Razorpay, WhatsApp, Resend,
Sentry/PostHog). One small housekeeping item left on purpose: Dependabot's
**PR #45** (`minor-and-patch` group, 14 updates) is still open — not part of
this round's "merge the github_actions ones" request, so it was left alone.

---

## 1. Where the product is right now

- **Live:** https://scholr-in.vercel.app (Vercel project `scholr`, auto-deploys
  from `main`). `scholr-phi-opal.vercel.app` serves the same build.
- **MVP shipped Jul 6, 2026** — full E2E verified 10/10 on prod, AI included.
- **Auth = dev Clerk instance** (`sincere-lab-40`, `pk_test`/`sk_test`); ~100-user
  cap, "development" mode. **Production Clerk + custom domain `scholr.ed.co`
  deferred to Beta** (a `.vercel.app` URL can't hold prod-Clerk DNS).
- **AI runs on Groq** (Llama 3.3 70B `versatile`) — needs `GROQ_API_KEY`.
- **Every MVP + Beta feature is built.** What's left before **Beta (Aug 1, 2026)**
  is connecting money/messaging keys (Stripe, Razorpay, WhatsApp, Resend,
  Sentry/PostHog), production Clerk + domain, QA, demo video, flip off waitlist.
- Sign-up is behind a **waitlist** (`NEXT_PUBLIC_WAITLIST_MODE=true`) until launch.
- **Mobile is now native-only.** The Capacitor WebView wrapper (`mobile/`) was
  **removed Jul 9** — `mobile-native/` (SwiftUI iOS) and `android-native/`
  (Kotlin/Compose) are the mobile path, both committed and building green.
- **CI note:** all 4 `github_actions` Dependabot PRs merged this session —
  `main`'s workflows are on `actions/checkout@v7`, `actions/setup-node@v6`,
  `codeql-action@v4`, `gitleaks-action@v3`. CodeQL itself can't actually run
  (private-repo plan limitation — BUG-017/RISK-10); gitleaks + `npm audit`
  still cover secret-scanning and dependency vulnerabilities.

---

## 2. Full change history — where to look

This file used to carry a running commit-by-commit narrative here. That's now
redundant: every commit is tracked in detail elsewhere and this section would
just drift out of sync with those sources. Go to:

- **`workupdate.md`** (repo root) — the complete date-ordered ledger, commit by
  commit, including a full Appendix lookup table. The single most complete
  history source.
- **`docs/project-space/CHANGELOG.md`** — one line per merge to `main`, newest
  first.
- **`docs/project-space/WORKLOG.md`** — the narrative version of the same
  history (what was done, decided, found).

One still-open item worth carrying forward from that history:
`mobile-native/Scholr/Support/DataStore.swift` (a centralized SwiftUI data-store
scaffold — SWR caching, optimistic mutations, dedup, prefetch) was added Jul 9
but is **still not wired into any view** — see §4 item 1 and
`mobile-native/HANDOFF.md` §7.

Everything in the repo is committed and clean on `main` as of this handoff —
no pending working-tree changes, no PRs waiting on review.

---

## 3. How to resume

```bash
# build/run ONLY from the local SSD — never the /Volumes SMB copy
cd /Users/nishhaamm/projects/scholr      # (this checkout: ~/Desktop/projects/scholr)

npm run dev            # web app → localhost:3000
npm run build          # prod build + typecheck (⚠️ kills a running dev server)
npm run lint
npm run db:studio      # browse Supabase

# native iOS app
cd mobile-native && xcodegen generate && open Scholr.xcodeproj   # ⌘R

# native Android app
cd android-native
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
./gradlew :app:assembleDebug
```

Secrets live in `frontend/.env.local` (gitignored) and Vercel → project `scholr`
env vars. Template: `frontend/.env.example`. Checklist: `docs/KEYS_NEEDED.md`.

---

## 4. Next actions (in priority order)

1. **Wire up `DataStore.swift`** (iOS) or drop it — it's currently dead code,
   written but unused by any view (§2).
2. **MVP finishers:** record demo video + one-pager; decide waitlist vs. open
   sign-up (`NEXT_PUBLIC_WAITLIST_MODE`). MVP can ship as-is on the dev Clerk URL.
3. **Beta blockers (Aug 1):** production Clerk + `scholr.ed.co` DNS; Stripe +
   Razorpay keys/webhooks (Razorpay approval is slow — start now); WhatsApp Meta
   approval (slow — start now); Resend + `CRON_SECRET`; Sentry + PostHog DSNs;
   cross-browser + Lighthouse (≥85) QA.
4. **Native mobile parity (deferred):** AI tools, community library, billing,
   WhatsApp on both `mobile-native/` and `android-native/` — web-only for now.
5. **Housekeeping (low priority):** Dependabot **PR #45** (minor-and-patch
   group, 14 updates) is still open — left alone this round, deliberately.

Full remaining list: `master-overview.md` §9 and `docs/EXECUTION_PLAN.md`.

---

## 5. Gotchas (the ones that bite)

1. **Never `npm run build` while `npm run dev` is running** — they share
   `frontend/.next`; fix with `rm -rf frontend/.next` then restart dev.
2. **Build only from the local SSD** (`~/projects/scholr`) — the SMB share
   corrupts `node_modules`.
3. **DB schema is canonical in `database/prisma/schema.prisma`** — edit there,
   then `npm run sync:schema` copies it to `frontend/prisma/`. `db:push` only when
   the schema actually changed.
4. **Vercel CLI runs from the repo root** (where `.vercel/project.json` lives).
5. **Automated Clerk sign-in:** the sign-up UI has a CAPTCHA — use a single-use
   sign-in token (`POST https://api.clerk.com/v1/sign_in_tokens`) →
   `/sign-in?__clerk_ticket=<token>`.
6. **Native iOS `-destination`:** `name=iPhone 16` is ambiguous on this machine
   (only Pro / Pro Max / 16e installed) — pass a concrete `id=<UDID>`.
7. **Native Android toolchain is locked** — compileSdk 36 / AGP 8.10.1 / Kotlin
   2.4.0 / Gradle 8.11.1, all forced by the Clerk Android SDK. Don't downgrade
   any of them; see `android-native/HANDOFF.md` §5.
8. **There is no `mobile/` anymore** — if you see a doc or script reference it,
   it's stale; the Capacitor app was deleted Jul 9 (`8e983e7`).
9. **CodeQL will never go green** — this repo's GitHub plan doesn't include
   Advanced Security (private repo), so the CodeQL Action check is permanently
   red ("Code scanning is not enabled for this repository"). It's not a bug to
   chase; see BUG-017/RISK-10. There's also no branch protection on `main`
   (same plan tier), so red checks never block a merge.
10. **Multiple Dependabot PRs that bump actions in the same workflow files
    will conflict with each other on merge** — `actions/checkout` appears in
    `ci.yml`, `codeql.yml`, and `secret-scan.yml`, so merging one such PR after
    another changes lines the next one also touches. Merge them one at a time,
    updating each PR's branch against `main` right before merging (or expect to
    resolve a small conflict by hand — keep both bumps, don't revert either).

More in `master-overview.md` §12.

---

## 6. Map / where to look next

| Need | Go to |
| --- | --- |
| Full status, stack, services, roadmap, team | `docs/project-space/master-overview.md` |
| Live trackers (tasks, bugs, changelog, worklog, decisions) | `docs/project-space/` |
| Scope authority (what's in Beta) | `docs/Scholr_PRD_BetaV1.md` + Sprint PRDs |
| Day-by-day history | `docs/EXECUTION_PLAN.md`, `docs/project-space/WORKLOG.md` |
| Claude Code working rules | `CLAUDE.md` |
| Native iOS app | `mobile-native/README.md` + `mobile-native/HANDOFF.md` |
| Native Android app | `android-native/README.md` + `android-native/HANDOFF.md` |
| Public About page + design brief | `docs/ABOUT.md`, `docs/DESIGN_BRIEF.md` |
