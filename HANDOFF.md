# Vespor — Handoff

**Last updated: 2026-07-10 (rebrand complete — all 7 phases committed).**
The Vespor rebrand is done. What remains is **Track B** — external dashboard
renames that need manual access (Vercel domain, Clerk, Supabase display name,
Resend, Stripe/Razorpay, WhatsApp, GitHub repo).

---

## GOAL

**Project.** Vespor (renamed from "Scholr") — an "academic second brain" web +
native mobile app for Indian college students. MVP shipped Jul 6, 2026 (as
"Scholr"). Beta V1 targets Aug 1, 2026.

**What happened.** The user bought `vespor.app` and a 7-phase in-repo rebrand
was planned, approved, and executed across two sessions. All 7 phases are now
committed and pushed to `main`. The repo is clean — no uncommitted work.

Earlier in the same sessions: built `workupdate.md`/`todayworkupdate.md`,
created 19 subagents, fixed BUG-018/019 (webhook replay protection), found
and logged RISK-11. All committed.

---

## CURRENT STATE — READ THIS FIRST

**`git status` is clean.** All rebrand work is committed and pushed.

**Rebrand plan progress — all 7 phases complete:**

| Phase | What | Status | Commit |
|---|---|---|---|
| 1 | Web UI copy (`frontend/src/` — nav, titles, manifest, marketing pages) | ✅ Committed | `548fe0f` |
| 2 | Email + WhatsApp bot copy | ✅ Committed | `d28bcdc` |
| 3 | Domain-dependent strings (`.env.example`, demo-seed, email fallback URL) | ✅ Committed | `8595111` |
| 4 | Internal npm package names (`@scholr/*` → `@vespor/*`) | ✅ Committed | `7c25ab8` |
| 5 | Docs sweep (~40 files, 10 branded filenames `git mv`'d, legal docs hand-edited) | ✅ Committed | `a5a24ab` |
| 6 | Mobile rename (iOS `mobile-native/`, Android `android-native/`) — both builds verified green | ✅ Committed | `da01ffe` |
| 7 | Final sweep — repo-wide grep, ~50 missed references fixed (AI prompt, LICENSE, READMEs, ~44 docs content pass), security-reviewer on legal docs (clean), lint+build+prisma validate all green | ✅ Committed | `f9068b6` (`HEAD`) |

`origin/main` is in sync with local `HEAD` (`f9068b6`).

**Phase 6 is functionally complete and verified, just not committed:**
- **iOS** (`mobile-native/`): bundle ID `com.scholr.native`→`com.vespor.native`, folder `Scholr/`→`Vespor/`, `ScholrApp.swift`→`VesporApp.swift`, Xcode project regenerated as `Vespor.xcodeproj` via XcodeGen, Info.plist keys renamed, full design-system symbol rename (`ScholrCard`→`VesporCard` etc., including an extended pass over the whole `scholr*` token family in `Theme.swift`). **Verified: real `xcodebuild` → `** BUILD SUCCEEDED **`, zero warnings.**
- **Android** (`android-native/`): `applicationId`/`namespace` `com.scholr.android`→`com.vespor.android`, full package-folder move `com/scholr/android/`→`com/vespor/android/` (every `package`/`import` line), design-system symbols renamed, `ScholrApp.kt`→`VesporApp.kt`. **Verified: real clean rebuild `./gradlew clean :app:assembleDebug --rerun-tasks` → `BUILD SUCCESSFUL in 15m 48s`, not cached.**
- Both deliberately left the live backend URL `https://scholr-in.vercel.app` untouched everywhere (env vars, `Config.swift`, `build.gradle.kts`) — that's correct, the actual Vercel domain hasn't migrated yet (Track B item).
- A related gap was caught and already fixed+committed in Phase 5: `mobile-native/.gitignore` still ignored `Scholr.xcodeproj/` instead of `Vespor.xcodeproj/` (would've let the regenerated project get accidentally tracked).

**Live:** https://scholr-in.vercel.app (`scholr.ed.co` + `scholr-phi-opal.vercel.app`
serve the same build) — still running the pre-rebrand code as of last deploy,
since Phase 1's web changes (`548fe0f`) already pushed and should have
auto-deployed; **deploy status was not re-verified after Phase 1–5 pushed —
check Vercel before assuming the live site shows "Vespor" branding.**

**Resume commands:**
```bash
cd /Users/nishhaamm/projects/scholr      # (this checkout: ~/Desktop/projects/scholr)
git status                                # confirm the 59 files are still there, untouched
npm run dev
npm run build
```

---

## NEXT STEP — Track B (external dashboards, manual, user-driven)

The in-repo rebrand is complete. Remaining work is all outside this repo and
needs dashboard access:

- **Vercel:** ✅ `vespor.app` domain added to project. ⚠️ **DNS pending** — add A record `@ → 76.76.21.21` + CNAME `www → cname.vercel-dns.com` at Namecheap. `NEXT_PUBLIC_APP_URL` updated in Vercel env vars + repo docs.
- **Clerk:** rename the app — fold into the already-planned prod-Clerk + custom-domain migration, don't do it twice.
- **Supabase:** rename display name `scholr-beta`→`vespor-beta` (cosmetic).
- **Resend:** set up `mail.vespor.app` fresh (**priority** — `EMAIL_FROM` in `email.ts` already points at `hello@vespor.app` as of Phase 2/3, so transactional email will silently fail until this domain is verified).
- **Stripe/Razorpay:** name the product "Vespor Student Pro" when connecting these (not connected yet — zero migration cost).
- **WhatsApp Cloud API:** set Business profile display name to "Vespor" (not connected yet).
- **GitHub:** optionally `gh repo rename devcnisham/scholr vespor` — deliberate separate action, changes the clone URL referenced in CI/docs.

### Deferred in-repo items (decided: leave for later)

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

1. **BUG-018 fix took 3 attempts** before review confirmed it actually closed
   the exploit (`1c2035e` → `4f907d7` → `a9b9593`, final). Full detail in
   `workupdate.md` rows 113–131 and the commit messages themselves. Not
   rebrand-related, just still relevant context — this is the same session.
2. **A second concurrent Claude Code session (PID 73913) raced this session
   earlier** — committed a broken fix mid-review, drove a self-referential
   doc-logging loop. Stopped via `kill -TERM`. See NEXT STEP §1 above — check
   for this again before resuming.
3. **Two mobile-rename subagents (Phase 6) both initially ended their turn
   with "waiting for a background build" instead of the actual pass/fail
   result** — had to send a follow-up message to each asking for the real
   `xcodebuild`/`gradlew` output before Phase 6 could be trusted as done.
   If delegating Phase 7's build verification to a subagent, be explicit that
   "waiting on a background task" is not an acceptable final answer — insist
   on the actual build output.
4. **The Phase 5 docs-sweep subagent's `.gitignore` didn't get checked for
   the mobile rename** — `mobile-native/.gitignore` still said
   `Scholr.xcodeproj/` after Phase 6 regenerated the project as
   `Vespor.xcodeproj/`, which would have let the new Xcode project
   directory get accidentally committed. Caught by manually checking
   `git check-ignore` before committing Phase 5 — already fixed, in `a5a24ab`.
   Lesson for Phase 7's final sweep: check `.gitignore` files for any other
   stale `Scholr`-named patterns across `mobile-native/` and `android-native/`
   that a bulk content-rename wouldn't catch (gitignore patterns aren't
   "content," a text-search sweep can miss them).
