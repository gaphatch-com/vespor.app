# Vespor — Handoff

**Last updated: 2026-07-11 (HEAD `10b199f` — rebrand complete, vespor.app live, folder renamed, build paths updated).**
The Vespor rebrand is done. What remains is **Track B** — external dashboard
renames that need manual access (Vercel domain, Clerk, Supabase display name,
Resend, Stripe/Razorpay, WhatsApp, GitHub repo).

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

**`git status` is clean.** All rebrand work is committed and pushed.

**Rebrand plan progress — all 7 phases complete.**

All 7 rebrand phases were completed in the prior session (commits
`548fe0f`–`f9068b6`). Three subsequent commits (`8c332a5`, `41057d3`,
`10b199f`) synced the trackers and added a Stop hook.

`origin/main` is in sync with local `HEAD` (`10b199f`).

**Live:** https://vespor.app (primary; scholr-in.vercel.app as fallback).

**Resume commands:**
```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git status                                # confirm the 59 files are still there, untouched
npm run dev
npm run build
```

---

## NEXT STEP — Track B (external dashboards, manual, user-driven)

The in-repo rebrand is complete. Remaining work is all outside this repo and
needs dashboard access:

- **Vercel:** ✅ `vespor.app` domain live — DNS A/CNAME records configured at Namecheap, SSL issued, site serving at `https://vespor.app`. `NEXT_PUBLIC_APP_URL` updated in Vercel env vars + repo docs.
- **Clerk:** rename the app — fold into the already-planned prod-Clerk + custom-domain migration, don't do it twice.
- **Supabase:** rename display name `scholr-beta`→`vespor-beta` (cosmetic).
- **Resend:** set up `mail.vespor.app` fresh (**priority** — `EMAIL_FROM` in `email.ts` already points at `hello@vespor.app` as of Phase 2/3, so transactional email will silently fail until this domain is verified).
- **Stripe/Razorpay:** name the product "Vespor Student Pro" when connecting these (not connected yet — zero migration cost).
- **WhatsApp Cloud API:** set Business profile display name to "Vespor" (not connected yet).
- **GitHub:** optionally `gh repo rename devcnisham/scholr vespor` — deliberate separate action, changes the clone URL referenced in CI/docs.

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

## FILES

**Committed (rebrand, all 7 phases):** `548fe0f` (web UI), `d28bcdc` (email/WhatsApp),
`8595111` (domain strings), `7c25ab8` (npm packages), `a5a24ab` (docs sweep),
`da01ffe` (mobile iOS+Android), `f9068b6` (final sweep). `git log --stat
4c91212..HEAD` shows the full ~160-file diff.

**Committed (pre-rebrand, this session):** webhook fixes, `ProcessedWebhookEvent`
model, 19 subagents, `workupdate.md`/`todayworkupdate.md` infrastructure —
detailed in `workupdate.md` rows 95–136.

---

## CHANGED

All 7 rebrand phases are committed and pushed. See the commit table above and
`workupdate.md` rows 132–138 for the full narrative. Pre-rebrand work
(BUG-018/019, RISK-11, subagents) is in `workupdate.md` rows 95–131.

---

## FAILED ATTEMPTS / THINGS TO KNOW

Historical notes from the rebrand session (not relevant to resuming dev):
- BUG-018 fix took 3 attempts; see `workupdate.md` rows 113–131 for details.
- A concurrent Claude Code session (PID 73913) was stopped mid-fix
  — check `ps aux | grep claude` before resuming to avoid a race.
- Two Phase 6 subagents initially returned "waiting on a background build"
  instead of actual build output — when delegating build verification,
  insist on the real pass/fail result.
- The Phase 5 docs sweep missed updating `mobile-native/.gitignore`
  for the renamed Xcode project — manually caught before commit.
