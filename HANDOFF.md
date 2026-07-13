# Vespor — Handoff

**Last updated: 2026-07-14 (HEAD `431a99b` — doc/tracker sync on top of `2256255` app icon/favicon swap, universities expanded to 65, searchable college dropdown, full animation orchestration; deployed `dpl_HBMHMn6nSpaGGMfHcFPG1gLX5JfW` to prod).**
GitHub organization migrated to `gaphatch-com`, repo transferred and renamed to `gaphatch-com/vespor.app`.
Vercel GitHub App integration broke during the migration — auto-deploy stopped working. Workaround: deploy via
`vercel deploy --prod` from repo root. See **CRITICAL: Vercel auto-deploy gap** section below.
Landing and waitlist pages redesigned with Indian-academic aesthetic (notebook cover, margin rules, bunk-calculator widget).
Logo/wordmark redesigned (new `Logo` and `LogoMark` components, replacing placeholder "V" square across ~11 files).
Clerk auth pages (sign-in/sign-up) redesigned with themed `clerk-appearance.ts` + admit-card-style wrappers.
All work committed to `main` and deployed to production via manual `vercel deploy --prod`.
- **Waitlist page redesigned** (`cb39b39`): transformed from enrollment form to queue-token counter ticket. New signature element: a punched ticket-booklet spine (`PunchHoles` component) along the left edge of the form card. On submit, "prints" a real token number (the actual row count from `prisma.waitlistEntry.count()` at signup time) with a brief digit-roll reveal animation (respects `prefers-reduced-motion`). API response now returns genuine `token` count. Verified: `eslint` and `tsc --noEmit` clean; tested full submit flow against real Supabase DB via curl. Deployed `dpl_28PeoJJKdycNTfJdr8zkra18EAbw`, verified live at https://vespor.app/waitlist.
- **Auth overlap fixed** (`e07ff19`): Clerk `<SignIn>` card was overflowing the `max-w-sm` wrapper by 49px — widened to `max-w-md` + switched card appearance to CSS-object for specificity over Clerk's CSS-in-JS + added `overflow-hidden` to clip residual shadows + removed `bg-surface` from auth layout to reveal animated AuroraBackground.
- **Interactive auth background** (`35838d3`): added `FloatingParticles` component (12 ink/paper specks drifting upward) + card hover glow (primary→secondary→tertiary gradient) + `vespor-particle` CSS animation in `globals.css` with reduced-motion support.
- **Favicon regenerated** (`c0e504d`): old/corrupted `favicon.ico` replaced with fresh render from `icon.svg` using sharp (16×16 + 32×32 PNGs in ICO). Added `icon.svg` to `src/app/` for modern-browser SVG favicons. Added explicit `icons` metadata to `layout.tsx` (favicon.ico + icon.svg + apple icon). Deployed `dpl_F4tmo2ViZnepNTckGgBtCmU4HFm4`, verified both `/favicon.ico` and `/icon.svg` return 200 on prod.
- **App icon/favicon swapped to new terracotta V logo** (`2256255`): user reported the tab icon looked like the Vercel logo — it was actually the indigo `#3525cd` mark from the `c0e504d` regeneration above, rendering dark/indistinct at 16px. Reference asset was a 122×126px screenshot, too low-res to use directly, so rebuilt as a vector: sampled color `#C97254` (terracotta) and shape, reused the same rounded-square + notch mask technique, bold symmetric white "V". Updated `frontend/src/app/icon.svg`, `frontend/public/icons/icon.svg`, regenerated `frontend/src/app/favicon.ico`. In-app primary theme color (`#3525cd`) untouched.

---

## GOAL

**Project.** Vespor (renamed from "Scholr") — an "academic second brain" web +
native mobile app for Indian college students. MVP shipped Jul 6, 2026 (as
"Scholr"). Beta V1 targets Aug 1, 2026.

**What happened.** All 7 phases of the Vespor rebrand are complete and landed
on `main`. `vespor.app` is the live primary domain (with `scholr-in.vercel.app`
as fallback). This file now reflects a post-rebrand, steady-state project.

The prior session also built `workupdate.md`/`todayworkupdate.md`, created
19 subagents, fixed BUG-018/019 (webhook replay protection), found and logged
RISK-11 — all committed.

Subsequent commits (`8c332a5`, `41057d3`, `10b199f`) synced the doc trackers
and added a Stop hook.

---

## CURRENT STATE — READ THIS FIRST

**GitHub organization migration complete; Vercel git auto-deploy still broken (manually deployed via CLI as a workaround — that deploy succeeded and is live). Waitlist page redesigned with queue-token counter ticket aesthetic + full animation orchestration + searchable college picker. Universities registry expanded from 20 to 65 nationwide coverage. App icon/favicon swapped to the new terracotta V logo.**

- **Git:** remote `HEAD` is `431a99b` (doc/tracker sync on top of `2256255` app icon/favicon swap, universities expanded, searchable college dropdown, full animation layer), committed + pushed. All landing/waitlist/logo/auth redesigns + animation/college-picker/icon enhancements are on `main`.
- **Deploy status:** Live on https://vespor.app, including the new terracotta V favicon (verified `/favicon.ico` returns the new mark). Deployed manually via `vercel deploy --prod` from the repo root (bypassing the broken GitHub integration; see **CRITICAL: Vercel auto-deploy gap** below). Final deployment `dpl_HBMHMn6nSpaGGMfHcFPG1gLX5JfW` is `READY` and aliased to `vespor.app`. The *auto-deploy-on-push* mechanism itself is still broken — any future `git push` will **not** trigger a new deployment until the GitHub App is reconnected; each session needs its own manual `vercel deploy --prod`.
- **Repo transfer:** `devcnisham/vespor` → `gaphatch-com/vespor.app` (completed Jul 14). Local git remote updated to `https://github.com/gaphatch-com/vespor.app.git`.
- **Org setup:** New GitHub org `gaphatch-com` created; 4 collaborators invited (ayhammsthfa, Lxzeroo, nishhaamm-sketch, sumayyahilal20-oss) — all invites still **pending**. "Vespor" team created in org with `push` access to the repo.
- **Branch protection:** Not possible on GitHub Free plan (needs Pro/Team). No branch protection on `main`.
- **Code owners:** Added `.github/CODEOWNERS` (informational only, can't be enforced without branch protection).
- **Workflows:** Added `.github/workflows/auto-assign.yml` (auto-assigns new issues to author). Created 6 long-lived branches (`frontend`, `backend`, `ai`, `database`, `mobile-native`, `android-native`) for the intended workflow.
- **GitHub Projects:** Created 3 boards — "Vespor Bug Tracker", "Vespor Feature Tracker", "Vespor Sprint Roadmap" — and migrated all issues/features/tasks from `docs/project-space/` into them.
- **Live:** https://vespor.app (primary; scholr-in.vercel.app as fallback) — serving the `431a99b` build (`dpl_HBMHMn6nSpaGGMfHcFPG1gLX5JfW`) as of this session's manual deploy.

**Resume commands:**
```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git status                                # confirm tree is clean
npm run dev
npm run build
```

---

## CRITICAL: Vercel auto-deploy gap — MUST FIX BEFORE NEXT SESSION

**The problem:** Vercel's GitHub App integration was tied to the personal account `devcnisham`. When the repo was transferred to the org `gaphatch-com`, Vercel lost the connection. No new deployments were auto-triggered by pushes at `27840ac`, `42d5787`, or the earlier `45369c2`/`810cf02` commits.

**Confirmed via Vercel API:** deployments created by GitHub auto-deploy stopped after `810cf02`. **Workaround applied this session:** ran `vercel deploy --prod` directly from the repo root (the project has `rootDirectory: frontend` configured server-side, so it must be run from the repo root without `--cwd`, not from inside `frontend/`) — this succeeded and `vespor.app` now serves the `42d5787` build. This is a one-off manual fix, not a permanent solution — **the GitHub App still needs reconnecting** for auto-deploy-on-push to resume; otherwise every future session will need to repeat this manual `vercel deploy --prod` step.

**Workaround (used this session):** manual deploy via CLI.
```bash
cd /Users/nishhaamm/Desktop/projects/vespor
vercel deploy --prod
# Note: must run from repo root (has rootDirectory: frontend configured server-side)
# Do NOT use --cwd frontend/, and do NOT run from inside frontend/
```

**Permanent fix:** user must reconnect Vercel's GitHub App to the `gaphatch-com` org.
1. Go to https://vercel.com/integrations/github (or the `vespor` project Settings → Git).
2. Re-authorize the Vercel GitHub App for the `gaphatch-com` org.
3. Confirm the app has push access to `gaphatch-com/vespor.app`.
4. After reconnection, the next push to `main` will trigger a deployment.

**Flag in next session:** check Vercel's deployment history to confirm auto-deploy has resumed.

---

## NEXT STEP — GitHub workflow + product work

### Immediate (before next push to main)

1. **Reconnect Vercel GitHub App** — see **CRITICAL: Vercel auto-deploy gap** section above. Without this, every push will require manual `vercel deploy --prod` to reach production.
2. **Review landing/waitlist/logo/auth designs on prod** — commits `27840ac` (landing), `42d5787` (waitlist), `9232281` (logo/icon fixes), `f99d646` (auth theming) are all live at https://vespor.app. Verify they render correctly on desktop and mobile.

### Track B (external dashboards, manual, user-driven)

The GitHub org migration is complete. The in-repo work remaining is product-focused. External dashboard work (still deferred):

- **Clerk:** rename the dev app + fold into the already-planned prod-Clerk + custom-domain migration.
- **Supabase:** rename display name `scholr-beta`→`vespor-beta` (cosmetic).
- **Resend:** set up `mail.vespor.app` fresh (**priority** — `EMAIL_FROM` in `email.ts` already points at `hello@vespor.app`, so transactional email will silently fail until verified).
- **Stripe/Razorpay:** name the product "Vespor Student Pro" when connecting.
- **WhatsApp Cloud API:** set Business profile display name to "Vespor" (not connected yet).

### Deferred in-repo items (decided: leave for later; items are unchanged from the rebrand session)

- `scholr-files` Supabase storage bucket — needs actual bucket migration, not a text edit. No user impact. Leave for later.
- `"service":"scholr-backend"` in backend health-check — cosmetic, harmless. Leave.
- `// @scholr/database` / `// @scholr/ai` self-comments in `database/index.ts` + `ai/src/index.ts` — harmless, left.
- Waitlist CSV export filename (`scholr-waitlist-*.csv`) — trivial, leave.
- GitHub repo `devcnisham/scholr` — optional rename, Track B.

### Intentionally preserved in the grep (not bugs)

Live infra identifiers not yet migrated: `scholr-in.vercel.app`,
`scholr-phi-opal.vercel.app`, `scholr.ed.co`, `scholr-files` (bucket),
`scholr-beta` / `scholr-beta-v1` (Supabase project), `"service":"scholr-backend"`,
`devcnisham/scholr` (GitHub). These are the only "Scholr" strings left in the
repo outside of historical narrative in `workupdate.md`/`todayworkupdate.md`
and this file. Everything else has been renamed.

Full plan detail: `/Users/nishhaamm/.claude/plans/squishy-cuddling-yeti.md`.

---

## FILES — This session (2026-07-14)

**App icon/favicon swap:**
- `2256255` (frontend) — replaced `icon.svg` (src/app + public/icons) and regenerated `favicon.ico` with the new terracotta (`#C97254`) V logo mark

**Waitlist redesign final phase — animation + college picker + universities expansion:**
- `0b0da9c` (database) — universities registry expanded from 20 to 65 with nationwide coverage (deep Karnataka, underrepresented states, major IITs/NITs)
- `4734916` (frontend) — searchable college dropdown picker (`ComboBox` backed by `/api/universities`, matches onboarding pattern, falls back to free text if offline)
- `0477000` (frontend) — full animation orchestration (staggered page load, split-flap departure-board digit reveal, tear/drop transition, micro-interactions, ambient counter-notice texture, all gated by `prefers-reduced-motion`)
- `cb39b39` (waitlist page redesign — base) — queue-token counter ticket aesthetic, punched-spine card, real token number from DB with digit-roll animation, API returns true count

**Earlier in this session (org migration & setup):**
- `27840ac` (landing page redesign) — notebook-cover hero, margin rules, timetable-style feature cards, interactive bunk-calculator widget, perforation CSS utilities
- `42d5787` (waitlist page redesign — original) — enrollment-form aesthetic, stream picker, perforated dividers, Student ID card success state
- Added `.github/CODEOWNERS` (folder → owner mappings, informational)
- Added `.github/workflows/auto-assign.yml` (auto-assigns new issues to author)
- Created 6 long-lived branches: `frontend`, `backend`, `ai`, `database`, `mobile-native`, `android-native`
- Created 3 GitHub Projects: Bug Tracker, Feature Tracker, Sprint Roadmap
- Migrated 19 bugs, 39 features, 38 sprint tasks from `docs/project-space/` into GitHub Issues/Projects
- Logo work delegated to subagent (in progress, not yet committed)

**Prior session (rebrand):** `548fe0f`–`f9068b6` (all 7 phases) + tracker syncs through `43b49a0`.

---

## CHANGED — This session (2026-07-14)

**App icon/favicon swap** (new):

- **App icon/favicon** (`2256255`): user flagged the browser tab icon looked like the Vercel logo — actually the old indigo (`#3525cd`) mark rendering dark/indistinct at 16px. Reference logo was a 122×126px screenshot, too low-res to use directly, so rebuilt as a vector: sampled color (`#C97254`, terracotta) and shape, reused the existing rounded-square + top-notch mask technique, bold symmetric white "V" stroke. Updated `frontend/src/app/icon.svg` + `frontend/public/icons/icon.svg`, regenerated `frontend/src/app/favicon.ico` (16×16 + 32×32). In-app primary theme color (`#3525cd`) untouched — scoped to the standalone logo mark only.

**Waitlist redesign final phase — animation orchestration + searchable college picker + universities expansion** (new):

- **Universities registry** (`0b0da9c`): expanded from 20 to 65. Deep Karnataka coverage (13 colleges: RVCE, PES, BMSCE, MSRIT, NITK Surathkal, IIIT Bangalore, VTU, Bangalore University, Christ, Jain, Mangalore University, Yenepoya, MITE) + nationwide spread (filled all zero-coverage states: Kerala, Gujarat, Punjab, Odisha, Assam, Jharkhand, Uttarakhand, Andhra Pradesh, Goa, Chhattisgarh, J&K) + missing IITs/NITs (Kharagpur, Roorkee, Guwahati, BHU Varanasi, Hyderabad, Patna, Warangal, Rourkela, Calicut, MNIT Jaipur, MANIT Bhopal). Seeded via `npm run db:seed`, verified all 65 resolving through `/api/universities`.

- **Searchable college dropdown** (`4734916`): replaced free-text college field with `ComboBox` picker over `/api/universities`. Shows top matches on focus, filters as you type, falls back to free text if registry offline. Same pattern as onboarding wizard. Verified: `eslint` + `tsc --noEmit` clean; tested against expanded 65-university registry.

- **Waitlist animation orchestration** (`0477000`): full animation layer built on the queue-token aesthetic (previous commit). Staggered page-load sequence, split-flap departure-board digit reveal (bus-stand counter style) replacing the single slot-machine roll, tear/drop transition at issue moment with punched-chad scatter, micro-interactions on stream picker + input fields. Own ambient texture (scrolling counter-notice ticker + window glow) distinct from auth pages' ink-particle motif. All animations gated by `prefers-reduced-motion` in CSS and JS-timed sequences. Token number remains real `waitlistEntry` count. Verified: `eslint` + `tsc --noEmit` clean; tested animation respect for reduced-motion flag.

**Base waitlist redesign** (from earlier this session):
- Waitlist page (`cb39b39`): completely redesigned from the enrollment-form treatment into a queue-token counter ticket. Signature element: a punched ticket-booklet spine along the left edge of the form card. On successful submission, the modal shows a real token number (the actual `prisma.waitlistEntry.count()` at signup time) with a brief digit-roll reveal animation that respects `prefers-reduced-motion`. API response now includes the genuine token count. Verified: `eslint` and `tsc --noEmit` clean; full curl test against real Supabase DB. Deployed via manual `vercel deploy --prod` → `dpl_28PeoJJKdycNTfJdr8zkra18EAbw`, confirmed live at https://vespor.app/waitlist.

**Earlier in this session (GitHub org migration, other redesigns, auth fixes)**:

**GitHub organization migration** (`devcnisham` → `gaphatch-com/`):
- Created new org `gaphatch-com` with profile (Gaphatch, Tuenx, nisham@gaphatch.com, India).
- Invited 4 collaborators (all invites **pending** acceptance as of EOD).
- Transferred repo `devcnisham/vespor` → `gaphatch-com/vespor.app`.
- Local git remote updated to `https://github.com/gaphatch-com/vespor.app.git`.
- Added `.github/CODEOWNERS`, `.github/workflows/auto-assign.yml`, and 6 long-lived branches for team workflow.
- Created 3 GitHub Projects and migrated all bugs/features/tasks from `docs/project-space/` into them.

**Vercel integration broken** (not fixed, flagged for user):
- GitHub App lost connection during org transfer. Auto-deploy stopped at commit `810cf02` (Jul 11).
- Workaround deployed commits `27840ac` + `42d5787` + `cb39b39` via `vercel deploy --prod`.
- User must reconnect GitHub App in Vercel settings.

**Product work**:
- Landing page (`27840ac`): redesigned with Indian-academic aesthetic — notebook-cover hero, rust-colored margin rule, subject-code feature tiles, Student ID pricing cards, margin-note testimonials, interactive bunk-calculator widget in hero. Deployed.
- Waitlist page redesign superseded (`42d5787` → `cb39b39`): original was enrollment form with stream picker + perforated dividers + Student ID success state; new version is queue-token counter ticket with punched spine + real token number + digit-roll animation.
- Logo/LogoMark components (`9232281`): new ticket-stub tile design with punch-notch + hand-drawn pen-stroke V; replaces placeholder "V" square across ~11 files (dashboard, sidebar, navbar, email headers, etc.). Also fixed stale pre-rebrand "S" icon in `icon.svg` and `admin-sidebar.tsx`, regenerated multi-res favicon. Deployed.
- Auth pages redesign (`f99d646`): themed Clerk sign-in/sign-up via CSS-variable-backed `clerk-appearance.ts` (auto-adapts light/dark) + admit-card-style page wrappers for both pages. Deployed.

**Known gaps**:
- Branch protection on `main` — not possible on GitHub Free plan (needs Pro).
- 3 org member-privilege toggles silently refuse to change via API (members can delete repos, change visibility, invite outside collaborators) — stayed on Free plan.

See `workupdate.md` for full dated log and commit-by-commit appendix.

---

## FAILED ATTEMPTS / THINGS TO KNOW

**This session:**
- Logo subagent work is still in progress — do not assume it's committed/done until reviewed.
- Vercel GitHub App reconnection is critical. Do not push to `main` expecting auto-deploy until this is fixed; use the manual `vercel deploy --prod` workaround instead.

**Historical notes from the rebrand session:**
- BUG-018 fix took 3 attempts; see `workupdate.md` for details.
- Two Phase 6 subagents initially returned "waiting on a background build" instead of actual build output — when delegating build verification, insist on the real pass/fail result.
- The Phase 5 docs sweep missed updating `mobile-native/.gitignore` for the renamed Xcode project — manually caught before commit.
