# Vespor — Handoff

**Last updated: 2026-07-10 (session stopped mid-task, by user request).** This
handoff is written specifically for resuming the **Vespor rebrand** — read the
"NEXT STEP" section below before doing anything else in this repo.

---

## GOAL

**Project.** Vespor (renamed from "Scholr" this session) — an "academic second
brain" web + native mobile app for Indian college students. MVP shipped Jul 6,
2026 (as "Scholr"). Beta V1 targets Aug 1, 2026.

**This session's actual task.** The user bought `vespor.app` and asked for a
full in-repo rebrand from "Scholr" to "Vespor". A 7-phase plan was written,
approved (decision: do the whole rebrand now, before Beta, including the
mobile bundle-ID rename — neither app is submitted to a store yet, so it's
cheap now and expensive later). **The user stopped the session mid-Phase-6/7**
— this file exists to make resuming unambiguous. See NEXT STEP.

Earlier in the same session (before the rebrand request): built
`workupdate.md`/`todayworkupdate.md`, created 19 subagents, fixed BUG-018/019
(webhook replay protection — took 3 attempts, see `workupdate.md` rows
113–131 for that saga), found and logged RISK-11. That work is committed and
done — the rebrand is what's still in flight.

---

## CURRENT STATE — READ THIS FIRST

**`git status` is NOT clean.** ~59 files are modified/renamed in the working
tree, uncommitted. This is expected, real, verified-good work — not a mess to
discard. Do not `git checkout .` / `git reset --hard` / `git clean` in this
repo without reading the rest of this file first.

**Rebrand plan progress — 5 of 7 phases committed, 1 phase done-but-uncommitted, 1 phase not started:**

| Phase | What | Status | Commit |
|---|---|---|---|
| 1 | Web UI copy (`frontend/src/` — nav, titles, manifest, marketing pages) | ✅ Committed | `548fe0f` |
| 2 | Email + WhatsApp bot copy | ✅ Committed | `d28bcdc` |
| 3 | Domain-dependent strings (`.env.example`, demo-seed, email fallback URL) | ✅ Committed | `8595111` |
| 4 | Internal npm package names (`@scholr/*` → `@vespor/*`) | ✅ Committed | `7c25ab8` |
| 5 | Docs sweep (~40 files, 10 branded filenames `git mv`'d, legal docs hand-edited) | ✅ Committed | `a5a24ab` (`HEAD`) |
| 6 | Mobile rename (iOS `mobile-native/`, Android `android-native/`) | 🟡 **Done, uncommitted** — both builds verified green | *(none yet)* |
| 7 | Final sweep, verification, tracker log | ⬜ **Not started** | — |

`origin/main` is in sync with local `HEAD` (`a5a24ab`) — nothing is pushed
that shouldn't be. The uncommitted Phase 6 work is sitting only in this local
working tree.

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

## NEXT STEP — do these in order

### 1. Verify nothing drifted
This repo had a **second, independent Claude Code session running concurrently earlier
in this same day** (PID 73913 on `ttys010` — it was found and stopped mid-session,
see `workupdate.md` rows 122–131 for the full incident). Before resuming: run
`ps aux | grep claude` and confirm no other session is attached to this repo
directory. If one is, stop it before touching git state — a second session
racing on this same uncommitted Phase 6 diff is exactly the kind of thing that
already caused one real incident this session (a bug fix got committed and
marked "done" mid-review by the other session).

### 2. Commit Phase 6 (mobile)
The iOS and Android changes are already verified (see table above) — this is
just packaging them into a commit, following the pattern used for Phases 1–5:
1. Add Work Log + Appendix rows to `workupdate.md` (next row is **#137**) and
   a matching row to `todayworkupdate.md`, describing the iOS + Android rename
   and both verified builds (copy detail from the CURRENT STATE section above).
2. Commit via the `git-controller` subagent — one commit is fine (both
   platforms + the tracker rows), message like
   `feat(rebrand): Vespor Phase 6/7 — mobile bundle ID rename (iOS + Android)`.
   Pure app-identity rename with real build verification already done — lighter
   path is fine (no code-reviewer/security-reviewer gate needed, no
   auth/data/webhook surface touched).
3. Push to `main`.

### 3. Do Phase 7 (final sweep)
- Repo-wide case-insensitive grep for `scholr` across all workspaces
  (excluding `node_modules`, build artifacts). Expect to still find these
  **intentionally-preserved** hits — do not "fix" them without a real
  decision, they're Track B / deliberately-deferred:
  - `scholr-in.vercel.app`, `scholr-phi-opal.vercel.app`, `scholr.ed.co` — live URLs, not migrated
  - `scholr-files` — Supabase storage bucket name (`frontend/src/app/api/**`) — **deliberately not renamed**, needs an actual bucket migration (copy objects to a new bucket or rename in Supabase), not a text edit — flagged in Phase 1, never done
  - `scholr-beta` / `scholr-beta-v1` — Supabase project name, referenced in docs only
  - `"service":"scholr-backend"` — hardcoded string in the backend health-check response, found during Phase 4, never fixed (harmless, cosmetic)
  - Two self-referencing comments in `database/index.ts` and `ai/src/index.ts` (`// @scholr/database — shared Prisma client.` etc.) — found during Phase 4, deliberately left out of scope, harmless
  - A waitlist CSV export filename in `frontend/src/app/api/**` — flagged by the Phase 1 agent, not yet renamed
- Run `security-reviewer` on the Phase 5 legal-docs diff (`docs/legal/*.md`)
  as a second check — I hand-verified it myself (Tuenx Technologies Pvt. Ltd.
  and Gaphatch preserved, zero residual "Scholr"), but Phase 7 calls for a
  formal reviewer pass too, do it before calling the rebrand fully done.
- Full build sweep: `npm run lint`, `npm run build`, `npm run db:validate`,
  backend build — all should already be clean from earlier phases, this is a
  final confirmation after Phase 6 lands.
- One consolidated final tracker entry summarizing all 7 phases.

### 4. Decide on the deferred items (not blocking, but decide explicitly)
- `scholr-files` storage bucket — rename now (real migration) or leave for later? Not urgent, no user impact either way.
- Backend health-check string, the two npm self-comments, the waitlist CSV filename — trivial, can be swept in Phase 7 or left; genuinely don't matter functionally.

### 5. Track B — external dashboards (separate from all of the above, manual, user-driven)
None of this is done yet. All are outside this repo, need dashboard access:
- **Vercel:** add `vespor.app` domain + DNS.
- **Clerk:** rename the app — fold into the already-planned prod-Clerk + custom-domain migration, don't do it twice.
- **Supabase:** rename display name `scholr-beta`→`vespor-beta` (cosmetic).
- **Resend:** set up `mail.vespor.app` fresh (do this before code assumes it works — `EMAIL_FROM` in `email.ts` already points at `hello@vespor.app` as of Phase 2/3, so transactional email will silently fail until this domain is verified).
- **Stripe/Razorpay:** name the product "Vespor Student Pro" when connecting these (not connected yet — zero migration cost).
- **WhatsApp Cloud API:** set Business profile display name to "Vespor" (not connected yet).
- **GitHub:** optionally `gh repo rename devcnisham/scholr vespor` — deliberate separate action, changes the clone URL referenced in CI/docs.

Full plan detail: `/Users/nishhaamm/.claude/plans/squishy-cuddling-yeti.md` (all 7 phases, the two decision-gate questions and answers, Track B checklist — this HANDOFF file is the status snapshot, that plan file is the original spec).

---

## FILES

**Uncommitted right now (Phase 6, ~59 files):** everything under `mobile-native/`
(renamed `Scholr/`→`Vespor/` tree, `project.yml`, new `Vespor.xcodeproj/`
untracked dir) and `android-native/` (renamed `com/scholr/android/`→
`com/vespor/android/` tree, `build.gradle.kts`, `settings.gradle.kts`, res
files). Run `git status` for the exact list — don't guess from this summary.

**Committed this session (rebrand, Phases 1–5):** see the commit table above;
`git log 4c91212..HEAD --stat` shows the full diff if needed (`4c91212` is the
last commit before the rebrand started).

**Committed this session (pre-rebrand work):** webhook fixes
(`frontend/src/app/api/webhooks/{razorpay,whatsapp}/route.ts`,
`frontend/src/lib/whatsapp.ts`), new `ProcessedWebhookEvent` Prisma model +
RLS entry, 19 subagents in `.claude/agents/`, `workupdate.md`/
`todayworkupdate.md` infrastructure — all detailed in `workupdate.md` rows
95–136.

---

## CHANGED

See the Phase 1–5 commit messages (`548fe0f`, `d28bcdc`, `8595111`,
`7c25ab8`, `a5a24ab`) for full per-phase detail, and `workupdate.md` rows
132–136 for the narrative version. Not re-duplicated here to avoid drift —
this file's job right now is "what's left," not "what already happened."

Pre-rebrand session work (subagents, BUG-018/019, RISK-11) is unchanged from
the previous handoff version — see `workupdate.md` rows 95–131 for that
history if needed.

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
